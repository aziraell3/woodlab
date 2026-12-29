import { useState } from 'react';
import { factOf, Frame, JointCard, PartsCard } from '../sim/BuildView';
import { FramePlan, JointApart, TopSection } from '../sim/JointView';
import { fitOf, FRAME_JOINTS, frameJoint, REVEAL } from '../sim/kit';
import { SizeRow, withSize } from '../sim/SizeRow';
import { sizesOf, specs, userOf, type Table } from './model';
import { buildSpecs, canStretch, cautions, hasStretcher, structure, swell, thickOf, TOP_JOINTS, type Build, type BuildKey } from './structure';

/* 굵기 막대를 만지면 그림에서 함께 밝힐 부재 */
const LIT: Record<BuildKey, string[]> = { topT: ['top'], leg: ['leg'], apronW: ['long', 'short'], apronT: ['long', 'short'] };

/* 구조 · 짜임 — 사이즈의 치수를 부재로 나누고, 맞춤을 고르면 재단 치수가 나옵니다 */
export function BuildStep({ table, onChange }: { table: Table; onChange: (b: Build) => void }) {
  const [active, setActive] = useState<BuildKey | null>(null);
  const [part, setPart] = useState<string | null>(null);
  const { build: b, idea } = table, use = idea.use, u = userOf(idea), sizes = sizesOf(specs(idea), table.sizes);
  const list = buildSpecs(use, u, sizes, b), t = thickOf(list, b), frame = structure(use, sizes, t, b);
  const off = list.filter((s) => fitOf(s, t[s.key]) !== 'ok').length, warn = cautions(use, u, sizes, t, b), count = off + warn.length;
  const set = (v: Partial<Build>) => onChange({ ...b, ...v });
  const lit = active ? LIT[active] : part ? [part] : [];
  const fj = frameJoint(t, b.frame), roomy = canStretch(sizes, t);
  const pick = (id: string) => setPart(part === id ? null : id);

  return (
    <>
      <div className="mc-size">
        <section className="card mc-stage">
          <div className="mc-verdict" aria-live="polite"><b className={count ? 'bad' : ''}>{count ? `짚어 볼 것 ${count}개` : '기본 규칙에 모두 맞습니다'}</b></div>
          {warn.length > 0 && <ul className="mc-warn">{warn.map((w) => <li key={w}>{w}</li>)}</ul>}
          <Frame frame={frame} half={sizes.width / 2} noun="테이블" stack lit={lit} onPick={pick} />
          <p className="mc-note">번호는 아래 「부재」 목록과 같습니다. 점선은 다른 부재에 가려진 것입니다.</p>
        </section>
        <section className="card mc-rows">
          <div className="ch"><h2>굵기</h2><button type="button" className="mc-link" disabled={!Object.keys(b.own).length} data-track="build-reset-all" onClick={() => set({ own: {} })}>모두 추천값으로</button></div>
          <label className="mc-check"><input type="checkbox" data-track="stretcher" disabled={!roomy} checked={roomy && hasStretcher(b, use)} onChange={(e) => set({ stretcher: e.target.checked })} />다리 사이에 버팀대 넣기{!roomy && ' (낮아서 자리가 없음)'}</label>
          <div className="mc-pick"><span>다리 모양</span>
            <div className="mc-seg" role="group" aria-label="다리 모양">
              {([['straight', '곧게'], ['taper', '아래로 가늘게']] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={b.shape === k} data-track={'leg-' + k} onClick={() => set({ shape: k })}>{n}</button>)}
            </div>
          </div>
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
          <JointCard title="상판 고정" options={TOP_JOINTS} value={b.top} track="top" onPick={(top) => set({ top })} fact={[['상판이 늘고 주는 길이', `폭 쪽으로 약 ${swell(sizes)}mm`]]}>
            <TopSection t={{ ...t, top: t.topT }} kind={b.top} name="상판" />
          </JointCard>
        </div>
        <p className="mc-note">원목 상판은 습도에 따라 결을 가로질러 늘고 줍니다. 폭의 1%로 어림한 값이고, 나무 종류와 켠 방향에 따라 다릅니다. 본드로 붙이지 마세요.</p>
      </section>

      <PartsCard parts={frame.parts} picked={part} onPick={pick} />
    </>
  );
}
