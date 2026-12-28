import { useMemo, useState, type MouseEvent } from 'react';
import { calendar, type CalendarEvent } from '../data/calendar';
import { PageHeader } from '../components/layout/PageHeader';
import '../styles/calendar.css';

const MASK_KEY = 'wb-cal-mask';
const pad = (n: number) => (n < 10 ? '0' : '') + n;
const ymd = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const kind = (t: string) => (/수업|실습/.test(t) ? '수업' : /공부/.test(t) ? '공부' : /현장|실측/.test(t) ? '현장' : /원서|마감|접수/.test(t) ? '챙길 날짜' : '일정');

function readMask(): boolean {
  try { return localStorage.getItem(MASK_KEY) !== '0'; } catch { return true; }
}

/* 내 일정 — 구글 캘린더 사본을 월 달력으로. 제목 가리기가 기본 */
export default function CalendarPage() {
  const byDay = useMemo(() => {
    const m: Record<string, CalendarEvent[]> = {};
    calendar.events.forEach((e) => { (m[e.date] = m[e.date] || []).push(e); });
    Object.values(m).forEach((list) => list.sort((a, b) => (a.start || '').localeCompare(b.start || '')));
    return m;
  }, []);
  const today = ymd(new Date());
  const base = new Date(calendar.range[0] + 'T00:00:00');
  const [view, setView] = useState(() => new Date(base.getFullYear(), base.getMonth(), 1));
  const [sel, setSel] = useState(() => (byDay[today] ? today : calendar.range[0]));
  const [masked, setMasked] = useState(readMask);
  const [form, setForm] = useState({ title: '', date: '', start: '', end: '' });

  const title = (e: CalendarEvent) => (masked ? kind(e.title) : e.title);
  const y = view.getFullYear(), m = view.getMonth();
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();

  const weekHours = (() => {
    const t = new Date();
    const mon = new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7));
    let h = 0;
    for (let i = 0; i < 7; i++) {
      const k = ymd(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
      (byDay[k] || []).forEach((e) => {
        if (!e.start || !e.end) return;
        const [ah, am] = e.start.split(':').map(Number), [bh, bm] = e.end.split(':').map(Number);
        h += (bh * 60 + bm - ah * 60 - am) / 60;
      });
    }
    return Math.round(h * 10) / 10;
  })();

  const move = (dir: number) => {
    if (dir === 0) {
      const n = new Date();
      setView(new Date(n.getFullYear(), n.getMonth(), 1));
      setSel(ymd(n));
    } else setView(new Date(y, m + dir, 1));
  };
  const toggleMask = () => {
    const next = !masked;
    setMasked(next);
    try { localStorage.setItem(MASK_KEY, next ? '1' : '0'); } catch { /* 저장 못 해도 화면은 바뀜 */ }
  };
  const openGoogle = (e: MouseEvent<HTMLAnchorElement>) => {
    const D = form.date.replace(/-/g, ''), S = form.start.replace(':', ''), E = form.end.replace(':', '');
    if (!form.title || !/^\d{8}$/.test(D)) {
      e.preventDefault();
      alert('제목과 날짜(2026-11-27 모양)를 적어 주십시오.');
      return;
    }
    const dates = /^\d{4}$/.test(S) && /^\d{4}$/.test(E) ? D + 'T' + S + '00/' + D + 'T' + E + '00' : D + '/' + D;
    e.currentTarget.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(form.title) + '&dates=' + dates + '&ctz=Asia/Seoul';
  };

  const cells = [];
  for (let i = 0; i < first; i++) cells.push(<div key={'o' + i} className="d out" />);
  for (let d = 1; d <= days; d++) {
    const k = y + '-' + pad(m + 1) + '-' + pad(d), ev = byDay[k] || [];
    cells.push(
      <div key={k} className={'d' + (k === today ? ' today' : '') + (k === sel ? ' sel' : '')} onClick={() => setSel(k)}>
        <b>{d}</b>
        {ev.slice(0, 3).map((e, i) => <span key={i} className={'ev' + (e.start ? '' : ' all')}>{e.start ? e.start + ' ' : ''}{title(e)}</span>)}
        {ev.length > 3 && <span style={{ fontSize: 11, color: '#6b7280' }}>+{ev.length - 3}</span>}
      </div>,
    );
  }
  const list = byDay[sel] || [];
  const field = (key: keyof typeof form, placeholder: string) => (
    <input placeholder={placeholder} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
  );

  return (
    <div className="pg-calendar">
      <PageHeader title="내 일정" sub="구글 캘린더의 일정을 한 화면에서 봅니다 — 2회차에 연결한 구글 캘린더에서 클로드가 읽어 온 사본입니다." />
      <div className="calw">
        <div className="card">
          <div className="cnav">
            <button type="button" data-track="prev" onClick={() => move(-1)}>‹</button>
            <h2>{y}년 {m + 1}월</h2>
            <div><button type="button" data-track="today" onClick={() => move(0)}>오늘</button> <button type="button" data-track="next" onClick={() => move(1)}>›</button></div>
          </div>
          <div className="mgrid">
            {['일', '월', '화', '수', '목', '금', '토'].map((w) => <div key={w} className="dw">{w}</div>)}
            {cells}
          </div>
          <p className="note" style={{ marginTop: 10 }}>{calendar.calendarName} · 가져온 날 {calendar.fetchedOn} · 이번 주 일정으로 잡힌 시간 <b>{weekHours}시간</b>(참고용 — 시간 집계 숫자와는 따로)</p>
        </div>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>{sel}</h2>
            <button className="mask" type="button" data-track="mask" onClick={toggleMask}>{masked ? '🙈 제목 가림' : '👀 제목 보임'}</button>
          </div>
          <div className="dl">
            {list.length
              ? list.map((e, i) => <div key={i} className="it"><b>{title(e)}</b><br /><small>{e.start ? e.start + '~' + e.end : '종일'}</small></div>)
              : <p className="note">이 날 일정이 없습니다.</p>}
          </div>
          <div className="tip" style={{ marginTop: 12 }}>
            <b>클로드에게 이렇게 말하세요</b><br />· 「내일 오후 3시 현장 실측 일정 구글 캘린더에 넣어 줘」<br />· 「이번 달 일정 새로 가져와 줘」<br />넣은 뒤에는 「새로 가져와 줘」를 한 번 더 말해야 이 화면에 보입니다.
          </div>
          <div className="addf">
            <b style={{ fontSize: 13.5 }}>직접 넣기 — 구글 화면에서 저장</b>
            {field('title', '제목 (예: 현장 실측)')}
            {field('date', '날짜 2026-11-27')}
            {field('start', '시작 14:00')}
            {field('end', '끝 15:00')}
            <a href="#" target="_blank" rel="noopener" onClick={openGoogle}>구글 캘린더에서 저장하기 ↗</a>
          </div>
        </div>
      </div>
      <div className="tip">제목 가리기가 기본입니다 — 고객 · 사람 이름이 든 일정이 화면에 그대로 뜨지 않게(화면 공유 · 발표 때). 구글 캘린더에는 읽기만 하고, 넣기는 구글 화면에서 사람이 저장을 누릅니다.</div>
    </div>
  );
}
