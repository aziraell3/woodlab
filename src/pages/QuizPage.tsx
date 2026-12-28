import { useMemo, useState } from 'react';
import { quiz, QUIZ_SUBJECTS, type QuizQuestion, type QuizSubject } from '../data/quiz';
import { PageHeader } from '../components/layout/PageHeader';
import '../styles/quiz.css';

/* 기능사 문제 — 가구제작기능사 필기 연습. 한 문제씩 풀고 바로 정답과 해설을 봅니다 */
const MARK = ['①', '②', '③', '④'];
const PASS = 60;

type Filter = '전체' | QuizSubject;

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function QuizPage() {
  const [filter, setFilter] = useState<Filter>('전체');
  const [mix, setMix] = useState(true);
  const [set, setSet] = useState<QuizQuestion[] | null>(null);
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<Record<number, number>>({});

  const pool = useMemo(() => (filter === '전체' ? quiz : quiz.filter((q) => q.subject === filter)), [filter]);

  function start(list: QuizQuestion[]) {
    setSet(mix ? shuffle(list) : list);
    setAt(0);
    setPicks({});
  }

  if (!set) {
    return (
      <div className="pg-quiz">
        <PageHeader title="기능사 문제" sub="가구제작기능사 필기 연습 문제입니다. 직접 쓴 문제이고 기출 원문이 아닙니다. 한 문제씩 풀면 바로 정답과 해설이 나옵니다." />
        <div className="card">
          <h2>과목 고르기</h2>
          <div className="qz-chips" role="radiogroup" aria-label="과목">
            {(['전체', ...QUIZ_SUBJECTS] as Filter[]).map((f) => {
              const n = f === '전체' ? quiz.length : quiz.filter((q) => q.subject === f).length;
              return (
                <button key={f} type="button" role="radio" aria-checked={filter === f} className={filter === f ? 'on' : undefined} data-track="subject" onClick={() => setFilter(f)}>
                  {f} <small>{n}</small>
                </button>
              );
            })}
          </div>
          <label className="qz-check"><input type="checkbox" data-track="mix" checked={mix} onChange={(e) => setMix(e.target.checked)} />문제 순서 섞기</label>
          <button type="button" className="btn-fix qz-go" data-track="start" onClick={() => start(pool)}>{pool.length}문제 풀기</button>
        </div>
        <div className="tip">실제 시험은 세 과목을 섞어 60문항을 60분 동안 풀고, 60점 이상이면 합격입니다. 이 문제들의 원본과 출제 범위 표는 <code>docs/가구제작기능사-예시문제.md</code>에 있습니다.</div>
      </div>
    );
  }

  const done = at >= set.length;
  const right = set.filter((q) => picks[q.id] === q.answer).length;

  if (done) {
    const score = Math.round((right / set.length) * 100);
    const wrong = set.filter((q) => picks[q.id] !== q.answer);
    return (
      <div className="pg-quiz">
        <PageHeader title="기능사 문제" sub="결과" />
        <div className={'card qz-result ' + (score >= PASS ? 'pass' : 'fail')}>
          <div className="qz-score"><b>{score}</b>점</div>
          <p>{set.length}문제 중 {right}문제를 맞혔습니다. {score >= PASS ? '합격선(60점)을 넘었습니다.' : '합격선(60점)에 못 미칩니다.'}</p>
          <div className="qz-actions">
            {wrong.length > 0 && <button type="button" className="btn-fix" data-track="retry-wrong" onClick={() => start(wrong)}>틀린 {wrong.length}문제만 다시</button>}
            <button type="button" className="qz-ghost" data-track="retry" onClick={() => start(set)}>처음부터 다시</button>
            <button type="button" className="qz-ghost" data-track="subjects" onClick={() => setSet(null)}>과목 고르기로</button>
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="card">
            <h2>틀린 문제</h2>
            <ol className="qz-wrong">
              {wrong.map((q) => (
                <li key={q.id}>
                  <div className="qz-wq">{q.q}</div>
                  <div>내 답 <span className="bad">{MARK[picks[q.id]]} {q.choices[picks[q.id]]}</span> · 정답 <span className="good">{MARK[q.answer]} {q.choices[q.answer]}</span></div>
                  {q.why && <div className="qz-why">{q.why}</div>}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    );
  }

  const q = set[at];
  const pick = picks[q.id];
  const answered = pick !== undefined;

  return (
    <div className="pg-quiz">
      <PageHeader title="기능사 문제" sub={`${q.subject} · ${at + 1} / ${set.length}`} />
      <div className="qz-bar" aria-hidden="true"><span style={{ width: `${(at / set.length) * 100}%` }} /></div>
      <div className="card qz-card">
        <div className="qz-q"><span className="qz-no">{at + 1}.</span>{q.q}</div>
        <div className="qz-choices">
          {q.choices.map((c, i) => {
            let cls = '';
            if (answered) cls = i === q.answer ? 'good' : i === pick ? 'bad' : 'dim';
            return (
              <button key={i} type="button" className={cls} disabled={answered} data-track="answer" onClick={() => setPicks({ ...picks, [q.id]: i })}>
                <span className="mk">{MARK[i]}</span>{c}
              </button>
            );
          })}
        </div>
        {answered && (
          <div className={'qz-feedback ' + (pick === q.answer ? 'good' : 'bad')}>
            <b>{pick === q.answer ? '맞았습니다' : `틀렸습니다 — 정답 ${MARK[q.answer]}`}</b>
            {q.why && <p>{q.why}</p>}
          </div>
        )}
        <div className="qz-actions">
          <button type="button" className="qz-ghost" data-track="stop" onClick={() => setSet(null)}>그만 풀기</button>
          <span className="qz-tally">맞힘 {right}</span>
          <button type="button" className="btn-fix" disabled={!answered} data-track={at + 1 === set.length ? 'result' : 'next'} onClick={() => setAt(at + 1)}>{at + 1 === set.length ? '결과 보기' : '다음 문제'}</button>
        </div>
      </div>
    </div>
  );
}
