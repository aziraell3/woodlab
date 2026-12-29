import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CellLink } from '../../components/ui/CellLink';
import { cellName, findCell } from '../../config/menu';
import { changedSteps, filledSteps, type OpenState, type Save, type Works } from './works';
import '../../styles/sim.css';

const when = (at: number) => new Date(at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const SHOWN = 3;

/* 저장 줄 — 모든 단계 위에 늘 보임 */
export function WorkBar<T>({ works, onFresh }: { works: Works<T>; onFresh: () => void }) {
  const { kind, base, dirty, blank, count, message, draftFailed } = works;
  return (
    <>
      <div className="sim-bar">
        <form onSubmit={(e) => { e.preventDefault(); if (dirty) works.save(); }}>
          <input value={works.note} maxLength={80} aria-label="저장 메모" placeholder="저장 메모 (예: 높이를 낮춤)" onChange={(e) => works.setNote(e.target.value)} />
          <button type="submit" className="btn-fix" data-track="save" disabled={!dirty}>{works.overwrites ? '덮어쓰기' : base ? '새로 저장' : '저장'}</button>
        </form>
        <span className={'state' + (dirty ? ' dirty' : '')} aria-live="polite">
          {dirty ? (works.overwrites ? '고친 내용이 있습니다 · 메모를 바꾸면 새로 저장됩니다' : base ? '메모가 바뀌어 새로 저장됩니다 · 앞의 저장은 그대로 남습니다' : '히스토리에 저장 안 한 내용이 있습니다') : base ? `${when(base.at)}에 저장함` : '생각나는 단계부터 적어 보세요'}
        </span>
        <button type="button" className="sim-btn" data-track="new" disabled={blank && !base} onClick={onFresh}>새 {kind.noun}</button>
        <CellLink to="simhistory" className="sim-btn">히스토리<b>{count}</b></CellLink>
      </div>
      {message && <div className={message.bad ? 'note' : 'tip'} role="status">{message.text}</div>}
      {draftFailed && <div className="note">쓰는 중인 내용을 이 브라우저에 남기지 못했습니다. 화면을 닫으면 사라집니다.</div>}
    </>
  );
}

/* 한 가지 가구의 히스토리 — 작품마다 묶고 새것부터. 불러오면 그 가구의 화면으로 넘어감 */
export function WorkHistory<T>({ works, thumb }: { works: Works<T>; thumb: (data: T) => ReactNode }) {
  const [all, setAll] = useState<string[]>([]);
  const [ask, setAsk] = useState<string | null>(null);
  const navigate = useNavigate();
  const { kind, groups, base, work, message } = works;
  const cell = findCell(kind.slug)!.cell;

  /* 아직 안 적은 단계부터 엶. 쓰던 그대로면 새로 불러올 것 없이 넘어가기만 함 */
  const open = (s: Save<T>) => {
    const same = s.id === base?.id && !works.dirty, kept = !same && works.unsaved;
    if (!same && !works.open(s)) return;
    const done = filledSteps(kind, s.data);
    const state: OpenState = { step: (kind.steps.find((x) => !done.includes(x)) ?? kind.steps[0]).key, kept };
    navigate(cell.path!, { state });
  };

  const row = (s: Save<T>, before: Save<T> | undefined) => {
    const filled = filledSteps(kind, s.data), changed = before && changedSteps(kind, s.data, before.data);
    const now = s.id === base?.id;
    return (
      <li key={s.id} className={now ? 'now' : undefined}>
        <div className="thumb" aria-hidden="true">{thumb(s.data)}</div>
        <div className="what">
          <b>{s.note || (s.auto ? '자동 저장' : before ? (changed!.length ? changed!.map((c) => c.name).join(' · ') + ' 고침' : '바뀐 것 없음') : '처음 저장')}</b>
          <span className="at">{when(s.at)}{s.auto && s.note && ' · 자동 저장'}{(s.note || s.auto) && changed && changed.length > 0 && ` · ${changed.map((c) => c.name).join(' · ')} 고침`}</span>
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
              <button type="button" className="sim-btn" data-track="load" onClick={() => open(s)}>{now && !works.dirty ? '이어서 쓰기' : '불러오기'}</button>
              <button type="button" className="sim-del" data-track="save-del" aria-label={`${when(s.at)} 저장 지우기`} title="지우기" onClick={() => setAsk(s.id)}>×</button>
            </>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="sim-history">
      <div className="kind"><b>{cell.icon} {cellName(cell)}</b><span>저장 {works.count}개</span><CellLink to={cell} className="more">화면 열기 ›</CellLink></div>
      {message && <div className={message.bad ? 'note' : 'tip'} role="status">{message.text}</div>}
      {!groups.length && <div className="empty">아직 저장한 것이 없습니다. 한 단계만 적어도 저장할 수 있습니다.</div>}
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
