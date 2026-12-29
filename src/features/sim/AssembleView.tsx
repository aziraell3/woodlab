import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { dipAt, placeAt, spreadAt, type Assembly } from './assembly';
import type { P3 } from './kit';
import { createScene, type Eye, type Placed, type Scene } from './scene';

const HOME: Eye = { yaw: -0.65, pitch: 0.34, zoom: 1 };
/* 두 번째로 볼 곳 — 의자는 뒤, 테이블은 상판 아래 */
const OTHER = { back: { name: '뒤', eye: { yaw: HOME.yaw + Math.PI, pitch: HOME.pitch } }, under: { name: '아래', eye: { yaw: HOME.yaw, pitch: -0.42 } } };
const SECONDS = 2.4; // 한 단계에 걸리는 시간
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 조립 — 부재가 순서대로 날아와 맞물립니다. at 0 = 아무것도 없음, 단계 수 = 완성 */
export function AssembleView({ plan, noun, other }: { /** 값이 바뀔 때만 새로 만든 것(useMemo) */ plan: Assembly; noun: string; other: keyof typeof OTHER }) {
  const total = plan.steps.length;
  const [at, setAt] = useState(total);
  /* 재생할 끝. null = 멈춤 */
  const [goal, setGoal] = useState<number | null>(null);
  const [eye, setEye] = useState(HOME);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), tags = useRef<HTMLDivElement>(null);
  const done = at >= total, now = done ? -1 : Math.max(0, Math.ceil(at - 1e-6) - 1);
  const step = plan.steps[now];

  /* 화면에 담을 곳 — 가구 전체와 벌린 틀 */
  const bounds = useMemo(() => {
    const pts = plan.pieces.filter((p) => p.id !== 'fix').flatMap((p) => p.lofts.flatMap((l) => [...l.a, ...l.b]));
    const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
    return { center: lo.map((v, k) => (v + hi[k]) / 2) as P3, radius: Math.hypot(...lo.map((v, k) => (hi[k] - v) / 2)), size: { x: hi[0], z: hi[2] } };
  }, [plan]);

  const paint = useCallback(() => {
    const list: Placed[] = [], marks = new Map<string, P3>();
    for (const p of plan.pieces) {
      const q = placeAt(plan, p, at);
      if (!q) continue;
      const lit = now >= 0 && p.move.step === now;
      list.push({ key: p.key, off: q.off, alpha: q.alpha, lit });
      if (lit && !marks.has(p.id)) {
        const body = [...p.lofts[0].a, ...p.lofts[0].b];
        marks.set(p.id, [0, 1, 2].map((k) => body.reduce((n, v) => n + v[k], 0) / body.length + q.off[k]) as P3);
      }
    }
    const project = scene.current?.draw({ eye: { ...eye, pitch: Math.max(-0.75, eye.pitch - 0.85 * dipAt(plan, at)) }, center: bounds.center, radius: bounds.radius * 1.04 + spreadAt(plan, at) * 0.75 }, list);
    for (const el of tags.current?.children ?? []) {
      const tag = el as HTMLElement, m = marks.get(tag.dataset.id ?? '');
      tag.hidden = !m || !project;
      if (m && project) { const [x, y] = project(m); tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
    }
  }, [plan, at, now, eye, bounds]);

  useEffect(() => {
    const s = canvas.current && createScene(canvas.current);
    if (!s) { setFailed(true); return; }
    scene.current = s;
    return () => { s.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.load(plan.pieces, bounds.size); setAt((v) => Math.min(v, total)); }, [plan, bounds, total]);
  useEffect(() => { paint(); }, [paint]);
  useEffect(() => {
    if (!canvas.current) return;
    const watch = new ResizeObserver(() => paint());
    watch.observe(canvas.current);
    return () => watch.disconnect();
  }, [paint]);

  /* 재생 */
  useEffect(() => {
    if (goal == null) return;
    let last = 0, frame = requestAnimationFrame(function tick(t) {
      const gone = last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t;
      setAt((v) => Math.min(goal, v + gone / SECONDS));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [goal]);
  useEffect(() => { if (goal != null && at >= goal) setGoal(null); }, [at, goal]);

  const play = (from: number, to: number) => { if (calm()) { setGoal(null); setAt(to); } else { setAt(from); setGoal(to); } };
  const still = (v: number) => { setGoal(null); setAt(v); };
  const forward = () => { const n = Math.min(total, Math.floor(at + 1e-6) + 1); play(at, n); };
  const back = () => still(Math.max(0, Math.ceil(at - 1e-6) - 1));

  /* 돌려 보기 — 가로는 돌리고, 세로는 폰에서 화면을 넘기는 데 양보(CSS touch-action) */
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const down = (e: PointerEvent<HTMLCanvasElement>) => { if (drag.current || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    drag.current = { ...d, x: e.clientX, y: e.clientY };
    turn(dx * 0.009, dy * 0.007);
  };
  const up = (e: PointerEvent) => { if (drag.current?.id === e.pointerId) drag.current = null; };
  const turn = (yaw: number, pitch: number) => setEye((v) => ({ ...v, yaw: v.yaw + yaw, pitch: Math.min(1.5, Math.max(-0.5, v.pitch + pitch)) }));
  const zoom = (k: number) => setEye((v) => ({ ...v, zoom: Math.min(4, Math.max(0.6, v.zoom * k)) }));
  const keys = (e: KeyboardEvent) => {
    const k = ({ ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] } as Record<string, [number, number]>)[e.key];
    if (k) { e.preventDefault(); turn(...k); }
  };

  return (
    <div className="mc-size mc-asm">
      <section className="card mc-stage">
        <div className="mc-now">
          <b>{done ? '완성' : <><i>{now + 1}</i>{step.title}</>}</b>
          <p>{done ? `부재 ${plan.pieces.filter((p) => p.id !== 'fix').length}개를 ${total}단계로 맞춥니다.` : step.how}</p>
        </div>
        <div className="mc-3d">
          <canvas ref={canvas} tabIndex={0} role="img" aria-label={`${noun} 3D 조립 모습. 끌거나 화살표 키로 돌려 봅니다`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} />
          <div className="tags" ref={tags} aria-hidden="true">{[...new Map(plan.steps.flatMap((s) => s.parts).map((p) => [p.id, p])).values()].filter((p) => p.no).map((p) => <span key={p.id} data-id={p.id} hidden>{p.no}</span>)}</div>
          <div className="eyes">
            <button type="button" aria-label="확대" title="확대" data-track="asm-zoom" onClick={() => zoom(1.25)}>+</button>
            <button type="button" aria-label="축소" title="축소" data-track="asm-zoom" onClick={() => zoom(0.8)}>−</button>
            <button type="button" data-track={'asm-' + other} onClick={() => setEye((v) => ({ ...OTHER[other].eye, zoom: v.zoom }))}>{OTHER[other].name}</button>
            <button type="button" data-track="asm-home" onClick={() => setEye(HOME)}>처음</button>
          </div>
          {failed && <p className="mc-hint">이 브라우저에서는 3D를 그릴 수 없습니다. 순서는 목록에서 볼 수 있습니다.</p>}
        </div>
        <input className="scrub" type="range" aria-label="조립 진행" aria-valuetext={done ? '완성' : `${now + 1}단계 ${step.title}`} min={0} max={total} step={0.01} value={at} data-track="asm-scrub" onChange={(e) => still(Number(e.target.value))} />
        <div className="mc-play">
          <button type="button" className="mc-btn" disabled={at <= 0} data-track="asm-prev" onClick={back}>‹ 이전</button>
          <button type="button" className="btn-fix" data-track="asm-play" onClick={() => (goal != null ? still(at) : play(done ? 0 : at, total))}>{goal != null ? '멈춤' : done ? '처음부터 조립하기' : '이어서 보기'}</button>
          <button type="button" className="mc-btn" disabled={done} data-track="asm-next" onClick={forward}>다음 ›</button>
        </div>
      </section>
      <section className="card">
        <h2>조립 순서<small>{total}단계</small></h2>
        <ol className="mc-order">
          {plan.steps.map((s, i) => (
            <li key={s.title}>
              <button type="button" aria-current={i === now ? 'step' : undefined} className={i < at - 1 + 1e-6 && i !== now ? 'past' : undefined} data-track="asm-step" onClick={() => play(i, i + 1)}>
                <i>{i + 1}</i>
                <span>
                  <b>{s.title}</b>
                  {s.parts.length > 0 && <small>{s.parts.map((p) => <em key={p.id}>{p.no && <u>{p.no}</u>}{p.name} {p.qty}개</em>)}</small>}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mc-note">순서를 누르면 그 단계만 움직입니다. 동그란 번호는 「구조 · 짜임」의 부재 번호입니다. 본드를 바르기 전에 이 순서대로 한 번 끼워 보세요.</p>
      </section>
    </div>
  );
}
