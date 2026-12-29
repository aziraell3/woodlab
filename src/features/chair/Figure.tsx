import type { PointerEventHandler, ReactNode, Ref } from 'react';
import { sideGeometry, totalHeight, type Body, type Pt, type SizeKey, type Sizes, type Stroke, type View } from './model';

/* 의자와 앉은 사람을 같은 축척으로 그립니다. 1칸 = 1mm, 화면 y = −높이 */

export function strokePath(p: number[]): string {
  if (p.length === 2) return `M${p[0]} ${p[1]}h.1`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}

export function Strokes({ list, className }: { list: Stroke[]; className?: string }) {
  return <g className={'mc-strokes ' + (className ?? '')}>{list.map((s, i) => <path key={i} d={strokePath(s.p)} strokeWidth={s.w} />)}</g>;
}

const poly = (pts: Pt[]) => 'M' + pts.map((p) => `${p.x} ${-p.y}`).join('L');

function PersonSide({ body, sizes }: { body: Body; sizes: Sizes }) {
  const g = sideGeometry(body, sizes), H = body.height;
  const toe = { x: g.ankle.x + 0.1 * H, y: g.sole + 0.02 * H };
  const heel = { x: g.ankle.x - 0.015 * H, y: g.sole + 0.02 * H };
  return (
    <g className="mc-person">
      <path d={poly([g.hip, g.shoulder])} strokeWidth={0.115 * H} />
      <path d={poly([g.shoulder, g.head])} strokeWidth={0.05 * H} />
      <path d={poly([g.hip, g.knee])} strokeWidth={0.085 * H} />
      <path d={poly([g.knee, g.ankle])} strokeWidth={0.058 * H} />
      <path d={poly([heel, toe])} strokeWidth={0.04 * H} />
      <path d={poly([g.shoulder, g.elbow, g.hand])} strokeWidth={0.042 * H} />
      <ellipse cx={g.head.x} cy={-g.head.y} rx={g.headR} ry={0.065 * H} />
    </g>
  );
}

function PersonFront({ body, sizes }: { body: Body; sizes: Sizes }) {
  const g = sideGeometry(body, sizes), H = body.height;
  const sh = 0.105 * H, kx = body.hip * 0.27;
  return (
    <g className="mc-person">
      <path className="solid" d={poly([{ x: -sh, y: g.shoulder.y }, { x: sh, y: g.shoulder.y }, { x: body.hip / 2 - 0.02 * H, y: g.hip.y }, { x: 0.02 * H - body.hip / 2, y: g.hip.y }]) + 'Z'} strokeWidth={0.04 * H} />
      <path d={poly([{ x: 0, y: g.shoulder.y }, { x: 0, y: g.head.y }])} strokeWidth={0.05 * H} />
      <ellipse cx={0} cy={-g.head.y} rx={0.045 * H} ry={0.065 * H} />
      {[-1, 1].map((k) => (
        <g key={k}>
          <path d={poly([{ x: k * kx, y: g.knee.y }, { x: k * kx, y: g.ankle.y }])} strokeWidth={0.062 * H} />
          <path d={poly([{ x: k * kx, y: g.sole + 0.025 * H }, { x: k * (kx + 0.008 * H), y: g.sole + 0.025 * H }])} strokeWidth={0.05 * H} />
          <path d={poly([{ x: k * (sh + 0.012 * H), y: g.shoulder.y }, { x: k * (sh + 0.022 * H), y: g.elbow.y }, { x: k * kx, y: g.hand.y - 0.02 * H }])} strokeWidth={0.042 * H} />
        </g>
      ))}
    </g>
  );
}

const SEAT_T = 25, LEG = 34;

function ChairSide({ body, sizes: s }: { body: Body; sizes: Sizes }) {
  const { seatBack: b, seatFront: f, backTop: t } = sideGeometry(body, s);
  const armY = s.seatH + s.armH;
  /* 팔걸이가 등받이와 만나는 곳 */
  const armX = t.y > b.y ? t.x * Math.min(1, (armY - b.y) / (t.y - b.y)) : 0;
  const frontX = f.x - LEG / 2 - 8;
  return (
    <g className="mc-chair">
      <path d={poly([{ x: LEG / 2, y: b.y - SEAT_T / 2 }, { x: LEG / 2 - (s.backH ? 40 : 0), y: LEG / 2 }])} strokeWidth={LEG} />
      <path d={poly([{ x: frontX, y: (s.armH ? armY : f.y) - SEAT_T / 2 }, { x: frontX, y: LEG / 2 }])} strokeWidth={LEG} />
      {s.backH > 0 && <path d={poly([{ x: b.x - 12, y: b.y - SEAT_T }, { x: t.x - 12, y: t.y }])} strokeWidth={24} />}
      {s.armH > 0 && <path d={poly([{ x: armX - 12, y: armY - 12 }, { x: f.x, y: armY - 12 }])} strokeWidth={24} />}
      <path d={poly([{ x: b.x, y: b.y - SEAT_T / 2 }, { x: f.x, y: f.y - SEAT_T / 2 }])} strokeWidth={SEAT_T} />
    </g>
  );
}

