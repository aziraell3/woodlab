import { useState, type ReactNode } from 'react';
import { FramePlan, JointApart, SeatSection } from './JointView';
import { bodyOf, fitOf, sizesOf, specs, type Chair } from './model';
import { SizeRow, withSize } from './SizeRow';
import { buildSpecs, cautions, FRAME_JOINTS, frameJoint, RAIL_JOINTS, RAIL_W, railJoint, REVEAL, SEAT_JOINTS, structure, thickOf, type Build, type BuildKey, type Joint, type Structure } from './structure';

/* 굵기 막대를 만지면 그림에서 함께 밝힐 부재 */
const LIT: Record<BuildKey, string[]> = { leg: ['front', 'rear'], rake: ['rear'], apronW: ['apron', 'side'], apronT: ['apron', 'side'], seatT: ['seat'], backT: ['top', 'low'] };

/* 구조 · 짜임 — 사이즈의 치수를 부재로 나누고, 맞춤을 고르면 재단 치수가 나옵니다 */
export function BuildStep({ chair, onChange }: { chair: Chair; onChange: (b: Build) => void }) {
  const [active, setActive] = useState<BuildKey | null>(null);
  const [part, setPart] = useState<string | null>(null);
  const b = chair.build, body = bodyOf(chair.idea), sizes = sizesOf(specs(chair.idea), chair.sizes);
  const list = buildSpecs(body, sizes, b), t = thickOf(list, b), frame = structure(body, sizes, t, b);
  const off = list.filter((s) => fitOf(s, t[s.key]) !== 'ok').length, warn = cautions(t, b), count = off + warn.length;
  const set = (v: Partial<Build>) => onChange({ ...b, ...v });
  const lit = active ? LIT[active] : part ? [part] : [];
  const fj = frameJoint(t, b.frame), rj = railJoint(t, b.rail);
  const pick = (id: string) => setPart(part === id ? null : id);

  return (
    <>
      <div className="mc-size">
        <section className="card mc-stage">
          <div className="mc-verdict" aria-live="polite"><b className={count ? 'bad' : ''}>{count ? `짚어 볼 것 ${count}개` : '기본 규칙에 모두 맞습니다'}</b></div>
          {warn.length > 0 && <ul className="mc-warn">{warn.map((w) => <li key={w}>{w}</li>)}</ul>}
          <Frame frame={frame} half={sizes.seatW / 2} lit={lit} onPick={pick} />
          <p className="mc-note">번호는 아래 「부재」 목록과 같습니다. 점선은 다른 부재에 가려진 것입니다.</p>
        </section>
        <section className="card mc-rows">
          <div className="ch"><h2>굵기</h2><button type="button" className="mc-link" disabled={!Object.keys(b.own).length} data-track="build-reset-all" onClick={() => set({ own: {} })}>모두 추천값으로</button></div>
          <label className="mc-check"><input type="checkbox" data-track="stretcher" checked={b.stretcher} onChange={(e) => set({ stretcher: e.target.checked })} />다리 사이에 버팀대 넣기</label>
          {sizes.backH > 0 && (
            <div className="mc-pick"><span>등받이 모양</span>
              <div className="mc-seg" role="group" aria-label="등받이 모양">
                {([['slats', '세로 살'], ['rails', '가로대']] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={b.back === k} data-track={'back-' + k} onClick={() => set({ back: k })}>{n}</button>)}
              </div>
            </div>
          )}
          {list.map((s) => <SizeRow key={s.key} spec={s} value={t[s.key]} ok="알맞은 굵기입니다" track="build" onActive={setActive} onChange={(v) => set({ own: withSize(b.own, s, v) })} />)}
        </section>
      </div>

      <section className="card">
        <h2>짜임</h2>
        <div className="mc-joints">
          <JointCard title="다리와 에이프런" options={FRAME_JOINTS} value={b.frame} track="frame" onPick={(frame) => set({ frame })} fact={factOf(fj, '다리')}>
            <JointApart leg={t.leg} w={t.apronW} t={t.apronT} joint={fj} inset={REVEAL + t.apronT / 2} label="다리에서 에이프런을 빼낸 모습" />
            <FramePlan t={t} joint={fj} />
          </JointCard>
          <JointCard title="앉는 판 고정" options={SEAT_JOINTS} value={b.seat} track="seat" onPick={(seat) => set({ seat })}>
            <SeatSection t={t} kind={b.seat} />
          </JointCard>
          {sizes.backH > 0 && (
            <JointCard title="등받이와 기둥" options={RAIL_JOINTS} value={b.rail} track="rail" onPick={(rail) => set({ rail })} fact={factOf(rj, '기둥', '윗가로대 장부 폭')}>
              <JointApart leg={t.leg} w={RAIL_W} t={t.backT} joint={rj} inset={t.leg / 2} label="기둥에서 등받이 가로대를 빼낸 모습" />
            </JointCard>
          )}
        </div>
      </section>

      <section className="card">
        <h2>부재<small>{frame.parts.length}종 · {frame.parts.reduce((n, p) => n + p.qty, 0)}개</small></h2>
        <ul className="mc-parts">
          {frame.parts.map((p) => (
            <li key={p.id}>
              <button type="button" aria-pressed={part === p.id} data-track="part" onClick={() => pick(p.id)}>
                <i>{p.no}</i><span className="n">{p.name}{p.note && <small>{p.note}</small>}</span><b>{p.size.join(' × ')}</b><em>{p.qty}개</em>
              </button>
            </li>
          ))}
        </ul>
        <p className="mc-note">크기는 길이 × 폭 × 두께, 장부까지 더한 정재단 치수입니다. 톱질과 대패 여유는 들어 있지 않습니다. 추천 굵기와 짜임 크기는 목공에서 흔히 쓰는 어림 규칙이고 강도를 계산한 값이 아닙니다. 만들기 전에 자투리로 짜임 하나를 먼저 맞춰 보세요.</p>
      </section>
    </>
  );
}

