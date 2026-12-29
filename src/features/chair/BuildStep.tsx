import { useState } from 'react';
import { factOf, Frame, JointCard, PartsCard } from '../sim/BuildView';
import { FramePlan, JointApart, TopSection } from '../sim/JointView';
import { fitOf, FRAME_JOINTS, frameJoint, REVEAL } from '../sim/kit';
import { SizeRow, withSize } from '../sim/SizeRow';
import { bodyOf, sizesOf, specs, type Chair } from './model';
import { buildSpecs, cautions, RAIL_JOINTS, RAIL_W, railJoint, SEAT_JOINTS, structure, thickOf, type Build, type BuildKey } from './structure';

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
          <Frame frame={frame} half={sizes.seatW / 2} noun="의자" lit={lit} onPick={pick} />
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
            <TopSection t={{ ...t, top: t.seatT }} kind={b.seat} name="앉는 판" />
          </JointCard>
          {sizes.backH > 0 && (
            <JointCard title="등받이와 기둥" options={RAIL_JOINTS} value={b.rail} track="rail" onPick={(rail) => set({ rail })} fact={factOf(rj, '기둥', '윗가로대 장부 폭')}>
              <JointApart leg={t.leg} w={RAIL_W} t={t.backT} joint={rj} inset={t.leg / 2} label="기둥에서 등받이 가로대를 빼낸 모습" />
            </JointCard>
          )}
        </div>
      </section>

      <PartsCard parts={frame.parts} picked={part} onPick={pick} />
    </>
  );
}
