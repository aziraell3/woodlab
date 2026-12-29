import { useState, type ReactNode } from 'react';
import { changedSteps, filledSteps, type Save, type Works } from './works';
import '../../styles/sim.css';

const when = (at: number) => new Date(at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const SHOWN = 3;

/* 저장 줄 — 모든 단계 위에 늘 보임 */
export function WorkBar<T>({ works, open, onToggle, onFresh }: { works: Works<T>; open: boolean; onToggle: () => void; onFresh: () => void }) {
  const [note, setNote] = useState('');
  const { kind, base, dirty, blank, count, message, draftFailed } = works;
  return (
    <>
      <div className="sim-bar">
        <form onSubmit={(e) => { e.preventDefault(); if (dirty && works.save(note)) setNote(''); }}>
          <input value={note} maxLength={80} aria-label="저장 메모" placeholder="저장 메모 (예: 등받이를 낮춤)" onChange={(e) => setNote(e.target.value)} />
          <button type="submit" className="btn-fix" data-track="save" disabled={!dirty}>저장</button>
        </form>
        <span className={'state' + (dirty ? ' dirty' : '')} aria-live="polite">
          {dirty ? '히스토리에 저장 안 한 내용이 있습니다' : base ? `${when(base.at)}에 저장함` : '생각나는 단계부터 적어 보세요'}
        </span>
        <button type="button" className="sim-btn" data-track="new" disabled={blank && !base} onClick={onFresh}>새 {kind.noun}</button>
        <button type="button" className="sim-btn" data-track="history" aria-expanded={open} onClick={onToggle}>히스토리<b>{count}</b></button>
      </div>
      {message && <div className={message.bad ? 'note' : 'tip'} role="status">{message.text}</div>}
      {draftFailed && <div className="note">쓰는 중인 내용을 이 브라우저에 남기지 못했습니다. 화면을 닫으면 사라집니다.</div>}
    </>
  );
}

/* 히스토리 — 작품마다 묶고 새것부터 */
export function WorkHistory<T>({ works, thumb, onOpen }: { works: Works<T>; thumb: (data: T) => ReactNode; onOpen: (s: Save<T>) => void }) {
  const [all, setAll] = useState<string[]>([]);
  const [ask, setAsk] = useState<string | null>(null);
  const { kind, groups, base, work } = works;
  if (!groups.length) return <div className="empty">아직 저장한 {kind.noun}가 없습니다. 한 단계만 적어도 저장할 수 있습니다.</div>;

  const row = (s: Save<T>, before: Save<T> | undefined) => {
    const filled = filledSteps(kind, s.data), changed = before && changedSteps(kind, s.data, before.data);
    const now = s.id === base?.id;
    return (
      <li key={s.id} className={now ? 'now' : undefined}>
        <div className="thumb" aria-hidden="true">{thumb(s.data)}</div>
        <div className="what">
          <b>{s.note || (s.auto ? '자동 저장' : before ? (changed!.length ? changed!.map((c) => c.name).join(' · ') + ' 고침' : '바뀐 것 없음') : '처음 저장')}</b>
          <span className="at">{when(s.at)}{(s.note || s.auto) && changed && changed.length > 0 && ` · ${changed.map((c) => c.name).join(' · ')} 고침`}</span>
          <span className="steps">{kind.steps.map((x) => {
            const on = filled.includes(x);
            return <i key={x.key} className={on ? 'on' : undefined}>{x.name}<em>{on ? ' 적음' : ' 비어 있음'}</em></i>;
          })}</span>
        </div>
        <div className="act">
          {ask === s.id ? (
            <>
              <span>이 저장을 지울까요?</span>
              <button type="button" className="sim-btn" data-track="save-del-yes" onClick={() => { works.remove(s.id); setAsk(null); }}>지우기</button>
              <button type="button" className="sim-btn" data-track="save-del-no" onClick={() => setAsk(null)}>취소</button>
            </>
          ) : (
            <>
              <button type="button" className="sim-btn" data-track="load" onClick={() => onOpen(s)}>{now && !works.dirty ? '이어서 쓰기' : '불러오기'}</button>
              <button type="button" className="sim-del" data-track="save-del" aria-label={`${when(s.at)} 저장 지우기`} title="지우기" onClick={() => setAsk(s.id)}>×</button>
            </>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="sim-history">
      {groups.map((g) => {
        const shown = all.includes(g.work) ? g.saves : g.saves.slice(0, SHOWN);
        return (
          <section className="card" key={g.work}>
            <h2>{g.title}<small>저장 {g.saves.length}개</small>{g.work === work && <span className="tag live">쓰는 중</span>}</h2>
            <ul>{shown.map((s, i) => row(s, g.saves[i + 1]))}</ul>
            {shown.length < g.saves.length && <button type="button" className="sim-more" data-track="history-more" onClick={() => setAll([...all, g.work])}>이전 저장 {g.saves.length - shown.length}개 더 보기</button>}
          </section>
        );
      })}
    </div>
  );
}

/* 단계마다 붙는 메모 칸 */
export function StepMemo({ value, placeholder, onChange }: { value: string; placeholder: string; onChange: (v: string) => void }) {
  return (
    <section className="card">
      <label className="sim-memo">이 단계 메모<textarea rows={3} maxLength={2000} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
    </section>
  );
}
