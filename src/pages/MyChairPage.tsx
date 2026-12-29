import { useMemo, useState } from 'react';
import { assembly } from '../features/chair/assembly';
import { BuildStep } from '../features/chair/BuildStep';
import { Figure } from '../features/chair/Figure';
import { BODY_FIELDS, bodyOf, CHAIR_KIND, sizesOf, specs, USES, type Chair, type Idea, type SizeKey } from '../features/chair/model';
import { buildSpecs, thickOf } from '../features/chair/structure';
import { AssembleView } from '../features/sim/AssembleView';
import { Strokes } from '../features/sim/Drawing';
import { AboutCard, PersonCard, UseCard } from '../features/sim/IdeaCards';
import { fitOf } from '../features/sim/kit';
import { Maker } from '../features/sim/Maker';
import { SizeRow, withSize } from '../features/sim/SizeRow';
import { SketchPad } from '../features/sim/SketchPad';

/* 나만의 가구 › 의자 — 아이디어 → 스케치 → 사이즈 → 구조 · 짜임 → 조립. 다섯 단계가 한 의자(Chair)를 함께 고칩니다. 화면 틀과 저장은 features/sim */
const MEMO = {
  sketch: '그림으로 못 옮긴 생각 (예: 뒷다리는 살짝 휘게)',
  size: '치수를 정한 까닭이나 다시 볼 것 (예: 식탁 높이 720 확인하기)',
  build: '짜임을 고른 까닭이나 만들 때 조심할 것 (예: 뒷다리 결이 끊기지 않게)',
  assemble: '조립할 때 챙길 것 (예: 클램프 4개, 본드 굳는 시간)',
};

export default function MyChairPage() {
  return (
    <Maker kind={CHAIR_KIND} sub="앉을 사람의 몸에서 시작해 의자 하나를 설계합니다. 치수 단위는 mm입니다." memo={MEMO}>
      {(step, chair, change) => (
        <>
          {step === 'idea' && <IdeaStep idea={chair.idea} onChange={(v) => change((c) => ({ ...c, idea: { ...c.idea, ...v } }))} />}
          {step === 'sketch' && (
            <SketchPad sketch={chair.sketch} noun="의자" guideTrack="guide-chair" height={chair.idea.height} onChange={(view, list) => change((c) => ({ ...c, sketch: { ...c.sketch, [view]: list } }))}
              figure={({ view, person, guide }, paper) => <Figure view={view} body={bodyOf(chair.idea)} sizes={sizesOf(specs(chair.idea), {})} build={chair.build} person={person} chair={guide} ghost {...paper} />} />
          )}
          {step === 'size' && <SizeStep chair={chair} onChange={(sizes) => change((c) => ({ ...c, sizes }))} />}
          {step === 'build' && <BuildStep chair={chair} onChange={(build) => change((c) => ({ ...c, build }))} />}
          {step === 'assemble' && <AssembleStep chair={chair} />}
        </>
      )}
    </Maker>
  );
}

function IdeaStep({ idea, onChange }: { idea: Idea; onChange: (v: Partial<Idea>) => void }) {
  return (
    <div className="mc-two">
      <div>
        <UseCard title="어디에 쓰는 의자인가요" uses={USES} value={idea.use} onPick={(use) => onChange({ use })}>
          {idea.use !== 'stool' && <label className="mc-check"><input type="checkbox" data-track="arms" checked={idea.arms} onChange={(e) => onChange({ arms: e.target.checked })} />팔걸이 넣기</label>}
        </UseCard>
        <PersonCard title="누가 앉나요" height={idea.height} fields={BODY_FIELDS} measured={idea.measured} guess={bodyOf(idea, true)} onChange={onChange} />
      </div>
      <AboutCard title="어떤 의자인가요" idea={idea} nameHint="예: 창가에서 책 읽는 의자" memoHint="어디에 두고 싶은지, 어떤 나무로 만들고 싶은지, 닮고 싶은 의자가 있는지" onChange={onChange} />
    </div>
  );
}

function AssembleStep({ chair }: { chair: Chair }) {
  const plan = useMemo(() => {
    const body = bodyOf(chair.idea), sizes = sizesOf(specs(chair.idea), chair.sizes);
    return assembly(body, sizes, thickOf(buildSpecs(body, sizes, chair.build), chair.build), chair.build);
  }, [chair.idea, chair.sizes, chair.build]);
  return <AssembleView plan={plan} noun="의자" other="back" />;
}

function SizeStep({ chair, onChange }: { chair: Chair; onChange: (sizes: Chair['sizes']) => void }) {
  const [active, setActive] = useState<SizeKey | null>(null);
  const [overlay, setOverlay] = useState(true);
  const list = specs(chair.idea), sizes = sizesOf(list, chair.sizes), body = bodyOf(chair.idea);
  const bad = list.filter((s) => fitOf(s, sizes[s.key]) !== 'ok').map((s) => s.key);
  const hasSketch = chair.sketch.side.length + chair.sketch.front.length > 0;

  return (
    <div className="mc-size">
      <section className="card mc-stage">
        <div className="mc-verdict" aria-live="polite">
          <b className={bad.length ? 'bad' : ''}>{bad.length ? `몸에 안 맞는 치수 ${bad.length}개` : '모든 치수가 몸에 맞습니다'}</b>
          {hasSketch && <label><input type="checkbox" data-track="overlay" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />내 스케치 겹쳐 보기</label>}
        </div>
        <div className="mc-views">
          {(['side', 'front'] as const).map((v) => (
            <figure key={v}>
              <Figure view={v} body={body} sizes={sizes} build={chair.build} dims active={active} bad={bad} label={v === 'side' ? '앉은 사람과 의자 옆모습' : '앉은 사람과 의자 앞모습'}>
                {overlay && <Strokes list={chair.sketch[v]} className="over" />}
              </Figure>
              <figcaption>{v === 'side' ? '옆모습' : '앞모습'}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="card mc-rows">
        <div className="ch"><h2>치수</h2><button type="button" className="mc-link" disabled={!list.some((s) => sizes[s.key] !== s.rec)} data-track="size-reset-all" onClick={() => onChange({})}>모두 추천값으로</button></div>
        {list.map((s) => <SizeRow key={s.key} spec={s} value={sizes[s.key]} ok="몸에 맞습니다" track="size" onActive={setActive} onChange={(v) => onChange(withSize(chair.sizes, s, v))} />)}
        <p className="mc-note">초록 띠가 몸에 맞는 범위입니다. 추천값은 키 {chair.idea.height / 10}cm와 「아이디어」에 넣은 치수로 계산한 어림값입니다. 만들기 전에 비슷한 높이의 의자에 앉아 확인하세요.</p>
      </section>
    </div>
  );
}
