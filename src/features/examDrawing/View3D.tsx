import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as RMouse, type PointerEvent as RPointer } from 'react';
import { createPortal } from 'react-dom';
import { createViewer, HOME, middle, type Camera, type Viewer } from './gl';
import { DOOR_TYPES, PARTS, type DoorType, type PartId } from './model';
import { buildPieces, meshOf, type Mesh, type PieceId } from './solids';
import { useDialog } from './useDialog';

const LIST: { id: PieceId; name: string; part: PartId }[] = [
  { id: 'top', name: '천판', part: 'top' }, { id: 'sideL', name: '옆판 왼쪽 (사개)', part: 'sides' }, { id: 'sideR', name: '옆판 오른쪽 (주먹장)', part: 'sides' },
  { id: 'bottom', name: '바닥판', part: 'bottom' }, { id: 'shelf', name: '선반', part: 'shelf' }, { id: 'back', name: '뒤판', part: 'back' },
  { id: 'stile', name: '문 세로재', part: 'stile' }, { id: 'rail', name: '문 가로재', part: 'rail' }, { id: 'panel', name: '문 알판', part: 'panel' },
  { id: 'dowel', name: '선반다보', part: 'dowel' }, { id: 'hinge', name: '경첩', part: 'hinge' }, { id: 'knob', name: '손잡이', part: 'knob' }, { id: 'catch', name: '자석 빠찌링', part: 'catch' },
];
const ALL = LIST.map((p) => p.id);
const shortName = (id: PieceId) => LIST.find((p) => p.id === id)!.name.replace(/ \(.*/, '');
const DOOR: PieceId[] = ['stile', 'rail', 'panel', 'hinge', 'knob'];
/* 묶음 — 각각 켜고 끔(둘 다 켜면 전체) */
const GROUPS: { name: string; ids: PieceId[] }[] = [{ name: '몸통', ids: ALL.filter((x) => !DOOR.includes(x)) }, { name: '문', ids: DOOR }];

/* 문 열기 — 경첩 핀을 축으로 90도, 천천히 시작해 천천히 멈춤 */
const OPEN = Math.PI / 2, OPEN_MS = 1300;
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/* 철물은 그것만 볼 때 잘 보이는 각도로 돌려 줌 */
const BEST: Partial<Record<PieceId, { yaw: number; pitch: number }>> = { hinge: { yaw: 1.15, pitch: 0.22 }, catch: { yaw: 0.8, pitch: -0.5 }, knob: { yaw: 2.1, pitch: 0.3 } };

interface Props { type: DoorType; onType: (t: DoorType) => void; onCad: () => void; onClose: () => void }

/** 3D 보기 — 드래그 돌리기, 오른쪽 드래그(Shift) 이동, 휠 · 핀치 확대, 벌려 보기, 부재별 보기 */
export function View3D({ type, onType, onCad, onClose }: Props) {
  const [show, setShow] = useState<PieceId[]>(ALL);
  const [focus, setFocus] = useState(false); /* 「이것만」으로 한 부재에 다가가 있음 */
  const [spread, setSpread] = useState(false);
  const [level, setLevel] = useState(100); /* 벌림 정도(%) — 껐다 켜도 남음 */
  const [open, setOpen] = useState(false); /* 문 열어 보기 */
  const [names, setNames] = useState(false); /* 이름표 */
  const [tucked, setTucked] = useState<PieceId[]>([]); /* 이름표를 눌러 숨긴 부재 */
  const [list, setList] = useState(() => window.innerWidth >= 900);
  const [broken, setBroken] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const cam = useRef<Camera>({ ...HOME });
  const scale = useRef(1);
  const amount = useRef(0);
  const room = useRef(0); /* 화면을 맞춘 벌림 — 벌려 보기를 켜면 다 벌린 크기에 맞춰 둠 */
  const door = useRef({ t: 0, at: 0 }); /* 열린 정도 0~1, 바로 앞 장면의 시각 */
  const raf = useRef(0);
  const before = useRef<Camera | null>(null); /* 「이것만」을 누르기 전에 보던 화면 */
  const press = useRef({ x: 0, y: 0, moved: false }); /* 이름표를 누른 것인지 끈 것인지 */
  const fingers = useRef(new Map<number, { x: number; y: number; pan: boolean }>());
  const meshes = useMemo(() => buildPieces(type).map(meshOf), [type]);

  const now = useRef({ show, focus, spread, level, open, names, meshes });
  const paint = useCallback((time: number) => {
    raf.current = 0;
    const s = now.current;
    const goal = s.spread ? s.level / 100 : 0, left = goal - amount.current;
    amount.current = Math.abs(left) < 0.004 ? goal : amount.current + left * 0.16;
    const wide = s.spread ? 1 : 0, gap = wide - room.current;
    room.current = Math.abs(gap) < 0.004 ? wide : room.current + gap * 0.16;
    const d = door.current, aim = s.open ? 1 : 0;
    if (d.t !== aim) {
      const step = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : (d.at ? Math.min(50, time - d.at) : 16) / OPEN_MS;
      d.t = aim ? Math.min(1, d.t + step) : Math.max(0, d.t - step);
    }
    d.at = d.t === aim ? 0 : time;
    const angle = OPEN * ease(d.t);
    const seen = (m: Mesh) => s.show.includes(m.id) && (s.focus ? !m.twin : !m.on || s.show.includes(m.on));
    const frame = viewer.current?.draw(seen, s.focus ? seen : () => true, amount.current, s.focus ? amount.current : room.current, angle, s.focus, cam.current);
    if (frame) scale.current = frame.mmPerPx;
    /* 이름 — 보이는 부재에만 */
    const box = labels.current;
    if (box) {
      const spots = frame && s.names ? s.meshes.filter((m) => !m.quiet && !(s.focus && m.twin) && s.show.includes(m.id)).flatMap((m) => { const at = frame.project(middle(m, amount.current, angle)); return at ? [{ id: m.id, at }] : []; }) : [];
      while (box.children.length > spots.length) box.lastChild!.remove();
      while (box.children.length < spots.length) { const b = document.createElement('button'); b.type = 'button'; box.append(b); }
      const taken: { x: number; y: number; w: number }[] = [];
      spots.forEach(({ id, at }, i) => {
        const el = box.children[i] as HTMLElement;
        const name = shortName(id);
        if (el.dataset.id !== id) { el.dataset.id = id; el.textContent = name; el.title = `${name} 숨기기`; el.setAttribute('aria-label', `${name} 숨기기`); }
        /* 먼저 놓은 이름표와 겹치면 아래로 비켜남 */
        const w = name.length * 12 + 20;
        let y = at[1];
        for (let k = 0; k < 6 && taken.some((t) => Math.abs(t.x - at[0]) < (t.w + w) / 2 && Math.abs(t.y - y) < 26); k++) y += 27;
        taken.push({ x: at[0], y, w });
        el.style.transform = `translate(${at[0]}px,${y}px) translate(-50%,-50%)`;
      });
    }
    if (amount.current !== goal || room.current !== wide || d.t !== aim) raf.current = requestAnimationFrame(paint);
  }, []);
  const redraw = useCallback(() => { if (!raf.current) raf.current = requestAnimationFrame(paint); }, [paint]);

  useEffect(() => { now.current = { show, focus, spread, level, open, names, meshes }; redraw(); }, [show, focus, spread, level, open, names, meshes, redraw]);
  useEffect(() => {
    const cv = canvas.current!;
    viewer.current = createViewer(cv);
    if (!viewer.current) setBroken(true);
    const ro = new ResizeObserver(redraw);
    ro.observe(cv);
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015) * (e.deltaMode === 1 ? 16 : 1))); };
    const stage = cv.parentElement!; /* 이름표 위에서도 확대되게 */
    stage.addEventListener('wheel', wheel, { passive: false });
    return () => { ro.disconnect(); stage.removeEventListener('wheel', wheel); cancelAnimationFrame(raf.current); raf.current = 0; viewer.current?.dispose(); viewer.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redraw]);
  useEffect(() => { viewer.current?.load(meshes); redraw(); }, [meshes, redraw]);

  function zoom(f: number) { cam.current.zoom = Math.min(12, Math.max(0.25, cam.current.zoom * f)); redraw(); }
  const home = () => { cam.current = { ...HOME }; redraw(); };
  const look = (yaw: number, pitch: number) => { cam.current = { ...HOME, yaw, pitch }; redraw(); };
  /* 부재를 켜고 꺼도 보던 화면은 그대로. 「이것만」만 그 부재로 다가가고, 풀면 보던 화면으로 돌아옴 */
  const reveal = (ids: PieceId[]) => {
    if (before.current) { cam.current = before.current; before.current = null; }
    setFocus(false);
    setShow(ids);
  };
  const only = (id: PieceId) => {
    const best = BEST[id];
    before.current ??= { ...cam.current };
    cam.current = { ...cam.current, ...best, zoom: best ? 0.85 : 1, panX: 0, panY: 0 };
    setFocus(true);
    setShow([id]);
  };
  const toggle = (ids: PieceId[]) => reveal(ids.every((x) => show.includes(x)) ? show.filter((x) => !ids.includes(x)) : [...show.filter((x) => !ids.includes(x)), ...ids]);
  useDialog(dialog, onClose, (k) => { if (k === '+' || k === '=') zoom(1.25); else if (k === '-') zoom(1 / 1.25); else if (k === '0') home(); });

  const down = (e: RPointer) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); };
  const up = (e: RPointer) => { fingers.current.delete(e.pointerId); };
  const drag = (e: RPointer) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    if (e.pointerType === 'mouse' && !e.buttons) { up(e); return; }
    if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 5) press.current.moved = true;
    const p = { x: e.clientX, y: e.clientY, pan: was.pan }, dx = p.x - was.x, dy = p.y - was.y, c = cam.current;
    const other = [...fingers.current].find(([n]) => n !== e.pointerId)?.[1];
    const slide = (k: number) => { c.panX -= dx * scale.current * k; c.panY += dy * scale.current * k; };
    if (other) { zoom(Math.hypot(p.x - other.x, p.y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y))); slide(0.5); }
    else if (was.pan) slide(1);
    else { c.yaw -= dx * 0.008; c.pitch = Math.max(-1.55, Math.min(1.55, c.pitch + dy * 0.008)); }
    fingers.current.set(e.pointerId, p);
    redraw();
  };

  /* 이름표: 누르면 그 부재를 숨기고, 끌면 모형이 돌아감 */
  const downLabel = (e: RPointer) => { press.current = { x: e.clientX, y: e.clientY, moved: false }; fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); };
  const tuck = (e: RMouse) => {
    const id = (e.target as HTMLElement).dataset.id as PieceId | undefined;
    if (!id || (press.current.moved && e.detail > 0)) return;
    reveal(show.filter((x) => x !== id));
    setTucked([...tucked.filter((x) => x !== id && !show.includes(x)), id]);
  };
  const hidden = tucked.filter((x) => !show.includes(x));

  const solo = focus ? LIST.find((p) => p.id === show[0]) : undefined;
  /* 문이 화면에 있을 때만 열 수 있음(부재 하나만 볼 때는 제외) */
  const canOpen = !focus && show.some((x) => x !== 'hinge' && DOOR.includes(x));
  const info = solo && PARTS.find((p) => p.id === solo.part);

  return createPortal(
    <div ref={dialog} className="ed-full" role="dialog" aria-modal="true" aria-label="기능사 도면 3D 보기" tabIndex={-1}>
      <div className="ed-top">
        <div className="ed-seg" role="group" aria-label="보기 전환">
          <button type="button" aria-pressed={false} data-track="cad" onClick={onCad}>⛶ 도면</button><button type="button" aria-pressed={true} data-track="3d">🧊 3D</button>
        </div>
        <div className="ed-seg" role="group" aria-label="문 맞춤 형">
          {DOOR_TYPES.map((t) => <button key={t} type="button" aria-pressed={t === type} data-track={'door-' + (DOOR_TYPES.indexOf(t) + 1)} onClick={() => onType(t)}>{t}형</button>)}
        </div>
        <div className="ed-zoom">
          <button type="button" aria-pressed={open && canOpen} disabled={!canOpen} title={canOpen ? undefined : '문을 켜면 열어 볼 수 있습니다'} data-track="open-door" onClick={() => setOpen(!open)}>문 열어 보기</button>
          <button type="button" aria-pressed={spread} data-track="spread" onClick={() => setSpread(!spread)}>벌려 보기</button>
          <label className="ed-check"><input type="checkbox" data-track="names" checked={names} onChange={() => setNames(!names)} />이름 보기</label>
          <button type="button" aria-label="축소" data-track="zoom" onClick={() => zoom(1 / 1.25)}>−</button>
          <button type="button" aria-label="확대" data-track="zoom" onClick={() => zoom(1.25)}>+</button>
          <button type="button" data-track="home" onClick={home}>처음 각도</button>
          <button type="button" data-track="behind" onClick={() => look(Math.PI + 0.6, 0.38)}>뒤에서</button>
          <button type="button" aria-pressed={list} data-track="part-list" onClick={() => setList(!list)}>부재별</button>
        </div>
        <button type="button" className="ed-close" aria-label="3D 보기 닫기" data-track="close" onClick={onClose}>×</button>
      </div>
      <div className="ed-body">
        <div className="ed-stage ed-3d">
          <canvas ref={canvas} role="img" aria-label="소형수납장 3D 모형" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onDoubleClick={home} />
          <div ref={labels} className="ed-names" role="group" aria-label="부재 이름표" onPointerDown={downLabel} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onClick={tuck} />
          {spread && !focus && show.length > 0 && (
            <label className="ed-spread">
              <span>벌림 정도</span>
              <input type="range" min={0} max={100} value={level} aria-valuetext={`${level}%`} style={{ '--at': `${level}%` } as CSSProperties} onChange={(e) => setLevel(+e.target.value)} />
              <output>{level}%</output>
            </label>
          )}
          {names && show.length > 0 && !solo && (
            <div className="ed-tucked">
              {hidden.length
                ? <><span>숨긴 부재</span>{hidden.map((id) => <button key={id} type="button" aria-label={`${shortName(id)} 다시 보기`} data-track="reveal" onClick={() => reveal([...show, id])}>{shortName(id)} <i aria-hidden="true">↺</i></button>)}{hidden.length > 1 && <button type="button" className="all" data-track="reveal" onClick={() => reveal([...show, ...hidden])}>모두 다시 보기</button>}</>
                : <span>이름표를 누르면 그 부재가 숨겨집니다</span>}
            </div>
          )}
          {info && <p className="ed-solo"><b>{solo.name}</b> {info.size !== '—' && info.size}{solo.id === 'hinge' && ` × ${info.qty}`}<br />{info.note}</p>}
          {!show.length && <p className="ed-empty">보이는 부재가 없습니다. 목록에서 골라 주세요.</p>}
          {broken && <p className="ed-empty">이 브라우저에서는 3D를 볼 수 없습니다.</p>}
        </div>
        {list && (
          <aside className="ed-side ed-pick" aria-label="부재별 보기">
            <div className="ed-sets" role="group" aria-label="묶음 보이기">
              <button type="button" aria-pressed={show.length === ALL.length} data-track="reveal-all" onClick={() => reveal(ALL)}>전체</button>
              {GROUPS.map((g) => {
                const n = g.ids.filter((x) => show.includes(x)).length, on = n === g.ids.length;
                return <button key={g.name} type="button" className="grp" aria-pressed={on ? true : n ? 'mixed' : false} title={on ? `${g.name} 숨기기` : `${g.name} 보이기`} data-track="part-group" onClick={() => toggle(g.ids)}><span aria-hidden="true">{on ? '✓' : n ? '–' : ''}</span>{g.name}</button>;
              })}
            </div>
            {LIST.map((p) => (
              <div key={p.id} className="row">
                <label><input type="checkbox" data-track="part-toggle" checked={show.includes(p.id)} onChange={() => toggle([p.id])} />{p.name}</label>
                <button type="button" aria-pressed={solo?.id === p.id} aria-label={`${p.name}만 보기`} data-track="part-only" onClick={() => (solo?.id === p.id ? reveal(ALL) : only(p.id))}>이것만</button>
              </div>
            ))}
          </aside>
        )}
      </div>
      <div className="ed-foot">
        <span className="ed-warn">진한 면은 마구리입니다</span>
        <span className="ed-help">드래그 돌리기 · 오른쪽 드래그(Shift+드래그) 이동 · 휠 · 핀치 확대/축소 · 더블클릭 처음 각도</span>
      </div>
    </div>,
    document.body,
  );
}
