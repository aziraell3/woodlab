import { useMemo, useState } from 'react';
import { AssembleView } from '../features/sim/AssembleView';
import { Strokes } from '../features/sim/Drawing';
import { AboutCard, PersonCard, UseCard } from '../features/sim/IdeaCards';
import { fitOf } from '../features/sim/kit';
import { Maker } from '../features/sim/Maker';
import { SizeRow, withSize } from '../features/sim/SizeRow';
import { SketchPad } from '../features/sim/SketchPad';
import { assembly } from '../features/table/assembly';
import { BuildStep } from '../features/table/BuildStep';
import { Figure } from '../features/table/Figure';
import { fieldsOf, guessOf, PEOPLE, sizesOf, specs, TABLE_KIND, userOf, USES, type Idea, type SizeKey, type Table } from '../features/table/model';
import { buildSpecs, legRoom, thickOf } from '../features/table/structure';

/* 나만의 가구 › 테이블 — 아이디어 → 스케치 → 사이즈 → 구조 · 짜임 → 조립. 화면 틀과 저장은 features/sim */
const MEMO = {
  sketch: '그림으로 못 옮긴 생각 (예: 상판 모서리는 둥글게)',
  size: '치수를 정한 까닭이나 다시 볼 것 (예: 문 폭 800을 지나가는지)',
  build: '짜임을 고른 까닭이나 만들 때 조심할 것 (예: 상판 나뭇결 방향 맞추기)',
  assemble: '조립할 때 챙길 것 (예: 긴 클램프 4개, 함께 들 사람)',
};

export default function MyTablePage() {
  return (
    <Maker kind={TABLE_KIND} sub="쓰는 사람의 몸과 자리 수에서 시작해 테이블 하나를 설계합니다. 치수 단위는 mm입니다." memo={MEMO}>
      {(step, table, change) => (
        <>
          {step === 'idea' && <IdeaStep idea={table.idea} onChange={(v) => change((t) => ({ ...t, idea: { ...t.idea, ...v } }))} />}
          {step === 'sketch' && (
            <SketchPad sketch={table.sketch} noun="테이블" guideTrack="guide-table" height={table.idea.height} onChange={(view, list) => change((t) => ({ ...t, sketch: { ...t.sketch, [view]: list } }))}
              figure={({ view, person, guide }, paper) => <Figure view={view} idea={table.idea} sizes={sizesOf(specs(table.idea), {})} build={table.build} person={person} table={guide} ghost {...paper} />} />
          )}
          {step === 'size' && <SizeStep table={table} onChange={(sizes) => change((t) => ({ ...t, sizes }))} />}
          {step === 'build' && <BuildStep table={table} onChange={(build) => change((t) => ({ ...t, build }))} />}
          {step === 'assemble' && <AssembleStep table={table} />}
        </>
      )}
    </Maker>
  );
}

function IdeaStep({ idea, onChange }: { idea: Idea; onChange: (v: Partial<Idea>) => void }) {
  return (
    <div className="mc-two">
      <div>
        <UseCard title="어디에 쓰는 테이블인가요" uses={USES} value={idea.use} onPick={(use) => onChange({ use })}>
          {idea.use === 'dining' && (
            <div className="mc-pick people"><span>앉는 사람</span>
              <div className="mc-seg" role="group" aria-label="앉는 사람 수">
                {PEOPLE.map((n) => <button key={n} type="button" aria-pressed={n === idea.people} data-track="people" onClick={() => onChange({ people: n })}>{n}명</button>)}
              </div>
            </div>
          )}
        </UseCard>
        <PersonCard title="누가 쓰나요" height={idea.height} fields={fieldsOf(idea.use)} measured={idea.measured} guess={guessOf(idea)} onChange={onChange} />
      </div>
      <AboutCard title="어떤 테이블인가요" idea={idea} nameHint="예: 창가의 4인 식탁" memoHint="어디에 두고 싶은지, 어떤 나무로 만들고 싶은지, 무엇을 올려놓을지" onChange={onChange} />
    </div>
  );
}

function SizeStep({ table, onChange }: { table: Table; onChange: (sizes: Table['sizes']) => void }) {
  const [active, setActive] = useState<SizeKey | null>(null);
  const [overlay, setOverlay] = useState(true);
  const { idea, build } = table, list = specs(idea), sizes = sizesOf(list, table.sizes), user = userOf(idea);
  const bad = list.filter((s) => fitOf(s, sizes[s.key]) !== 'ok').map((s) => s.key);
  const room = legRoom(sizes, thickOf(buildSpecs(idea.use, user, sizes, build), build)), stuck = user.thighTop > 0 && room < user.thighTop;
  const count = bad.length + (stuck ? 1 : 0), hasSketch = table.sketch.side.length + table.sketch.front.length > 0;

  return (
    <div className="mc-size">
      <section className="card mc-stage">
        <div className="mc-verdict" aria-live="polite">
          <b className={count ? 'bad' : ''}>{count ? `맞지 않는 치수 ${count}개` : '모든 치수가 알맞습니다'}</b>
          {hasSketch && <label><input type="checkbox" data-track="overlay" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />내 스케치 겹쳐 보기</label>}
        </div>
        {stuck && <ul className="mc-warn"><li>무릎 자리가 {room}mm라 허벅지({user.thighTop}mm)가 걸립니다. 높이를 올리거나 「구조 · 짜임」에서 에이프런을 좁히세요.</li></ul>}
        <div className="mc-views stack">
          {(['side', 'front'] as const).map((v) => (
            <figure key={v}>
              <Figure view={v} idea={idea} sizes={sizes} build={build} dims active={active} bad={bad} label={v === 'side' ? '사람과 테이블 옆모습' : '사람과 테이블 앞모습'}>
                {overlay && <Strokes list={table.sketch[v]} className="over" />}
              </Figure>
              <figcaption>{v === 'side' ? '옆모습' : '앞모습'}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="card mc-rows">
        <div className="ch"><h2>치수</h2><button type="button" className="mc-link" disabled={!list.some((s) => sizes[s.key] !== s.rec)} data-track="size-reset-all" onClick={() => onChange({})}>모두 추천값으로</button></div>
        {list.map((s) => <SizeRow key={s.key} spec={s} value={sizes[s.key]} ok="알맞습니다" track="size" onActive={setActive} onChange={(v) => onChange(withSize(table.sizes, s, v))} />)}
        <p className="mc-note">초록 띠가 알맞은 범위입니다. 높이는 키 {idea.height / 10}cm로 계산한 어림값입니다.{user.chair && idea.use !== 'sofa' && ` 앉는 높이 ${user.chair.sizes.seatH}인 의자를 기준으로 했으니, 쓰는 의자가 다르면 그 차이만큼 높이를 옮기세요.`}</p>
      </section>
    </div>
  );
}

function AssembleStep({ table }: { table: Table }) {
  const plan = useMemo(() => {
    const { idea, build } = table, sizes = sizesOf(specs(idea), table.sizes);
    return assembly(idea.use, sizes, thickOf(buildSpecs(idea.use, userOf(idea), sizes, build), build), build);
  }, [table.idea, table.sizes, table.build]);
  return <AssembleView plan={plan} noun="테이블" other="under" />;
}
