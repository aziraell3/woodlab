import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointer, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { countHidden, Drawing } from './Drawing';
import { fitScale, layout, nearest, type Placed } from './layout';
import { useDialog } from './useDialog';
import { buildViews, DOOR_TYPES, PARTS, VIEW_KEYS, VIEW_LABEL, type DoorType, type PartId, type View, type ViewKey } from './model';

const REAL = 96 / 25.4; /* 화면 1mm ≈ 실제 1mm */
const MAX = 40;

function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

const unit = (w: number) => (w < 560 ? 0.72 : 1);
const move = (placed: Placed[], tx: number, ty: number) => placed.map((p) => ({ ...p, x: p.x + tx, y: p.y + ty }));

function fitted(views: View[], w: number, h: number, u: number) {
  const s = fitScale(views, w, h, u);
  const l = layout(views, s, u);
  return { s, tx: (w - l.w) / 2, ty: (h - l.h) / 2 };
}

/** 페이지 안의 미리보기 — 늘 화면에 맞춤, 확대는 CAD 보기에서 */
export function Preview({ views, part, onOpen }: { views: View[]; part: PartId | null; onOpen: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(box);
  const u = unit(w);
  const f = fitted(views, w, h, u);
  const placed = move(layout(views, f.s, u).placed, f.tx, f.ty);
  const hidden = w ? countHidden(placed, u) : 0;
  return (
    <>
      <div ref={box} className="ed-preview" onDoubleClick={onOpen}>
        {w > 0 && <svg width={w} height={h} role="img" aria-label={`소형수납장 ${views.map((v) => v.title).join(', ')}`}><Drawing placed={placed} part={part} u={u} w={w} h={h} /></svg>}
      </div>
      {hidden > 0 && <p className="ed-hint">좁아서 숨긴 치수 {hidden}개. CAD 보기에서 확대하면 보입니다.</p>}
    </>
  );
}

interface FullProps {
  type: DoorType; onType: (t: DoorType) => void;
  part: PartId | null; onPart: (p: PartId | null) => void;
  first: ViewKey; on3d: () => void; onClose: () => void;
}

/** CAD 보기 — 주먹장 CAD 화면과 같은 조작: 휠 · 핀치 확대, 드래그 이동, 더블클릭 맞춤 */
export function FullView({ type, onType, part, onPart, first, on3d, onClose }: FullProps) {
  const [keys, setKeys] = useState<ViewKey[]>([first]);
  const [cam, setCam] = useState<{ s: number; tx: number; ty: number } | null>(null); /* null = 맞춤 */
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [list, setList] = useState(() => window.innerWidth >= 900);
  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const { w, h } = useSize(stage);
  const u = unit(w);

  const views = useMemo(() => { const all = buildViews(type); return VIEW_KEYS.filter((k) => keys.includes(k)).map((k) => all[k]); }, [type, keys]);
  const fit = useMemo(() => fitted(views, w, h, u), [views, w, h, u]);
  const now = cam ?? fit;
  const placed = move(layout(views, now.s, u).placed, now.tx, now.ty);

  /* 커서 아래의 mm 자리를 그대로 두고 배율만 바꿉니다 */
  const zoomAt = (f: number, cx = w / 2, cy = h / 2, dx = 0, dy = 0) => setCam((c) => {
    const old = c ?? fit;
    const s = Math.min(MAX, Math.max(fit.s / 4, old.s * f));
    const p = nearest(move(layout(views, old.s, u).placed, old.tx, old.ty), cx, cy);
    const q = layout(views, s, u).placed.find((n) => n.view.key === p.view.key)!;
    return { s, tx: cx + dx - q.x - ((cx - p.x) / p.k) * q.k, ty: cy + dy - q.y - ((cy - p.y) / p.k) * q.k };
  });

  const act = useRef({ zoomAt });
  useEffect(() => { act.current = { zoomAt }; });
  useDialog(dialog, onClose, (k) => { if (k === '+' || k === '=') zoomAt(1.5); else if (k === '-') zoomAt(1 / 1.5); else if (k === '0') setCam(null); });

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      act.current.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015) * (e.deltaMode === 1 ? 16 : 1)), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const spot = (e: RPointer) => { const r = stage.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: RPointer) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, spot(e)); };
  const drag = (e: RPointer) => {
    const p = spot(e);
    setCursor(p);
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const other = [...fingers.current].find(([n]) => n !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, p);
    if (!other) { setCam((c) => { const o = c ?? fit; return { ...o, tx: o.tx + p.x - was.x, ty: o.ty + p.y - was.y }; }); return; }
    const mid = { x: (was.x + other.x) / 2, y: (was.y + other.y) / 2 };
    zoomAt(Math.hypot(p.x - other.x, p.y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y)), mid.x, mid.y, (p.x - was.x) / 2, (p.y - was.y) / 2);
  };
  const up = (e: RPointer) => { fingers.current.delete(e.pointerId); };

  const toggle = (k: ViewKey) => {
    if (keys.length === 1 && keys[0] === k) return; /* 마지막 하나는 끌 수 없음 */
    setKeys(keys.includes(k) ? keys.filter((x) => x !== k) : [...keys, k]);
    setCam(null);
  };

  const step = [1, 2, 5, 10, 20, 50, 100, 200].find((g) => g * now.s >= 9) ?? 500;
  const o = placed[0];
  const g = step * now.s;
  const on = cursor && w ? nearest(placed, cursor.x, cursor.y) : null;
  const hidden = w ? countHidden(placed, u) : 0;
  const missing = part && !views.some((v) => v.parts[part]);

  return createPortal(
    <div ref={dialog} className="ed-full" role="dialog" aria-modal="true" aria-label="기능사 도면 CAD 보기" tabIndex={-1}>
      <div className="ed-top">
        <div className="ed-seg" role="group" aria-label="보기 전환">
          <button type="button" aria-pressed={true} data-track="cad">⛶ 도면</button><button type="button" aria-pressed={false} data-track="3d" onClick={on3d}>🧊 3D</button>
        </div>
        <div className="ed-seg" role="group" aria-label="도면 보기">
          {VIEW_KEYS.map((k) => <button key={k} type="button" aria-pressed={keys.includes(k)} data-track={'view-' + k} onClick={() => toggle(k)}>{VIEW_LABEL[k]}</button>)}
        </div>
        <div className="ed-seg" role="group" aria-label="문 맞춤 형">
          {DOOR_TYPES.map((t) => <button key={t} type="button" aria-pressed={t === type} data-track={'door-' + (DOOR_TYPES.indexOf(t) + 1)} onClick={() => onType(t)}>{t}형</button>)}
        </div>
        <div className="ed-zoom">
          <button type="button" data-track="fit" onClick={() => setCam(null)}>맞춤</button>
          <button type="button" aria-label="축소" data-track="zoom" onClick={() => zoomAt(1 / 1.5)}>−</button>
          <span title="실척 대비 배율">{Math.round((now.s / REAL) * 100)}%</span>
          <button type="button" aria-label="확대" data-track="zoom" onClick={() => zoomAt(1.5)}>+</button>
          <button type="button" title="화면 1mm = 실제 1mm" data-track="real" onClick={() => zoomAt(REAL / now.s)}>실척</button>
          <button type="button" aria-pressed={list} data-track="part-list" onClick={() => setList(!list)}>부재 크기</button>
        </div>
        <button type="button" className="ed-close" aria-label="CAD 보기 닫기" data-track="close" onClick={onClose}>×</button>
      </div>
      <div className="ed-body">
        <div ref={stage} className="ed-stage" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setCursor(null)} onDoubleClick={() => setCam(null)}>
          {w > 0 && (
            <svg width={w} height={h} role="img" aria-label={`소형수납장 ${views.map((v) => v.title).join(', ')}`}>
              <defs>
                <pattern id="ed-grid" patternUnits="userSpaceOnUse" width={g} height={g} x={o.x} y={o.y}><path d={`M${g} 0H0V${g}`} className="ed-gridline" /></pattern>
                <pattern id="ed-grid10" patternUnits="userSpaceOnUse" width={g * 10} height={g * 10} x={o.x} y={o.y}><path d={`M${g * 10} 0H0V${g * 10}`} className="ed-gridline bold" /></pattern>
              </defs>
              <rect width={w} height={h} fill="url(#ed-grid)" /><rect width={w} height={h} fill="url(#ed-grid10)" />
              <Drawing placed={placed} part={part} u={u} w={w} h={h} />
            </svg>
          )}
        </div>
        {list && (
          <aside className="ed-side" aria-label="부재 크기">
            {PARTS.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === part} data-track="part" onClick={() => onPart(p.id === part ? null : p.id)}>
                <span>{p.name} × {p.qty}</span><b className={p.calc ? 'calc' : ''}>{p.size}</b>
              </button>
            ))}
          </aside>
        )}
      </div>
      <div className="ed-foot">
        <span className="ed-coord">{on && cursor ? `${VIEW_LABEL[on.view.key]} X ${((cursor.x - on.x) / on.k).toFixed(1)} · Y ${((cursor.y - on.y) / on.k).toFixed(1)} mm` : 'X — · Y — mm'}</span>
        <span className="ed-warn">{missing ? '고른 부재는 이 도면에 없습니다' : hidden > 0 ? `가려진 치수 ${hidden}개 · 확대하면 보입니다` : ''}</span>
        <span className="ed-help">휠 · 핀치 확대/축소 · 드래그 이동 · 더블클릭 맞춤</span>
      </div>
    </div>,
    document.body,
  );
}