function ChairFront({ body, sizes: s }: { body: Body; sizes: Sizes }) {
  const { backTop: t } = sideGeometry(body, s), w = s.seatW / 2, lx = w - LEG / 2;
  return (
    <g className="mc-chair">
      {s.backH > 0 && <rect className="back" x={-w} y={-t.y} width={s.seatW} height={Math.max(0, t.y - s.seatH)} rx={14} />}
      {[-1, 1].map((k) => <path key={k} d={poly([{ x: k * lx, y: s.seatH - SEAT_T }, { x: k * lx, y: LEG / 2 }])} strokeWidth={LEG} />)}
      {s.armH > 0 && [-1, 1].map((k) => <path key={k} d={poly([{ x: k * (w + 18), y: s.seatH - 60 }, { x: k * (w + 18), y: s.seatH + s.armH - 18 }])} strokeWidth={LEG} />)}
      <rect className="seat" x={-w} y={-s.seatH} width={s.seatW} height={SEAT_T} rx={5} />
    </g>
  );
}

/* 치수선 — 가로 또는 세로 */
function Dim({ x1, y1, x2, y2, text, on, bad }: { x1: number; y1: number; x2: number; y2: number; text: string; on?: boolean; bad?: boolean }) {
  const v = x1 === x2, mx = (x1 + x2) / 2, my = -(y1 + y2) / 2;
  return (
    <g className={'mc-dim' + (on ? ' on' : '') + (bad ? ' bad' : '')}>
      <path d={`M${x1} ${-y1}L${x2} ${-y2}` + (v ? `M${x1 - 14} ${-y1}h28M${x2 - 14} ${-y2}h28` : `M${x1} ${-y1 - 14}v28M${x2} ${-y2 - 14}v28`)} />
      <text x={mx} y={v ? my : my + 48} transform={v ? `rotate(-90 ${mx} ${my})` : undefined} dy={v ? -14 : 0}>{text}</text>
    </g>
  );
}

interface Props {
  view: View;
  body: Body;
  sizes: Sizes;
  person?: boolean;
  chair?: boolean;
  dims?: boolean;
  ghost?: boolean;
  active?: SizeKey | null;
  bad?: SizeKey[];
  label: string;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: PointerEventHandler<SVGSVGElement>;
  children?: ReactNode;
}

export function Figure({ view, body, sizes: s, person = true, chair = true, dims, ghost, active, bad = [], label, svgRef, className, children, ...pointer }: Props) {
  const g = sideGeometry(body, s), total = totalHeight(body, s);
  const top = Math.ceil((Math.max(g.headTop, total) + 60) / 100) * 100;
  const left = view === 'side' ? -500 : -550, width = view === 'side' ? 1350 : 1100, foot = 130;
  /* 스케치 종이는 그림보다 넓으므로 눈금과 바닥을 양옆으로 더 그림 */
  const spare = svgRef ? 2000 : 0, gl = left - spare, gw = width + spare * 2;
  const grid: string[] = [];
  for (let y = 0; y <= top; y += 100) grid.push(`M${gl} ${-y}h${gw}`);
  for (let x = Math.ceil(gl / 100) * 100; x <= gl + gw; x += 100) grid.push(`M${x} 0V${-top}`);
  /* 발끝 앞에 뜬 높이, 그 앞에 앉는 높이 */
  const toe = g.ankle.x + 0.12 * body.height, hx = Math.max(g.seatFront.x + 250, toe + 130);
  const d = (k: SizeKey) => ({ on: active === k, bad: bad.includes(k) });
  const Person = view === 'side' ? PersonSide : PersonFront, ChairBody = view === 'side' ? ChairSide : ChairFront;

  return (
    <svg ref={svgRef} className={'mc-fig ' + (className ?? '')} viewBox={`${left} ${-top} ${width} ${top + foot}`} role="img" aria-label={label} {...pointer}>
      <path className="mc-grid" d={grid.join('')} />
      {view === 'front' && chair && <g className={ghost ? 'mc-ghost' : undefined}><ChairBody body={body} sizes={s} /></g>}
      {person && <Person body={body} sizes={s} />}
      {view === 'side' && chair && <g className={ghost ? 'mc-ghost' : undefined}><ChairBody body={body} sizes={s} /></g>}
      <path className="mc-floor" d={`M${gl} 0h${gw}`} />
      {dims && view === 'side' && (
        <>
          <Dim x1={hx} x2={hx} y1={0} y2={s.seatH} text={`${s.seatH}`} {...d('seatH')} />
          <Dim x1={0} x2={g.seatFront.x} y1={-40} y2={-40} text={`${s.seatD}`} {...d('seatD')} />
          {s.backH > 0 && <Dim x1={-260} x2={-260} y1={g.seatBack.y} y2={g.backTop.y} text={`${s.backH}`} {...d('backH')} />}
          <Dim x1={-400} x2={-400} y1={0} y2={total} text={`전체 ${total}`} />
          {s.armH > 0 && <Dim x1={g.seatFront.x + 130} x2={g.seatFront.x + 130} y1={s.seatH} y2={s.seatH + s.armH} text={`${s.armH}`} {...d('armH')} />}
          {s.backH > 0 && <text className={'mc-angle' + (active === 'backAngle' ? ' on' : '') + (bad.includes('backAngle') ? ' bad' : '')} x={-60} y={-g.seatBack.y + 75}>{s.backAngle}°</text>}
          {g.sole > 15 && <Dim x1={toe + 50} x2={toe + 50} y1={0} y2={g.sole} text={`${Math.round(g.sole)}`} bad />}
        </>
      )}
      {dims && view === 'front' && <Dim x1={-s.seatW / 2} x2={s.seatW / 2} y1={-40} y2={-40} text={`${s.seatW}`} {...d('seatW')} />}
      {children}
    </svg>
  );
}
