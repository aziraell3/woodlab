import { useEffect, useState, type FormEvent } from 'react';
import { EXAM_TOOLS_SOURCE, examBanGroups, examToolGroups, type ExamTool } from '../data/examTools';
import { PageHeader } from '../components/layout/PageHeader';
import '../styles/examTools.css';

/* 실기 준비물 — 가구제작기능사 실기에 가져갈 것을 체크. 체크와 내가 더한 항목은 이 브라우저(localStorage)에만 */
const KEY = 'wb-exam-tools';

interface Saved { checked: string[]; mine: ExamTool[] }

function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved> | null;
    return {
      checked: Array.isArray(v?.checked) ? v.checked : [],
      mine: Array.isArray(v?.mine) ? v.mine.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string') : [],
    };
  } catch { return { checked: [], mine: [] }; }
}

export default function ExamToolsPage() {
  const [saved, setSaved] = useState<Saved>(load);
  const [tab, setTab] = useState<'bring' | 'ban'>('bring');
  const [leftOnly, setLeftOnly] = useState(false);
  const [draft, setDraft] = useState('');
  const [askReset, setAskReset] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); setSaveFailed(false); } catch { setSaveFailed(true); }
  }, [saved]);

  const checked = new Set(saved.checked);
  const groups = [...examToolGroups, { title: '내가 더한 것', items: saved.mine }];
  const all = groups.flatMap((g) => g.items);
  const bans = examBanGroups.flatMap((g) => g.items);
  const count = (xs: ExamTool[]) => xs.filter((x) => checked.has(x.id)).length;
  const tabs = [
    { key: 'bring', label: '챙길 것', items: all, word: '챙김', full: '다 챙겼습니다' },
    { key: 'ban', label: '금지 항목', items: bans, word: '확인', full: '다 확인했습니다' },
  ] as const;
  const now = tabs.find((t) => t.key === tab)!;
  const done = count(now.items);

  function toggle(id: string) {
    setSaved((s) => ({ ...s, checked: s.checked.includes(id) ? s.checked.filter((x) => x !== id) : [...s.checked, id] }));
  }

  function add(e: FormEvent) {
    e.preventDefault();
    const name = draft.trim();
    if (!name) return;
    setSaved((s) => ({ ...s, mine: [...s.mine, { id: 'mine-' + Date.now(), name }] }));
    setDraft('');
  }

  function remove(id: string) {
    setSaved((s) => ({ checked: s.checked.filter((x) => x !== id), mine: s.mine.filter((x) => x.id !== id) }));
  }

  return (
    <div className="pg-tools">
      <PageHeader title="실기 준비물" sub={`가구제작기능사 실기에 가져갈 것입니다. 번호가 붙은 품목은 큐넷 「수험자 지참준비물」 ${EXAM_TOOLS_SOURCE.round} 목록 그대로입니다.`} />

      <div className="et-tabs" role="tablist" aria-label="준비물 분류">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" id={'et-tab-' + t.key} aria-selected={tab === t.key} aria-controls="et-panel" className={t.key} data-track={'tab-' + t.key} onClick={() => { setTab(t.key); setAskReset(false); }}>
            {t.label}<small>{count(t.items)} / {t.items.length}</small>
          </button>
        ))}
      </div>

      <div id="et-panel" role="tabpanel" aria-labelledby={'et-tab-' + tab} className={tab === 'ban' ? 'is-ban' : undefined}>
      <div className="card et-top">
        <div className="et-count" aria-live="polite"><b>{done}</b> / {now.items.length} {now.word}{done === now.items.length && ' — ' + now.full}</div>
        {tab === 'ban' && <p className="et-lead">가져가면 안 되는 것은 가방에 없는지 보고, 시험 중 하면 안 되는 것은 읽고 나서 체크합니다.</p>}
        <div className="et-bar" aria-hidden="true"><span style={{ width: `${(done / now.items.length) * 100}%` }} /></div>
        <div className="et-tools">
          <label><input type="checkbox" data-track="left-only" checked={leftOnly} onChange={(e) => setLeftOnly(e.target.checked)} />체크 안 한 것만 보기</label>
          {askReset ? (
            <span className="et-ask">「{now.label}」 체크를 모두 풀까요?
              <button type="button" data-track="reset-yes" onClick={() => { setSaved((s) => ({ ...s, checked: s.checked.filter((id) => !now.items.some((x) => x.id === id)) })); setAskReset(false); }}>모두 풀기</button>
              <button type="button" data-track="reset-no" onClick={() => setAskReset(false)}>취소</button>
            </span>
          ) : <button type="button" disabled={!done} data-track="reset" onClick={() => setAskReset(true)}>체크 모두 풀기</button>}
        </div>
        {saveFailed && <p className="et-fail">이 브라우저에 저장하지 못했습니다. 화면을 닫으면 체크가 사라집니다.</p>}
      </div>

      {tab === 'bring' && groups.map((g) => {
        const isMine = g.items === saved.mine;
        const shown = leftOnly ? g.items.filter((x) => !checked.has(x.id)) : g.items;
        if (!shown.length && !isMine) return null;
        return (
          <section className="card" key={g.title}>
            <h2>{g.title}<small>{g.items.filter((x) => checked.has(x.id)).length} / {g.items.length}</small></h2>
            <ul className="et-list">
              {shown.map((x) => (
                <li key={x.id} className={checked.has(x.id) ? 'on' : undefined}>
                  <label>
                    <input type="checkbox" data-track="check" checked={checked.has(x.id)} onChange={() => toggle(x.id)} />
                    <span className="et-main">
                      <span className="et-name">{x.no && <i>{x.no}</i>}{x.name}</span>
                      {(x.spec || x.qty) && <span className="et-spec">{[x.spec, x.qty].filter(Boolean).join(' · ')}</span>}
                      {x.note && <span className="et-note">{x.note}</span>}
                    </span>
                  </label>
                  {isMine && <button type="button" className="et-del" aria-label={`${x.name} 지우기`} data-track="del" onClick={() => remove(x.id)}>×</button>}
                </li>
              ))}
            </ul>
            {isMine && (
              <form className="et-add" onSubmit={add}>
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="더 챙길 것 (예: 여분 톱날)" aria-label="더 챙길 것" maxLength={60} />
                <button type="submit" data-track="add" className="btn-fix" disabled={!draft.trim()}>더하기</button>
              </form>
            )}
          </section>
        );
      })}

      {tab === 'ban' && examBanGroups.map((g) => {
        const shown = leftOnly ? g.items.filter((x) => !checked.has(x.id)) : g.items;
        if (!shown.length) return null;
        return (
          <section className="card" key={g.title}>
            <h2>{g.title}<small>{count(g.items)} / {g.items.length}</small></h2>
            <ul className="et-list">
              {shown.map((x) => (
                <li key={x.id} className={checked.has(x.id) ? 'on' : undefined}>
                  <label>
                    <input type="checkbox" data-track="check" checked={checked.has(x.id)} onChange={() => toggle(x.id)} />
                    <span className="et-main">
                      <span className="et-name">{x.name}</span>
                      {x.note && <span className="et-note">{x.note}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      </div>

      <div className="note">회차마다 목록이 바뀔 수 있습니다. 접수한 뒤 <a data-track="qnet-list" href={EXAM_TOOLS_SOURCE.listUrl} target="_blank" rel="noopener">큐넷 지참준비물</a>에서 내 회차를 다시 확인하십시오. 도면은 <a data-track="qnet-exam" href={EXAM_TOOLS_SOURCE.problemUrl} target="_blank" rel="noopener">큐넷 공개문제</a>에 있습니다. (확인한 날 {EXAM_TOOLS_SOURCE.checked})</div>
      <div className="tip">체크와 더한 항목은 이 브라우저에만 저장됩니다. 휴대폰과 컴퓨터는 서로 이어지지 않습니다.</div>
    </div>
  );
}
