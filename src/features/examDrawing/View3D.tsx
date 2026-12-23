import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointer } from 'react';
import { createPortal } from 'react-dom';
import { createViewer, HOME, middle, type Camera, type Viewer } from './gl';
import { DOOR_TYPES, PARTS, type DoorType, type PartId } from './model';
import { buildPieces, meshOf, type PieceId } from './solids';
import { useDialog } from './useDialog';

const LIST: { id: PieceId; name: string; part: PartId }[] = [
  { id: 'top', name: '천판', part: 'top' }, { id: 'sideL', name: '옆판 왼쪽 (사개)', part: 'sides' }, { id: 'sideR', name: '옆판 오른쪽 (주먹장)', part: 'sides' },
  { id: 'bottom', name: '바닥판', part: 'bottom' }, { id: 'shelf', name: '선반', part: 'shelf' }, { id: 'back', name: '뒤판', part: 'back' },
  { id: 'stile', name: '문 세로재', part: 'stile' }, { id: 'rail', name: '문 가로재', part: 'rail' }, { id: 'panel', name: '문 알판', part: 'panel' },
  { id: 'dowel', name: '선반다보', part: 'dowel' }, { id: 'hinge', name: '경첩', part: 'hinge' }, { id: 'knob', name: '손잡이', part: 'knob' }, { id: 'catch', name: '자석 빠찌링', part: 'catch' },
];
const ALL = LIST.map((p) => p.id);
const DOOR: PieceId[] = ['stile', 'rail', 'panel', 'hinge', 'knob'];
/* 묶음 — 각각 켜고 끔(둘 다 켜면 전체) */
const GROUPS: { name: string; ids: PieceId[] }[] = [{ name: '몸통', ids: ALL.filter((x) => !DOOR.includes(x)) }, { name: '문', ids: DOOR }];

/* 철물은 그것만 볼 때 잘 보이는 각도로 돌려 줌 */
const BEST: Partial<Record<PieceId, { yaw: number; pitch: number }>> = { hinge: { yaw: 1.15, pitch: 0.22 }, catch: { yaw: 0.8, pitch: -0.5 } };

interface Props { type: DoorType; onType: (t: DoorType) => void; onCad: () => void; onClose: () => void }

