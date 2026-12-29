import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { canNotify, chime, useAlarm, wakeSound } from './alarm';

/* 공정표 — 실기 6시간을 공정마다 나눠 계획하고, 연습하며 잰 실제 시간과 비교합니다. 위에서부터 누적, 아래에 총 시간. 입력은 이 브라우저(localStorage)에만 */
const KEY = 'wb-exam-schedule';
const LIMIT = 360;
const STEP = 5;
const MAX = 999;
const NAME_MAX = 20;

interface Item { id: string; name: string }
interface Branch extends Item { color: string; items: Item[] }
/* 처음 이름(기본값). 화면에서 고친 이름은 Saved.names 에 따로 둡니다. id 는 저장 열쇠라 바꾸지 않습니다 */
const BRANCHES: Branch[] = [
  { id: 'cut', name: '재단', color: '#35705F', items: [] },
  { id: 'body', name: '몸통', color: '#8C4201', items: [{ id: 'body-dovetail', name: '주먹장' }, { id: 'body-finger', name: '사개' }, { id: 'body-tenon', name: '지판장부' }, { id: 'body-back', name: '뒷판(홈가공)' }] },
  { id: 'door', name: '문짝', color: '#2d6b8f', items: [{ id: 'door-tenon', name: '장부' }, { id: 'door-panel', name: '문판(홈가공)' }] },
  { id: 'assemble', name: '조립', color: '#7a3fa0', items: [] },
];

interface Mine extends Item { branch: string }
/* names 고친 이름(기본 공정만, 더한 공정은 mine 에) · gone 지운 기본 공정과 묶음 · min 계획(분) · real 실제(초) · run 지금 재는 공정과 시작한 때(ms). 때를 적어 두므로 화면을 닫았다 열어도 이어집니다 */
interface Saved { min: Record<string, number>; real: Record<string, number>; run: { id: string; at: number } | null; mine: Mine[]; names: Record<string, string>; gone: string[]; sound: boolean; notify: boolean }

const clean = (v: unknown, max = MAX) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : 0);
const table = (v: unknown, max: number): Record<string, number> => Object.fromEntries(Object.entries(v ?? {}).map(([k, n]) => [k, clean(n, max)]));

function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved> | null;
    return {
      min: table(v?.min, MAX),
      real: table(v?.real, MAX * 60),
      run: v?.run && typeof v.run.id === 'string' && typeof v.run.at === 'number' ? { id: v.run.id, at: v.run.at } : null,
      mine: Array.isArray(v?.mine) ? v.mine.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && BRANCHES.some((b) => b.id === x.branch)) : [],
      names: Object.fromEntries(Object.entries(v?.names ?? {}).filter((e): e is [string, string] => typeof e[1] === 'string' && !!e[1].trim()).map(([k, n]) => [k, n.slice(0, NAME_MAX)])),
      gone: Array.isArray(v?.gone) ? v.gone.filter((x) => typeof x === 'string') : [],
      sound: v?.sound !== false,
      notify: v?.notify === true,
    };
  } catch { return { min: {}, real: {}, run: null, mine: [], names: {}, gone: [], sound: true, notify: false }; }
}

export function clock(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return h && m ? `${h}시간 ${m}분` : h ? `${h}시간` : `${m}분`;
}

