import { useRef, useState, type PointerEvent } from 'react';
import { Figure, Strokes } from './Figure';
import { sizesOf, specs, bodyOf, type Chair, type Stroke, type View } from './model';

const VIEWS: { key: View; name: string }[] = [{ key: 'side', name: '옆모습' }, { key: 'front', name: '앞모습' }];
const PENS = [{ w: 8, name: '가는 펜' }, { w: 22, name: '굵은 펜' }];

/* 스케치 — 실제 크기의 사람 위에 손으로 그립니다. 획은 mm 좌표로 저장되어 사이즈 단계에 그대로 겹쳐집니다 */
export function Sketch({ chair, onChange }: { chair: Chair; onChange: (view: View, list: Stroke[]) => void }) {
  const [view, setView] = useState<View>('side');
  const [pen, setPen] = useState(PENS[0].w);
  const [person, setPerson] = useState(true);
  const [guide, setGuide] = useState(true);
  const [ask, setAsk] = useState(false);
  const [draft, setDraft] = useState<Stroke | null>(null);
  const live = useRef<{ id: number; stroke: Stroke } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const list = chair.sketch[view];
  const sizes = sizesOf(specs(chair.idea), {});

  const at = (e: PointerEvent): [number, number] | null => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [Math.round(p.x), Math.round(p.y)];
  };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (live.current || e.button !== 0) return;
    const p = at(e);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    live.current = { id: e.pointerId, stroke: { w: pen, p } };
    setDraft(live.current.stroke);
    setAsk(false);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const now = live.current, p = at(e);
    if (!now || now.id !== e.pointerId || !p) return;
    const q = now.stroke.p;
    if (Math.hypot(p[0] - q[q.length - 2], p[1] - q[q.length - 1]) < 5) return;
    now.stroke = { ...now.stroke, p: [...q, ...p] };
    setDraft(now.stroke);
  };
  const up = (e: PointerEvent<SVGSVGElement>) => {
    const now = live.current;
    if (!now || now.id !== e.pointerId) return;
    live.current = null;
    setDraft(null);
    onChange(view, [...list, now.stroke]);
  };

  return (
    <section className="card mc-sketch">
      <div className="mc-tools">
        <div className="mc-seg" role="group" aria-label="그릴 방향">
          {VIEWS.map((v) => <button key={v.key} type="button" aria-pressed={v.key === view} data-track={'view-' + v.key} onClick={() => { setView(v.key); setAsk(false); }}>{v.name}</button>)}
        </div>
        <div className="mc-seg" role="group" aria-label="펜 굵기">
          {PENS.map((p) => <button key={p.w} type="button" aria-pressed={p.w === pen} aria-label={p.name} title={p.name} data-track="pen" onClick={() => setPen(p.w)}><i style={{ height: p.w / 3 }} /></button>)}
        </div>
        <label><input type="checkbox" data-track="guide-person" checked={person} onChange={(e) => setPerson(e.target.checked)} />사람</label>
        <label><input type="checkbox" data-track="guide-chair" checked={guide} onChange={(e) => setGuide(e.target.checked)} />추천 의자 밑그림</label>
        <span className="mc-sp" />
        {ask ? (
          <span className="mc-ask">이 스케치를 지울까요?
            <button type="button" className="mc-btn" data-track="clear-yes" onClick={() => { onChange(view, []); setAsk(false); }}>지우기</button>
            <button type="button" className="mc-btn" data-track="clear-no" onClick={() => setAsk(false)}>취소</button>
          </span>
        ) : (
          <>
            <button type="button" className="mc-btn" disabled={!list.length} data-track="undo" onClick={() => onChange(view, list.slice(0, -1))}>되돌리기</button>
            <button type="button" className="mc-btn" disabled={!list.length} data-track="clear" onClick={() => setAsk(true)}>모두 지우기</button>
          </>
        )}
      </div>
      <div className="mc-paper">
        <Figure view={view} body={bodyOf(chair.idea)} sizes={sizes} person={person} chair={guide} ghost label={`의자 ${VIEWS.find((v) => v.key === view)!.name} 스케치 종이`} svgRef={svg} className="draw" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <Strokes list={draft ? [...list, draft] : list} />
        </Figure>
        {!list.length && !draft && <p className="mc-hint">여기에 손가락이나 마우스로 의자를 그려 보세요</p>}
      </div>
      <p className="mc-note">눈금 한 칸은 100mm입니다. 사람은 키 {chair.idea.height / 10}cm로 그렸습니다.</p>
    </section>
  );
}