/** 3D 보기 — 드래그 돌리기, 오른쪽 드래그(Shift) 이동, 휠 · 핀치 확대, 벌려 보기, 부재별 보기 */
export function View3D({ type, onType, onCad, onClose }: Props) {
  const [show, setShow] = useState<PieceId[]>(ALL);
  const [spread, setSpread] = useState(false);
  const [names, setNames] = useState(false); /* 이름표 */
  const [list, setList] = useState(() => window.innerWidth >= 900);
  const [broken, setBroken] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const cam = useRef<Camera>({ ...HOME });
  const scale = useRef(1);
  const amount = useRef(0);
  const raf = useRef(0);
  const aimed = useRef(false); /* 철물에 맞춰 각도를 돌려 둔 상태 */
  const fingers = useRef(new Map<number, { x: number; y: number; pan: boolean }>());
  const meshes = useMemo(() => buildPieces(type).map(meshOf), [type]);

  const now = useRef({ show, spread, names, meshes });
  const paint = useCallback(() => {
    raf.current = 0;
    const s = now.current;
    const goal = s.spread ? 1 : 0, left = goal - amount.current;
    amount.current = Math.abs(left) < 0.004 ? goal : amount.current + left * 0.16;
    const frame = viewer.current?.draw((m) => s.show.includes(m.id) && (s.show.length === 1 ? !m.twin : !m.on || s.show.includes(m.on)), amount.current, s.show.length === 1, cam.current);
    if (frame) scale.current = frame.mmPerPx;
    /* 이름 — 보이는 부재에만 */
    const box = labels.current;
    if (box) {
      const spots = frame && s.names ? s.meshes.filter((m) => !m.quiet && !(s.show.length === 1 && m.twin) && s.show.includes(m.id)).flatMap((m) => { const at = frame.project(middle(m, amount.current)); return at ? [{ id: m.id, at }] : []; }) : [];
      while (box.children.length > spots.length) box.lastChild!.remove();
      while (box.children.length < spots.length) box.append(document.createElement('span'));
      const taken: { x: number; y: number; w: number }[] = [];
      spots.forEach(({ id, at }, i) => {
        const el = box.children[i] as HTMLElement;
        el.textContent = LIST.find((p) => p.id === id)!.name.replace(/ \(.*/, '');
        /* 먼저 놓은 이름표와 겹치면 아래로 비켜남 */
        const w = el.textContent.length * 12 + 18;
        let y = at[1];
        for (let k = 0; k < 6 && taken.some((t) => Math.abs(t.x - at[0]) < (t.w + w) / 2 && Math.abs(t.y - y) < 23); k++) y += 24;
        taken.push({ x: at[0], y, w });
        el.style.transform = `translate(${at[0]}px,${y}px) translate(-50%,-50%)`;
      });
    }
    if (amount.current !== goal) raf.current = requestAnimationFrame(paint);
  }, []);
  const redraw = useCallback(() => { if (!raf.current) raf.current = requestAnimationFrame(paint); }, [paint]);

  useEffect(() => { now.current = { show, spread, names, meshes }; redraw(); }, [show, spread, names, meshes, redraw]);
  useEffect(() => {
    const cv = canvas.current!;
    viewer.current = createViewer(cv);
    if (!viewer.current) setBroken(true);
    const ro = new ResizeObserver(redraw);
    ro.observe(cv);
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015) * (e.deltaMode === 1 ? 16 : 1))); };
    cv.addEventListener('wheel', wheel, { passive: false });
    return () => { ro.disconnect(); cv.removeEventListener('wheel', wheel); cancelAnimationFrame(raf.current); raf.current = 0; viewer.current?.dispose(); viewer.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redraw]);
  useEffect(() => { viewer.current?.load(meshes); redraw(); }, [meshes, redraw]);

  function zoom(f: number) { cam.current.zoom = Math.min(12, Math.max(0.25, cam.current.zoom * f)); redraw(); }
  const home = () => { cam.current = { ...HOME }; redraw(); };
  const look = (yaw: number, pitch: number) => { cam.current = { ...HOME, yaw, pitch }; redraw(); };
  const pick = (ids: PieceId[]) => {
    const best = ids.length === 1 ? BEST[ids[0]] : undefined;
    setShow(ids);
    cam.current = { ...(best ? { ...HOME, ...best } : aimed.current ? HOME : cam.current), zoom: best ? 0.85 : 1, panX: 0, panY: 0 };
    aimed.current = !!best;
  };
  /* 묶음을 켜고 끌 때는 보던 각도와 확대를 그대로 둠 */
  const toggle = (ids: PieceId[]) => {
    const rest = show.filter((x) => !ids.includes(x));
    if (aimed.current) { cam.current = { ...HOME }; aimed.current = false; }
    setShow(ids.every((x) => show.includes(x)) ? rest : [...rest, ...ids]);
  };
  useDialog(dialog, onClose, (k) => { if (k === '+' || k === '=') zoom(1.25); else if (k === '-') zoom(1 / 1.25); else if (k === '0') home(); });

  const down = (e: RPointer) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); };
  const up = (e: RPointer) => { fingers.current.delete(e.pointerId); };
  const drag = (e: RPointer) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const p = { x: e.clientX, y: e.clientY, pan: was.pan }, dx = p.x - was.x, dy = p.y - was.y, c = cam.current;
    const other = [...fingers.current].find(([n]) => n !== e.pointerId)?.[1];
    const slide = (k: number) => { c.panX -= dx * scale.current * k; c.panY += dy * scale.current * k; };
    if (other) { zoom(Math.hypot(p.x - other.x, p.y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y))); slide(0.5); }
    else if (was.pan) slide(1);
    else { c.yaw -= dx * 0.008; c.pitch = Math.max(-1.55, Math.min(1.55, c.pitch + dy * 0.008)); }
    fingers.current.set(e.pointerId, p);
    redraw();
  };

  const solo = show.length === 1 ? LIST.find((p) => p.id === show[0]) : undefined;
  const info = solo && PARTS.find((p) => p.id === solo.part);

  return createPortal(
    <div ref={dialog} className="ed-full" role="dialog" aria-modal="true" aria-label="기능사 도면 3D 보기" tabIndex={-1}>
      <div className="ed-top">
        <div className="ed-seg" role="group" aria-label="보기 전환">
          <button type="button" aria-pressed={false} onClick={onCad}>⛶ 도면</button><button type="button" aria-pressed={true}>🧊 3D</button>
        </div>
        <div className="ed-seg" role="group" aria-label="문 맞춤 형">
          {DOOR_TYPES.map((t) => <button key={t} type="button" aria-pressed={t === type} onClick={() => onType(t)}>{t}형</button>)}
        </div>
        <div className="ed-zoom">
          <button type="button" aria-pressed={spread} onClick={() => setSpread(!spread)}>벌려 보기</button>
          <label className="ed-check"><input type="checkbox" checked={names} onChange={() => setNames(!names)} />이름 보기</label>
          <button type="button" aria-label="축소" onClick={() => zoom(1 / 1.25)}>−</button>
          <button type="button" aria-label="확대" onClick={() => zoom(1.25)}>+</button>
          <button type="button" onClick={home}>처음 각도</button>
          <button type="button" onClick={() => look(Math.PI + 0.6, 0.38)}>뒤에서</button>
          <button type="button" aria-pressed={list} onClick={() => setList(!list)}>부재별</button>
        </div>
        <button type="button" className="ed-close" aria-label="3D 보기 닫기" onClick={onClose}>×</button>
      </div>
      <div className="ed-body">
        <div className="ed-stage ed-3d">
          <canvas ref={canvas} role="img" aria-label="소형수납장 3D 모형" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onDoubleClick={home} />
          <div ref={labels} className="ed-names" aria-hidden="true" />
          {info && <p className="ed-solo"><b>{solo.name}</b> {info.size !== '—' && info.size}{solo.id === 'hinge' && ` × ${info.qty}`}<br />{info.note}</p>}
          {!show.length && <p className="ed-empty">보이는 부재가 없습니다. 목록에서 골라 주세요.</p>}
          {broken && <p className="ed-empty">이 브라우저에서는 3D를 볼 수 없습니다.</p>}
        </div>
        {list && (
          <aside className="ed-side ed-pick" aria-label="부재별 보기">
            <div className="ed-sets" role="group" aria-label="묶음 보이기">
              <button type="button" aria-pressed={show.length === ALL.length} onClick={() => pick(ALL)}>전체</button>
              {GROUPS.map((g) => {
                const n = g.ids.filter((x) => show.includes(x)).length, on = n === g.ids.length;
                return <button key={g.name} type="button" className="grp" aria-pressed={on ? true : n ? 'mixed' : false} title={on ? `${g.name} 숨기기` : `${g.name} 보이기`} onClick={() => toggle(g.ids)}><span aria-hidden="true">{on ? '✓' : n ? '–' : ''}</span>{g.name}</button>;
              })}
            </div>
            {LIST.map((p) => (
              <div key={p.id} className="row">
                <label><input type="checkbox" checked={show.includes(p.id)} onChange={() => setShow(show.includes(p.id) ? show.filter((x) => x !== p.id) : [...show, p.id])} />{p.name}</label>
                <button type="button" aria-pressed={solo?.id === p.id} aria-label={`${p.name}만 보기`} onClick={() => pick(solo?.id === p.id ? ALL : [p.id])}>이것만</button>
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
