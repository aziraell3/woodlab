import { Fragment, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { Figure, Strokes } from '../features/chair/Figure';
import { Sketch } from '../features/chair/Sketch';
import { BODY_FIELDS, bodyOf, CHAIR_KIND, fitOf, MOODS, sizesOf, specs, USES, type BodyKey, type Chair, type Idea, type SizeKey, type Spec } from '../features/chair/model';
import { StepMemo, WorkBar, WorkHistory } from '../features/sim/WorkHistory';
import { filledSteps, useWorks, type Save } from '../features/sim/works';
import '../styles/myChair.css';

/* 나만의 의자 — 아이디어 → 스케치 → 사이즈. 세 단계가 한 의자(Chair)를 함께 고칩니다. 저장과 히스토리는 features/sim */
const STEPS = CHAIR_KIND.steps;

export default function MyChairPage() {
  const works = useWorks(CHAIR_KIND);
  const [step, setStep] = useState('idea');
  const [history, setHistory] = useState(false);
  const chair = works.data;
  const filled = filledSteps(CHAIR_KIND, chair);

  const go = (key: string) => { setStep(key); setHistory(false); window.scrollTo(0, 0); };
  /* 불러오면 아직 안 적은 단계부터 */
  const open = (s: Save<Chair>) => {
    if (s.id === works.base?.id && !works.dirty) return go(step);
    const done = filledSteps(CHAIR_KIND, s.data);
    if (works.open(s)) go((STEPS.find((x) => !done.includes(x)) ?? STEPS[0]).key);
  };
  const setNote = (k: keyof Chair['notes'], v: string) => works.change((c) => ({ ...c, notes: { ...c.notes, [k]: v } }));
  const next = STEPS[STEPS.findIndex((s) => s.key === step) + 1];

  return (
    <div className="pg-chair">
      <PageHeader title={CHAIR_KIND.title(chair) || '나만의 의자'} sub="앉을 사람의 몸에서 시작해 의자 하나를 설계합니다. 치수 단위는 mm입니다." />
      <WorkBar works={works} open={history} onToggle={() => setHistory(!history)} onFresh={() => { if (works.fresh()) go('idea'); }} />
      <div className="mc-steps" role="group" aria-label="설계 단계">
        {STEPS.map((s, i) => (
          <button key={s.key} type="button" aria-current={!history && s.key === step ? 'step' : undefined} data-track={'step-' + s.key} onClick={() => go(s.key)}><i>{i + 1}</i>{s.name}{filled.includes(s) && <small>적음</small>}</button>
        ))}
      </div>

      {history ? <WorkHistory works={works} thumb={chairThumb} onOpen={open} /> : (
        /* 다른 의자를 열면 입력칸을 새로 그림 */
        <Fragment key={works.work + (works.base?.id ?? '')}>
          {step === 'idea' && <IdeaStep idea={chair.idea} onChange={(v) => works.change((c) => ({ ...c, idea: { ...c.idea, ...v } }))} />}
          {step === 'sketch' && (
            <>
              <Sketch chair={chair} onChange={(view, list) => works.change((c) => ({ ...c, sketch: { ...c.sketch, [view]: list } }))} />
              <StepMemo value={chair.notes.sketch} placeholder="그림으로 못 옮긴 생각 (예: 뒷다리는 살짝 휘게)" onChange={(v) => setNote('sketch', v)} />
            </>
          )}
          {step === 'size' && (
            <>
              <SizeStep chair={chair} onChange={(sizes) => works.change((c) => ({ ...c, sizes }))} />
              <StepMemo value={chair.notes.size} placeholder="치수를 정한 까닭이나 다시 볼 것 (예: 식탁 높이 720 확인하기)" onChange={(v) => setNote('size', v)} />
            </>
          )}
          {next && <div className="mc-next"><button type="button" className="btn-fix" data-track="next" onClick={() => go(next.key)}>다음 — {next.name} ›</button></div>}
        </Fragment>
      )}
    </div>
  );
}

/* 히스토리의 작은 그림 — 의자와 내 스케치 */
const chairThumb = (c: Chair) => (
  <Figure view="side" body={bodyOf(c.idea)} sizes={sizesOf(specs(c.idea), c.sizes)} ghost={c.sketch.side.length > 0} label="">
    <Strokes list={c.sketch.side} />
  </Figure>
);

function IdeaStep({ idea, onChange }: { idea: Idea; onChange: (v: Partial<Idea>) => void }) {
  const guess = bodyOf(idea, true);
  const measure = (k: BodyKey, v: number | undefined) => {
    const measured = { ...idea.measured };
    if (v == null) delete measured[k]; else measured[k] = v;
    onChange({ measured });
  };
  return (
    <div className="mc-two">
      <div>
        <section className="card">
          <h2>어디에 쓰는 의자인가요</h2>
          <div className="mc-uses" role="group" aria-label="쓰임">
            {USES.map((u) => <button key={u.key} type="button" aria-pressed={u.key === idea.use} data-track="use" onClick={() => onChange({ use: u.key })}><b>{u.name}</b><span>{u.what}</span></button>)}
          </div>
          {idea.use !== 'stool' && <label className="mc-check"><input type="checkbox" data-track="arms" checked={idea.arms} onChange={(e) => onChange({ arms: e.target.checked })} />팔걸이 넣기</label>}
        </section>
        <section className="card">
          <h2>누가 앉나요</h2>
          <div className="mc-height">
            <label htmlFor="mc-h">키</label><b>{idea.height / 10}<small>cm</small></b>
            <input id="mc-h" type="range" min={900} max={2000} step={10} value={idea.height} data-track="height" onChange={(e) => onChange({ height: Number(e.target.value) })} />
          </div>
          <details>
            <summary data-track="measure">직접 잰 치수 넣기</summary>
            <p className="mc-note">비워 두면 키에 비율을 곱한 어림값(회색 숫자)을 씁니다. 사람마다 다르니 만들기 전에는 재서 넣으세요.</p>
            {BODY_FIELDS.map((f) => (
              <label className="mc-field" key={f.key}>
                <span><b>{f.name}</b>{f.how}</span>
                <MeasureInput value={idea.measured[f.key]} guess={guess[f.key]} min={f.min} max={f.max} onCommit={(v) => measure(f.key, v)} />mm
              </label>
            ))}
          </details>
        </section>
      </div>
      <section className="card">
        <h2>어떤 의자인가요</h2>
        <label className="mc-text">이름<input value={idea.name} maxLength={30} placeholder="예: 창가에서 책 읽는 의자" onChange={(e) => onChange({ name: e.target.value })} /></label>
        <div className="mc-text">느낌
          <div className="mc-moods" role="group" aria-label="느낌">
            {MOODS.map((m) => {
              const on = idea.moods.includes(m);
              return <button key={m} type="button" aria-pressed={on} data-track="mood" onClick={() => onChange({ moods: on ? idea.moods.filter((x) => x !== m) : [...idea.moods, m] })}>{m}</button>;
            })}
          </div>
        </div>
        <label className="mc-text">떠오른 생각<textarea rows={8} maxLength={2000} value={idea.memo} placeholder="어디에 두고 싶은지, 어떤 나무로 만들고 싶은지, 닮고 싶은 의자가 있는지" onChange={(e) => onChange({ memo: e.target.value })} /></label>
      </section>
    </div>
  );
}

/* 치는 동안은 그대로 두고, 칸을 벗어날 때 범위에 맞춰 저장 */
function MeasureInput({ value, guess, min, max, onCommit }: { value?: number; guess: number; min: number; max: number; onCommit: (v: number | undefined) => void }) {
  const [text, setText] = useState(value?.toString() ?? '');
  const commit = () => {
    const n = Number(text);
    const v = text.trim() && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : undefined;
    setText(v?.toString() ?? '');
    onCommit(v);
  };
  return <input inputMode="numeric" value={text} placeholder={String(guess)} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />;
}

function SizeStep({ chair, onChange }: { chair: Chair; onChange: (sizes: Chair['sizes']) => void }) {
  const [active, setActive] = useState<SizeKey | null>(null);
  const [overlay, setOverlay] = useState(true);
  const list = specs(chair.idea), sizes = sizesOf(list, chair.sizes), body = bodyOf(chair.idea);
  const bad = list.filter((s) => fitOf(s, sizes[s.key]) !== 'ok').map((s) => s.key);
  const hasSketch = chair.sketch.side.length + chair.sketch.front.length > 0;
  const set = (s: Spec, v: number | null) => {
    const own = { ...chair.sizes };
    if (v == null || v === s.rec) delete own[s.key]; else own[s.key] = Math.min(s.max, Math.max(s.min, v));
    onChange(own);
  };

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
              <Figure view={v} body={body} sizes={sizes} dims active={active} bad={bad} label={v === 'side' ? '앉은 사람과 의자 옆모습' : '앉은 사람과 의자 앞모습'}>
                {overlay && <Strokes list={chair.sketch[v]} className="over" />}
              </Figure>
              <figcaption>{v === 'side' ? '옆모습' : '앞모습'}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="card mc-rows">
        <div className="ch"><h2>치수</h2><button type="button" className="mc-link" disabled={!list.some((s) => sizes[s.key] !== s.rec)} data-track="size-reset-all" onClick={() => onChange({})}>모두 추천값으로</button></div>
        {list.map((s) => {
          const v = sizes[s.key], fit = fitOf(s, v), pct = (n: number) => ((n - s.min) / (s.max - s.min)) * 100;
          const lo = Math.max(s.min, s.lo), hi = Math.min(s.max, s.hi);
          return (
            <div key={s.key} className={'mc-row ' + fit} onPointerEnter={() => setActive(s.key)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(s.key)} onBlur={() => setActive(null)}>
              <div className="top">
                <span className="n">{s.name}<small>{s.why}</small></span>
                <button type="button" aria-label={s.name + ' 줄이기'} disabled={v <= s.min} data-track="size-step" onClick={() => set(s, v - s.step)}>−</button>
                <b>{v}<small>{s.unit}</small></b>
                <button type="button" aria-label={s.name + ' 늘리기'} disabled={v >= s.max} data-track="size-step" onClick={() => set(s, v + s.step)}>+</button>
              </div>
              <div className="track">
                <span className="band" style={{ left: `calc(9px + (100% - 18px) * ${pct(lo) / 100})`, width: `calc((100% - 18px) * ${(pct(hi) - pct(lo)) / 100})` }} />
                <input type="range" aria-label={s.name} min={s.min} max={s.max} step={s.step} value={v} data-track="size-slide" onChange={(e) => set(s, Number(e.target.value))} />
              </div>
              <div className="say">
                <span>{fit === 'ok' ? '몸에 맞습니다' : fit === 'low' ? s.low : s.high}</span>
                {v !== s.rec && <button type="button" className="mc-link" data-track="size-reset" onClick={() => set(s, null)}>추천 {s.rec}{s.unit}</button>}
              </div>
            </div>
          );
        })}
        <p className="mc-note">초록 띠가 몸에 맞는 범위입니다. 추천값은 키 {chair.idea.height / 10}cm와 「아이디어」에 넣은 치수로 계산한 어림값입니다. 만들기 전에 비슷한 높이의 의자에 앉아 확인하세요.</p>
      </section>
    </div>
  );
}
