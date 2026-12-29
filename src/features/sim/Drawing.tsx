import type { PointerEventHandler, ReactNode, Ref } from 'react';
import type { Pt, Shape, Stroke, View } from './kit';

/* 가구 그림의 공통 조각 — 눈금 종이 · 획 · 부재 · 치수선. 1칸 = 1mm, 화면 y = −높이 */

export function strokePath(p: number[]): string {
  if (p.length === 2) return `M${p[0]} ${p[1]}h.1`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}

export function Strokes({ list, className }: { list: Stroke[]; className?: string }) {
  return <g className={'mc-strokes ' + (className ?? '')}>{list.map((s, i) => <path key={i} d={strokePath(s.p)} strokeWidth={s.w} />)}</g>;
}

export const outline = (pts: Pt[]) => 'M' + pts.map((p) => `${p.x.toFixed(1)} ${(-p.y).toFixed(1)}`).join('L') + 'Z';

/* 보이는 부재만 */
export function Shapes({ list, view }: { list: Shape[]; view: View }) {
  return <g className="mc-chair">{list.filter((q) => q.view === view && !q.hidden).map((q, i) => <path key={i} d={outline(q.pts)} />)}</g>;
}

/* 치수선 — 가로 또는 세로 */
export function Dim({ x1, y1, x2, y2, text, on, bad, above }: { x1: number; y1: number; x2: number; y2: number; text: string; on?: boolean; bad?: boolean; /** 가로 치수의 글자를 선 위에 */ above?: boolean }) {
  const v = x1 === x2, mx = (x1 + x2) / 2, my = -(y1 + y2) / 2;
  return (
    <g className={'mc-dim' + (on ? ' on' : '') + (bad ? ' bad' : '')}>
      <path d={`M${x1} ${-y1}L${x2} ${-y2}` + (v ? `M${x1 - 14} ${-y1}h28M${x2 - 14} ${-y2}h28` : `M${x1} ${-y1 - 14}v28M${x2} ${-y2 - 14}v28`)} />
      <text x={mx} y={v ? my : above ? my - 24 : my + 48} transform={v ? `rotate(-90 ${mx} ${my})` : undefined} dy={v ? -14 : 0}>{text}</text>
    </g>
  );
}

/** 그림을 담는 svg 에 그대로 넘기는 것 — 스케치 판이 씀 */
export interface PaperProps {
  label: string;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: PointerEventHandler<SVGSVGElement>;
  children?: ReactNode;
}

/* 눈금 종이 — 100mm 칸, 500mm 마다 진하게, 바닥선. over 는 바닥선 위에 그림 */
export function Paper({ left, width, top, over, label, svgRef, className, children, ...pointer }: PaperProps & { left: number; width: number; top: number; over?: ReactNode }) {
  /* 스케치 종이는 그림보다 넓으므로 눈금과 바닥을 양옆으로 더 그림 */
  const spare = svgRef ? 2000 : 0, gl = left - spare, gw = width + spare * 2;
  const lines = (step: number) => {
    const out: string[] = [];
    for (let y = 0; y <= top; y += step) out.push(`M${gl} ${-y}h${gw}`);
    for (let x = Math.ceil(gl / step) * step; x <= gl + gw; x += step) out.push(`M${x} 0V${-top}`);
    return out.join('');
  };
  return (
    <svg ref={svgRef} className={'mc-fig ' + (className ?? '')} viewBox={`${left} ${-top} ${width} ${top + 130}`} role="img" aria-label={label} {...pointer}>
      <path className="mc-grid" d={lines(100)} />
      <path className="mc-grid major" d={lines(500)} />
      {children}
      <path className="mc-floor" d={`M${gl} 0h${gw}`} />
      {over}
    </svg>
  );
}
