import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import type { Notes } from './kit';
import { StepMemo, WorkBar } from './WorkHistory';
import { filledSteps, useWorks, type OpenState, type SimKind } from './works';
import '../../styles/make.css';

/* 가구 하나를 설계하는 화면의 틀 — 제목 · 저장 줄 · 단계 단추 · 단계 메모 · 다음 단추. 단계 안은 가구마다 채웁니다 */

/* 히스토리에 다녀와도 보던 단계로 */
const lastStep: Record<string, string> = {};

export function Maker<T extends { notes: Notes }>({ kind, sub, memo, children }: {
  kind: SimKind<T>;
  sub: string;
  /** 단계 메모 칸의 예시 글. 아이디어 단계는 자기 칸이 따로 있음 */
  memo: Notes;
  children: (step: string, data: T, change: (f: (data: T) => T) => void) => ReactNode;
}) {
  const location = useLocation(), navigate = useNavigate();
  const from = location.state as OpenState | null; // 히스토리에서 불러와 넘어온 경우
  const works = useWorks(kind, from?.kept);
  const [step, setStep] = useState(from?.step ?? lastStep[kind.key] ?? kind.steps[0].key);
  const data = works.data, filled = filledSteps(kind, data);

  useEffect(() => { lastStep[kind.key] = step; }, [kind, step]);
  /* 넘어온 것은 한 번만 씀 — 새로고침하면 안내가 다시 나오지 않게 */
  useEffect(() => { if (location.state) navigate('.', { replace: true, state: null }); }, [location.state, navigate]);

  const go = (key: string) => { setStep(key); window.scrollTo(0, 0); };
  const next = kind.steps[kind.steps.findIndex((s) => s.key === step) + 1];
  const note = step in memo ? (step as keyof Notes) : null;

  return (
    <div className="pg-make">
      <PageHeader title={kind.title(data) || kind.noun} sub={sub} />
      <WorkBar works={works} onFresh={() => { if (works.fresh()) go(kind.steps[0].key); }} />
      <div className="mc-steps" role="group" aria-label="설계 단계">
        {kind.steps.map((s, i) => (
          <button key={s.key} type="button" aria-current={s.key === step ? 'step' : undefined} data-track={'step-' + s.key} onClick={() => go(s.key)}><i>{i + 1}</i>{s.name}{filled.includes(s) && <small>적음</small>}</button>
        ))}
      </div>

      {/* 다른 작품을 열면 입력칸을 새로 그림 */}
      <Fragment key={works.opened}>
        {children(step, data, works.change)}
        {note && <StepMemo key={note} value={data.notes[note]} placeholder={memo[note]} onChange={(v) => works.change((d) => ({ ...d, notes: { ...d.notes, [note]: v } }))} />}
        {next && <div className="mc-next"><button type="button" className="btn-fix" data-track="next" onClick={() => go(next.key)}>다음 — {next.name} ›</button></div>}
      </Fragment>
    </div>
  );
}