const factOf = (j: Joint, into: string, width = '장부 폭') => (j.kind === 'dowel' ? [['목심', `지름 ${j.t} × ${j.peg}`], ['개수', `한 곳에 ${j.count}개`], [`${into} 속으로`, `${j.deep}mm`]] : [['장부 두께', `${j.t}mm`], [width, `${j.w}mm`], [`${into} 속으로`, `${j.deep}mm`]]);

function JointCard<K extends string>({ title, options, value, track, onPick, fact, children }: { title: string; options: { key: K; name: string; what: string }[]; value: K; track: string; onPick: (k: K) => void; fact?: string[][]; children: ReactNode }) {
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

/* 옆모습과 앞모습을 한 바닥선 위에 같은 축척으로 */
function Frame({ frame: f, half, lit, onPick }: { frame: Structure; half: number; lit: string[]; onPick: (id: string) => void }) {
  const pad = 50, gap = 130, sideW = f.right - f.left, shift = f.right + gap + half + 20;
  const x = f.left - pad, w = sideW + gap + half * 2 + 40 + pad * 2, top = f.top + 40;
  const move = (v: string) => (v === 'front' ? `translate(${shift} 0)` : undefined);
  const tone = (id: string) => (lit.length ? (lit.includes(id) ? ' lit' : ' dim') : '');
  return (
    <svg className="mc-frame" viewBox={`${x} ${-top} ${w} ${top + 80}`} role="img" aria-label="부재로 나눈 의자의 옆모습과 앞모습">
      <path className="mc-floor" d={`M${x} 0h${w}`} />
      {f.shapes.map((s, i) => (
        <path key={i} transform={move(s.view)} className={'part' + (s.hidden ? ' hidden' : '') + tone(s.id)} data-track="part" onClick={() => onPick(s.id)}
          d={'M' + s.pts.map((p) => `${p.x.toFixed(1)} ${(-p.y).toFixed(1)}`).join('L') + 'Z'} />
      ))}
      {f.parts.map((p) => (
        <g key={p.id} transform={move(p.tag.view)} className={'tag-no' + tone(p.id)}>
          <circle cx={p.tag.at.x} cy={-p.tag.at.y} r={19} /><text x={p.tag.at.x} y={-p.tag.at.y + 9}>{p.no}</text>
        </g>
      ))}
      <text className="cap" x={(f.left + f.right) / 2} y={52}>옆모습</text>
      <text className="cap" x={shift} y={52}>앞모습</text>
    </svg>
  );
}