function ticking(sec: number): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
  return h ? `${h}:${two(m)}:${two(sec % 60)}` : `${m}:${two(sec % 60)}`;
}
/** 실제로 걸린 시간. 1시간 전까지는 초도 보여 줌 */
function took(sec: number): string {
  if (sec >= 3600) return clock(Math.floor(sec / 60));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m && s ? `${m}분 ${s}초` : s ? `${s}초` : `${m}분`;
}
/** 적은 글자를 초로. 숫자만 적으면 분, 1:30 처럼 적으면 분:초 */
const toSec = (v: string) => (v.includes(':') ? v.split(':').reduce((n, x) => n * 60 + Number(x), 0) : Number(v) * 60);
/** 지금까지 실제로 걸린 초 */
const spent = (s: Saved, id: string, now: number) => clean((s.real[id] ?? 0) + (s.run?.id === id ? Math.max(0, now - s.run.at) / 1000 : 0), MAX * 60);
/** 재던 것을 멈추고 걸린 시간을 적어 둠 */
const stop = (s: Saved, now: number): Saved => (s.run ? { ...s, real: { ...s.real, [s.run.id]: spent(s, s.run.id, now) }, run: null } : s);
/** 적어 둔 시간을 다른 줄로 옮김 */
function carry(s: Saved, from: string, to: string): Saved {
  const pass = ({ [from]: v = 0, ...rest }: Record<string, number>) => ({ ...rest, [to]: v });
  return { ...s, min: pass(s.min), real: pass(s.real), run: s.run?.id === from ? { ...s.run, id: to } : s.run };
}

/** 적어 둔 시간을 없앰 */
function forget(s: Saved, ids: string[]): Saved {
  const drop = (t: Record<string, number>) => Object.fromEntries(Object.entries(t).filter(([k]) => !ids.includes(k)));
  return { ...s, min: drop(s.min), real: drop(s.real), run: s.run && ids.includes(s.run.id) ? null : s.run };
}
/** 지운 공정과 이름을 처음대로. 한 줄로 줄었던 묶음의 시간은 첫 공정으로 옮김 */
function restore(s: Saved): Saved {
  let out = s;
  for (const b of BRANCHES) if (b.items.length && b.items.every((x) => s.gone.includes(x.id)) && !s.mine.some((x) => x.branch === b.id)) out = carry(out, b.id, b.items[0].id);
  return { ...out, names: {}, gone: [] };
}

/** 누르면 그 자리에서 고치거나 지우는 이름. Enter · 바깥 누르기로 저장, Esc 로 취소 */
function Name({ name, onSave, onRemove }: { name: string; onSave: (v: string) => void; onRemove?: () => void }) {
  const [editing, setEditing] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  if (!editing) return <button type="button" className="nm" title={onRemove ? '이름 고치기 · 삭제하기' : '이름 고치기'} aria-label={`${name} 이름 고치기${onRemove ? ' · 삭제하기' : ''}`} data-track="rename" onClick={() => setEditing(true)}>{name}</button>;
  const done = (save: boolean) => { if (save && field.current) onSave(field.current.value.trim()); setEditing(false); };
  return (
    <span className="nm-edit" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) done(true); }} onKeyDown={(e) => { if (e.key === 'Escape' && !e.nativeEvent.isComposing) done(false); }}>
      <input ref={field} autoFocus aria-label={`${name} 새 이름`} maxLength={NAME_MAX} defaultValue={name} onFocus={(e) => e.target.select()}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) done(true); /* 한글 조합 중에는 그대로 둠 */ }} />
      {onRemove && <button type="button" aria-label={`${name}, 이 공정 삭제하기`} onMouseDown={(e) => e.preventDefault()} data-track="remove" onClick={onRemove}>이 공정 삭제하기</button>}
    </span>
  );
}

