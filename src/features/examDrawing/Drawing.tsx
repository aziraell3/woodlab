import { useId, type ReactNode } from 'react';
import type { Placed } from './layout';
import type { Dim, PartId } from './model';

const num = (v: number) => String(Math.round(v * 100) / 100);

/* 글자가 들어갈 자리가 없는 치수는 숨기고 개수를 셉니다 */
function dimHidden(d: Dim, k: number, font: number): boolean[] {
  return d.p.slice(1).map((b, i) => {
    const px = (b - d.p[i]) * k;
    return px < (d.dir === 'v' ? font + 1 : num(b - d.p[i]).length * font * 0.6 + 3);
  });
}

export function countHidden(placed: Placed[], u: number): number {
  return placed.reduce((n, p) => n + p.view.dims.reduce((m, d) => m + dimHidden(d, p.k, 12 * Math.max(u, 0.85)).filter(Boolean).length, 0), 0);
}

function DimLine({ d, p, u, font, room }: { d: Dim; p: Placed; u: number; font: number; room: number }) {
  const v = d.dir === 'v';
  const at = (v ? p.x : p.y) + d.at * p.k;
  const line = at + d.off * u;
  const pos = d.p.map((n) => (v ? p.y : p.x) + n * p.k);
  const seg = (a1: number, b1: number, a2: number, b2: number) => (v ? `M${a1} ${b1}L${a2} ${b2}` : `M${b1} ${a1}L${b2} ${a2}`);
  const dir = Math.sign(d.off);
  const hide = dimHidden(d, p.k, font);
  const texts: ReactNode[] = [];
  d.p.slice(1).forEach((b, i) => {
    if (hide[i]) return;
    /* 구간이 화면에 일부만 보이면 글자를 보이는 쪽으로 당깁니다 */
    const a = Math.max(pos[i], 0), z = Math.min(pos[i + 1], room);
    const mid = z - a > 34 ? (a + z) / 2 : (pos[i] + pos[i + 1]) / 2;
    const cls = d.calc?.includes(i) ? 'num calc' : 'num';
    texts.push(v
      ? <text key={i} className={cls} x={line + (dir < 0 ? -5 : 5)} y={mid} dy=".35em" textAnchor={dir < 0 ? 'end' : 'start'}>{num(b - d.p[i])}</text>
      : <text key={i} className={cls} x={mid} y={line - 4} textAnchor="middle">{num(b - d.p[i])}</text>);
  });
  return (
    <g className="ed-dim">
      {dir !== 0 && <path className="ext" d={pos.map((q) => seg(at + dir * 4, q, line + dir * 4, q)).join('')} />}
      <path d={seg(line, pos[0], line, pos[pos.length - 1]) + pos.map((q) => (v ? `M${line - 3} ${q + 3}l6 -6` : `M${q - 3} ${line + 3}l6 -6`)).join('')} />
      {texts}
      {d.tag && p.k >= (d.tagFrom ?? 0) && (v
        ? <text className="tag" x={line} y={pos[0] - 7} textAnchor="middle">{d.tag}</text>
        : <text className="tag" x={pos[0] - 8} y={line} dy=".35em" textAnchor="end">{d.tag}</text>)}
    </g>
  );
}

/** 배치된 도면을 그리기만 합니다. 이동 · 확대는 부모가 x, y, k 를 바꿔서 합니다 */
export function Drawing({ placed, part, u, w, h }: { placed: Placed[]; part: PartId | null; u: number; w: number; h: number }) {
  const id = useId();
  const font = 12 * Math.max(u, 0.85);
  return (
    <g className="ed-draw" style={{ fontSize: font }}>
      {placed.map((p) => {
        const { view, x, y, k } = p;
        const pid = `${id}-${view.key}`;
        const hot = part ? view.parts[part] : undefined;
        return (
          <g key={view.key}>
            <pattern id={pid} patternUnits="userSpaceOnUse" width={6 / k} height={6 / k} patternTransform="rotate(45)">
              <path d={`M0 0V${6 / k}`} className="ed-hatchline" strokeWidth={1.4 / k} />
            </pattern>
            <g transform={`translate(${x} ${y}) scale(${k})`}>
              {view.shapes.map((s, i) => <path key={i} className={`ink ${s.c}`} d={s.d} fill={s.c === 'hatch' ? `url(#${pid})` : undefined} />)}
              {hot && <path className="ink hot" d={hot} />}
            </g>
            {view.dims.map((d, i) => <DimLine key={i} d={d} p={p} u={u} font={font} room={d.dir === 'v' ? h : w} />)}
            {k > 0.6 && view.notes.map((n, i) => {
              const nx = x + n.x * k, ny = y + n.y * k, tx = nx + n.dx * u, ty = ny + n.dy * u;
              const flat = !n.dx && !n.dy;
              return (
                <g key={i} className="ed-note">
                  {!flat && <path d={`M${nx} ${ny}L${tx} ${ty}`} />}
                  <text x={tx + (flat ? 0 : n.dx < 0 ? -4 : 4)} y={ty} dy=".35em" textAnchor={flat ? 'middle' : n.dx < 0 ? 'end' : 'start'}>{n.text}</text>
                </g>
              );
            })}
            <text className="ed-title" x={x + ((view.box[0] + view.box[2]) / 2) * k} y={y + view.box[3] * k + (view.pad.b - 10) * u} textAnchor="middle">{view.title}</text>
          </g>
        );
      })}
    </g>
  );
}
