import type { ReactNode } from 'react';
import { outline } from './Drawing';
import type { Joint, Part, Shape, View } from './kit';

/* 구조 · 짜임 화면의 공통 조각 — 짜임 카드 · 부재로 나눈 그림 · 부재 목록 */

export interface FrameDrawing { parts: Part[]; shapes: Shape[]; top: number; left: number; right: number }

export const factOf = (j: Joint, into: string, width = '장부 폭') => (j.kind === 'dowel' ? [['목심', `지름 ${j.t} × ${j.peg}`], ['개수', `한 곳에 ${j.count}개`], [`${into} 속으로`, `${j.deep}mm`]] : [['장부 두께', `${j.t}mm`], [width, `${j.w}mm`], [`${into} 속으로`, `${j.deep}mm`]]);

export function JointCard<K extends string>({ title, options, value, track, onPick, fact, children }: { title: string; options: { key: K; name: string; what: string }[]; value: K; track: string; onPick: (k: K) => void; fact?: string[][]; children: ReactNode }) {
  return (
    <div className="mc-jcard">
      <h3>{title}</h3>
      <div className="mc-seg" role="group" aria-label={title}>
        {options.map((o) => <button key={o.key} type="button" aria-pressed={o.key === value} data-track={`${track}-${o.key}`} onClick={() => onPick(o.key)}>{o.name}</button>)}
      </div>
      <div className="pic">{children}</div>
      <p>{options.find((o) => o.key === value)!.what}</p>
      {fact && <dl>{fact.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
    </div>
  );
}

/* 옆모습과 앞모습을 같은 축척으로 */
export function Frame({ frame: f, half, noun, stack, lit, onPick }: { frame: FrameDrawing; /** 앞모습 폭의 절반 */ half: number; noun: string; /** 옆모습과 앞모습을 위아래로 */ stack?: boolean; lit: string[]; onPick: (id: string) => void }) {
  const pad = 50, sideW = f.right - f.left, top = f.top + 40;
  /* 나란히 두거나, 긴 가구는 옆모습을 위로 올림. k = 큰 가구에서도 번호와 글자가 같은 크기로 보이게 */
  const k = Math.max(1, (stack ? Math.max(sideW, half * 2) + 140 : sideW + half * 2 + 270) / 1300), gap = 130 * k;
  const w = (stack ? Math.max(sideW, half * 2) : sideW + gap + half * 2) + 40 + pad * 2;
  const x = stack ? -w / 2 : f.left - pad, shift = stack ? 0 : f.right + gap + half + 20;
  const at: Record<View, [number, number]> = { side: stack ? [-(f.left + f.right) / 2, -(top + 80 * k)] : [0, 0], front: [shift, 0] };
  const move = (v: View) => `translate(${at[v].join(' ')})`, height = top + 80 * k;
  const tone = (id: string) => (lit.length ? (lit.includes(id) ? ' lit' : ' dim') : '');
  return (
    <svg className="mc-frame" viewBox={`${x} ${-top + (stack ? at.side[1] : 0)} ${w} ${height * (stack ? 2 : 1)}`} role="img" aria-label={`부재로 나눈 ${noun}의 옆모습과 앞모습`}>
      <path className="mc-floor" d={`M${x} 0h${w}` + (stack ? `M${x} ${at.side[1]}h${w}` : '')} />
      {f.shapes.map((s, i) => (
        <path key={i} transform={move(s.view)} className={'part' + (s.hidden ? ' hidden' : '') + tone(s.id)} data-track="part" onClick={() => onPick(s.id)}
          d={outline(s.pts)} />
      ))}
      {f.parts.map((p) => (
        <g key={p.id} transform={move(p.tag.view)} className={'tag-no' + tone(p.id)}>
          <g transform={`translate(${p.tag.at.x} ${-p.tag.at.y}) scale(${k})`}><circle r={19} /><text y={9}>{p.no}</text></g>
        </g>
      ))}
      <text className="cap" transform={`translate(${at.side[0] + (f.left + f.right) / 2} ${at.side[1] + 52 * k}) scale(${k})`}>옆모습</text>
      <text className="cap" transform={`translate(${shift} ${52 * k}) scale(${k})`}>앞모습</text>
    </svg>
  );
}

/* 부재 목록 — 누르면 그림에서 밝힘 */
export function PartsCard({ parts, picked, onPick }: { parts: Part[]; picked: string | null; onPick: (id: string) => void }) {
  return (
    <section className="card">
      <h2>부재<small>{parts.length}종 · {parts.reduce((n, p) => n + p.qty, 0)}개</small></h2>
      <ul className="mc-parts">
        {parts.map((p) => (
          <li key={p.id}>
            <button type="button" aria-pressed={picked === p.id} data-track="part" onClick={() => onPick(p.id)}>
              <i>{p.no}</i><span className="n">{p.name}{p.note && <small>{p.note}</small>}</span><b>{p.size.join(' × ')}</b><em>{p.qty}개</em>
            </button>
          </li>
        ))}
      </ul>
      <p className="mc-note">크기는 길이 × 폭 × 두께, 장부까지 더한 정재단 치수입니다. 톱질과 대패 여유는 들어 있지 않습니다. 추천 굵기와 짜임 크기는 목공에서 흔히 쓰는 어림 규칙이고 강도를 계산한 값이 아닙니다. 만들기 전에 자투리로 짜임 하나를 먼저 맞춰 보세요.</p>
    </section>
  );
}