/** 멈춘 실제 시간. 잰 시간은 초까지 그대로, 손으로 적은 시간은 분으로 */
function Real({ name, sec, onSave }: { name: string; sec: number; onSave: (sec: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (sec % 60 ? ticking(sec) : sec ? String(sec / 60) : '');
  const timed = shown.includes(':');
  return (
    <label className={timed ? 'v real timed' : 'v real'}>
      <input inputMode="numeric" aria-label={`${name} 실제 시간${timed ? '' : '(분)'}`} placeholder="–" value={shown} onFocus={(e) => e.target.select()} onBlur={() => setDraft(null)}
        onChange={(e) => { const v = e.target.value.replace(/[^\d:]/g, ''); setDraft(v); onSave(toSec(v)); }} />
      {!timed && <i>분</i>}
    </label>
  );
}

export function Schedule() {
  const [saved, setSaved] = useState<Saved>(load);
  const [adding, setAdding] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [askReset, setAskReset] = useState<'real' | 'all' | 'names' | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); setSaveFailed(false); } catch { setSaveFailed(true); }
  }, [saved]);

  const running = saved.run !== null;
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [running]);

  const setReal = (id: string, n: number) => setSaved((s) => ({ ...s, real: { ...s.real, [id]: clean(n, MAX * 60) } }));
  const toggle = (id: string) => {
    const t = Date.now();
    wakeSound();
    setNow(t);
    setSaved((s) => { const done = stop(s, t); return s.run?.id === id ? done : { ...done, run: { id, at: t } }; });
  };
  /* 비우거나 기본 이름과 같게 적으면 기본값으로 돌아감 */
  const rename = (key: string, base: string, v: string) => setSaved((s) => {
    const { [key]: _was, ...names } = s.names;
    return { ...s, names: v && v !== base ? { ...names, [key]: v } : names };
  });
  const renameMine = (id: string, v: string) => { if (v) setSaved((s) => ({ ...s, mine: s.mine.map((x) => (x.id === id ? { ...x, name: v } : x)) })); };
  const setMin = (id: string, n: number) => setSaved((s) => ({ ...s, min: { ...s.min, [id]: clean(n) } }));

  /* 세부 공정이 없는 묶음(재단 · 조립)은 묶음 자체가 한 줄 */
  let sum = 0, realSum = 0; /* 계획은 분, 실제는 초 */
  const tree = BRANCHES.filter((b) => !saved.gone.includes(b.id)).map((b) => {
    const name = saved.names[b.id] ?? b.name;
    const mine = saved.mine.filter((x) => x.branch === b.id);
    const all: Item[] = [...b.items.filter((x) => !saved.gone.includes(x.id)), ...mine];
    const rows = (all.length ? all : [{ id: b.id, name: `${name} 전체` }]).map((x) => {
      const key = all.length ? x.id : `${b.id}:all`;
      const min = saved.min[x.id] ?? 0;
      const sec = spent(saved, x.id, now);
      sum += min;
      realSum += sec;
      return { ...x, name: saved.names[key] ?? x.name, base: x.name, key, min, until: sum, sec, realUntil: realSum, on: saved.run?.id === x.id, own: mine.some((m) => m.id === x.id) };
    });
    return { ...b, name, base: b.name, whole: !all.length, rows, total: rows.reduce((n, r) => n + r.min, 0), realTotal: rows.reduce((n, r) => n + r.sec, 0) };
  });
  const total = sum;
  const left = LIMIT - total;
  const active = tree.flatMap((b) => b.rows).find((r) => r.on);
  const late = active && active.min > 0 && active.sec >= active.min * 60 ? active.sec - active.min * 60 : -1;
  useAlarm(saved.run && active?.min ? { name: active.name, min: active.min, due: saved.run.at + (active.min * 60 - (saved.real[active.id] ?? 0)) * 1000 } : null, saved.sound, saved.notify);
  const [blocked, setBlocked] = useState(false);
  const askNotify = async () => {
    if (saved.notify) { setSaved((s) => ({ ...s, notify: false })); return; }
    const ok = (await Notification.requestPermission()) === 'granted';
    setBlocked(!ok);
    setSaved((s) => ({ ...s, notify: ok }));
  };
  /* 끝낸 공정만 놓고 계획과 비교. 재는 중이면 계획을 넘긴 만큼만 */
  const gap = tree.flatMap((b) => b.rows).reduce((n, r) => (r.sec && r.min && (!r.on || r.sec > r.min * 60) ? n + r.sec - r.min * 60 : n), 0);
  /* 막대 눈금: 0 ~ 6시간, 넘치면 넘친 만큼 늘림 */
  const span = Math.max(LIMIT, Math.ceil(Math.max(total, realSum / 60) / 60) * 60);
  const pct = (m: number) => `${(m / span) * 100}%`;
  const hours = Array.from({ length: span / 60 + 1 }, (_, i) => i);

  const add = (e: FormEvent, b: Branch & { whole: boolean }) => {
    e.preventDefault();
    const name = draft.trim();
    if (!name) return;
    const id = `my-${Date.now().toString(36)}`;
    setSaved((s) => {
      /* 한 줄짜리 묶음에 처음 더하면 적어 둔 시간을 새 줄로 옮김 */
      return { ...(b.whole ? carry(s, b.id, id) : s), mine: [...s.mine, { id, name, branch: b.id }] };
    });
    setDraft('');
    setAdding(null);
  };
  /* 지우거나 초기화한 바로 뒤에만 되돌릴 수 있음 — 다른 것을 고치면 사라짐 */
  const [undo, setUndo] = useState<{ what: string; before: Saved; after: Saved } | null>(null);
  const cut = (what: string, after: Saved) => { setUndo({ what, before: saved, after }); setSaved(after); };
  const remove = (b: (typeof tree)[number], r: { id: string; name: string; own: boolean }) => {
    /* 묶음의 마지막 줄이면 묶음 자체가 한 줄이 되고, 적어 둔 시간은 거기에 남김 */
    const s = b.rows.length === 1 ? carry(saved, r.id, b.id) : forget(saved, [r.id]);
    cut(`「${r.name}」 삭제함`, r.own ? { ...s, mine: s.mine.filter((x) => x.id !== r.id) } : { ...s, gone: [...s.gone, r.id] });
  };
  /* 한 번 물어보고 실제 시간만 0으로. 재는 중이면 멈춤 */
  const reset = (r: { id: string; name: string; sec: number }) => {
    if (!window.confirm(`「${r.name}」의 실제 시간을 초기화할까요?\n지금까지 잰 ${took(r.sec)} 기록이 지워집니다. 계획 시간은 그대로입니다.`)) return;
    const { [r.id]: _was, ...real } = saved.real;
    cut(`「${r.name}」 실제 시간 초기화함`, { ...saved, real, run: saved.run?.id === r.id ? null : saved.run });
  };
  const removeBranch = (b: (typeof tree)[number]) => {
    const s = forget(saved, [b.id, ...b.rows.map((r) => r.id)]);
    if (adding === b.id) setAdding(null);
    cut(`「${b.name}」 삭제함`, { ...s, mine: s.mine.filter((x) => x.branch !== b.id), gone: [...s.gone, b.id] });
  };

  /* 위에서부터 쌓이는 막대 하나. 글자(누적)는 막대 끝에, 자리가 없으면 막대 앞에 */
  const lane = (kind: 'plan' | 'real', until: number, len: number, limit = 0) => {
    const from = until - len, late = until / span > 0.62;
    return (
      <span className={`lane ${kind}`}>
        {len > 0 && <span className="fill" style={{ left: pct(from), width: pct(len) }}>{limit > 0 && len > limit && <span className="more" style={{ width: `${((len - limit) / len) * 100}%` }} />}</span>}
        {len > 0 && <span className={until > LIMIT ? 'end over' : 'end'} style={late ? { right: pct(span - from) } : { left: pct(until) }}>{kind === 'real' ? took(Math.round(until * 60)) : clock(until)}</span>}
      </span>
    );
  };

  return (
    <section className="card pt">
      <div className="pt-tools">
        <div className="pt-alarm">
          <span className="lead">계획 시간이 되면</span>
          <label><input type="checkbox" data-track="sound" checked={saved.sound} onChange={() => { wakeSound(); setSaved((s) => ({ ...s, sound: !s.sound })); }} />소리</label>
          {canNotify() && <label><input type="checkbox" data-track="notify" checked={saved.notify} onChange={() => void askNotify()} />브라우저 알림</label>}
          <button type="button" aria-label="알림 소리 들어보기" data-track="sound-test" onClick={() => chime()}>들어보기</button>
          {blocked && <span className="over">브라우저에서 알림이 막혀 있습니다. 주소창 왼쪽의 사이트 설정에서 허용해 주세요.</span>}
        </div>
        {askReset
          ? <span className="ask">{askReset === 'real' ? '실제 시간만 지울까요?' : askReset === 'all' ? '계획과 실제 시간을 모두 지울까요?' : '삭제한 공정과 고친 이름을 처음대로 되돌릴까요?'} <button type="button" data-track="ask-yes" onClick={() => { setSaved((s) => (askReset === 'names' ? restore(s) : { ...s, min: askReset === 'all' ? {} : s.min, real: {}, run: null })); setAskReset(null); }}>{askReset === 'names' ? '되돌리기' : '지우기'}</button><button type="button" data-track="ask-no" onClick={() => setAskReset(null)}>그대로 두기</button></span>
          : <span className="ask">
              {(Object.keys(saved.names).length > 0 || saved.gone.length > 0) && <button type="button" data-track="restore" onClick={() => setAskReset('names')}>처음 공정으로</button>}
              {(total > 0 || realSum > 0 || running) && <><button type="button" disabled={!realSum && !running} data-track="clear-real" onClick={() => setAskReset('real')}>실제 시간 지우기</button><button type="button" data-track="clear-all" onClick={() => setAskReset('all')}>시간 모두 지우기</button></>}
            </span>}
      </div>

      <p className="pt-hint">이름을 누르면 고치거나 삭제할 수 있습니다.</p>
      <div className="pt-head">
        <div className="pt-root">실기 시험 <b>{clock(LIMIT)}</b></div>
        <span className="h">계획</span><span className="h">실제</span>
        <div className="pt-axis" aria-hidden="true">{hours.map((h) => <span key={h} className={h * 60 === LIMIT ? 'limit' : ''} style={{ left: pct(h * 60) }}>{h}{h === span / 60 && '시간'}</span>)}</div>
      </div>

      <ul className="pt-branches">
        {tree.map((b) => (
          <li key={b.id} style={{ '--c': b.color } as CSSProperties}>
            <div className="pt-branch">
              <Name name={b.name} onSave={(v) => rename(b.id, b.base, v)} onRemove={() => removeBranch(b)} />
              <span>{clock(b.total)}</span>
              {b.realTotal > 0 && <span className="r">실제 {took(b.realTotal)}</span>}
              <button type="button" className="add" title="세부 공정 더하기" aria-label={`${b.name}에 세부 공정 더하기`} aria-expanded={adding === b.id} data-track="add-open" onClick={() => { setAdding(adding === b.id ? null : b.id); setDraft(''); }}>+</button>
            </div>
            <ul className="pt-leaves">
              {b.rows.map((r) => {
                const diff = r.min > 0 && r.sec > 0 && (!r.on || r.sec > r.min * 60) ? r.sec - r.min * 60 : 0;
                return (
                  <li key={r.id} className={r.on ? (late >= 0 ? 'on late' : 'on') : undefined}>
                    <button type="button" className="pt-run" aria-pressed={r.on} aria-label={`${r.name} ${r.on ? '일시정지' : r.sec ? '이어서 재기' : '시간 재기'}`} title={r.on ? '일시정지' : r.sec ? '이어서 재기' : '시간 재기'} data-track="run" onClick={() => toggle(r.id)}>
                      <svg viewBox="0 0 12 12" aria-hidden="true">{r.on ? <path d="M2.6 2h2.4v8H2.6zM7 2h2.4v8H7z" /> : <path d="M3.5 1.8v8.4L10 6z" />}</svg>
                    </button>
                    <span className="n"><Name name={r.name} onSave={(v) => (r.own ? renameMine(r.id, v) : rename(r.key, r.base, v))} onRemove={b.whole ? undefined : () => remove(b, r)} /></span>
                    <label className="v"><input inputMode="numeric" aria-label={`${r.name} 계획 시간(분)`} placeholder="–" value={r.min || ''} onFocus={(e) => e.target.select()} onChange={(e) => setMin(r.id, Number(e.target.value.replace(/\D/g, '')))} onKeyDown={(e) => { const d = e.key === 'ArrowUp' ? STEP : e.key === 'ArrowDown' ? -STEP : 0; if (d) { e.preventDefault(); setMin(r.id, r.min + d); } }} /><i>분</i></label>
                    {r.on
                      ? <b className="v live" role="timer">{ticking(r.sec)}</b>
                      : <Real name={r.name} sec={r.sec} onSave={(n) => setReal(r.id, n)} />}
                    {(r.on || r.sec > 0) && <button type="button" className="pt-reset" aria-label={`${r.name} 실제 시간 초기화`} title="실제 시간 초기화" data-track="reset-real" onClick={() => reset(r)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 6.2A5.2 5.2 0 1 1 2.8 9M3 2.8v3.6h3.6" /></svg></button>}
                    <div className="pt-track" style={{ '--h': pct(60) } as CSSProperties}>
                      <span className="stop" style={{ left: pct(LIMIT) }} />
                      {lane('plan', r.until, r.min)}
                      {lane('real', r.realUntil / 60, r.sec / 60, r.min)}
                      {diff !== 0 && <span className="pt-sr">계획보다 {took(Math.abs(diff))} {diff > 0 ? '더' : '덜'} 걸림</span>}
                    </div>
                  </li>
                );
              })}
              {adding === b.id && (
                <li className="adding">
                  <form className="pt-add" onSubmit={(e) => add(e, b)}>
                    <input autoFocus aria-label={`${b.name}에 더할 공정 이름`} placeholder="더할 공정 이름" maxLength={NAME_MAX} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setAdding(null); }} />
                    <button type="submit" data-track="add" disabled={!draft.trim()}>더하기</button>
                  </form>
                </li>
              )}
            </ul>
          </li>
        ))}
      </ul>
      {!tree.length && <p className="pt-none">공정을 모두 삭제했습니다. <button type="button" data-track="restore" onClick={() => setSaved(restore)}>처음 공정으로</button></p>}
      <p className="pt-key">{total || realSum
        ? <><span className="k plan" /> 계획 <span className="k real" /> 실제 <span className="k more" /> 계획을 넘긴 시간. 막대 끝 숫자는 처음부터의 누적입니다.</>
        : '계획 칸에 분을 적으면 6시간 눈금 위에 막대가 차례로 쌓입니다. ▶를 누르면 실제 시간을 재고, 다시 누르면 일시정지합니다.'}</p>

      <div className="pt-total">
        {undo && undo.after === saved && <p className="undo" role="status"><span>{undo.what}</span><button type="button" data-track="undo" onClick={() => { setSaved(undo.before); setUndo(null); }}>되돌리기</button></p>}
        <div className="s"><span>총 시간</span><b className={left < 0 ? 'over' : ''}>{clock(total)}</b><em className={left < 0 ? 'over' : ''}>{left < 0 ? `6시간에서 ${clock(-left)} 넘음` : left ? `6시간까지 ${clock(left)} 남음` : '6시간 꽉 참'}</em></div>
        <div className="s"><span>실제</span><b className={realSum > LIMIT * 60 ? 'over' : ''}>{took(realSum)}</b><em className={gap > 0 ? 'over' : gap < 0 ? 'under' : ''}>{gap ? `계획보다 ${took(Math.abs(gap))} ${gap > 0 ? '늦음' : '빠름'}` : realSum ? '계획대로' : '아직 재지 않음'}</em></div>
        {active && <button type="button" className={late >= 0 ? 'now late' : 'now'} aria-label={`${active.name} 일시정지`} data-track="run" onClick={() => toggle(active.id)}><span>{late >= 0 ? `${active.name} 시간 끝` : active.name}</span><b>{late >= 0 ? `+${ticking(late)}` : ticking(active.sec)}</b><span className="q">일시정지</span></button>}
      </div>

      <span className="pt-sr" role="alert">{late >= 0 && active ? `${active.name} 계획 시간 ${active.min}분이 끝났습니다` : ''}</span>

      <p className="pt-foot">공정 이름과 시간은 이 브라우저에만 저장됩니다. 재는 중에 화면을 닫아도 시간은 계속 갑니다.</p>
      {saveFailed && <p className="over">저장하지 못했습니다. 화면을 닫으면 적은 시간이 사라집니다.</p>}
    </section>
  );
}
