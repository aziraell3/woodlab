import { cellName as nameOf, findCell } from '../config/menu';
import { workbench } from '../data/workbench';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import '../styles/history.css';

const fmt = (n: number) => Number(n || 0).toLocaleString('ko-KR');
/* 칸 열쇠(slug) → 칸 이름 · 아이콘 — 작업대 지도(menu.ts) 하나에서 찾는다 */
const cellName = (slug: string) => {
  const c = findCell(slug)?.cell;
  return c ? c.icon + ' ' + nameOf(c) : slug;
};

/* 고친 기록 — 바오밥 작업대 「병합 현황」을 1인 작업대용으로 줄인 칸 */
export default function HistoryPage() {
  const header = <PageHeader title="고친 기록" sub="내 작업대를 언제 · 무엇을 · 얼마나 고쳤는지 쌓이는 기록입니다. 작업대가 자라는 모습을 봅니다." />;
  const R = workbench.changeLog.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (!R.length) return <div className="pg-history">{header}<div className="card">아직 기록이 없습니다. 작업대를 고친 뒤 클로드에게 「고친기록에 한 줄 남겨 줘」라고 말하십시오.</div></div>;

  let add = 0, del = 0;
  const touched: Record<string, { n: number; last: string }> = {};
  const months: Record<string, { n: number; add: number; del: number; cells: number }> = {};
  R.forEach((r) => {
    add += r.added || 0;
    del += r.removed || 0;
    r.cells.forEach((s) => {
      touched[s] = touched[s] || { n: 0, last: '' };
      touched[s].n++;
      touched[s].last = r.date;
    });
    const m = r.date.slice(0, 7);
    months[m] = months[m] || { n: 0, add: 0, del: 0, cells: 0 };
    months[m].n++;
    months[m].add += r.added || 0;
    months[m].del += r.removed || 0;
    months[m].cells += r.newCells.length;
  });
  const first = R[0].date;
  const age = Math.floor((Date.now() - new Date(first + 'T00:00:00').getTime()) / 86400000) + 1;
  const newCells = R.reduce((s, r) => s + r.newCells.length, 0);
  const monthKeys = Object.keys(months).sort();
  const cellKeys = Object.keys(touched).sort((a, b) => touched[b].n - touched[a].n || (touched[a].last < touched[b].last ? 1 : -1));

  return (
    <div className="pg-history">
      {header}

      <div className="grid stats">
        <div className="stat"><span className="l">고친 횟수(처음부터)</span><span className="v">{fmt(R.length)}<small>번</small></span><span className="s">한 번 = 한 묶음의 고침</span></div>
        <div className="stat"><span className="l">늘어난 칸</span><span className="v accent">{fmt(newCells)}<small>칸</small></span><span className="s">손댄 칸 {cellKeys.length}개</span></div>
        <div className="stat"><span className="l">고친 줄</span><span className="v">{fmt(add + del)}<small>줄</small></span><span className="s">추가 {fmt(add)} · 삭제 {fmt(del)}</span></div>
        <div className="stat"><span className="l">작업대 나이</span><span className="v">{fmt(age)}<small>일째</small></span><span className="s">{first} 첫 기록부터</span></div>
      </div>

      <Card title="🌳 작업대 이정표">
        <ul className="mile">
          <li><b>{first}</b> · 작업대의 첫 기록 — {R[0].what}</li>
          {R.slice(1).filter((r) => r.newCells.length).map((r, i) => (
            <li key={i}><b>{r.date}</b> · 새 칸 {r.newCells.map((s) => '「' + cellName(s) + '」').join(' ')} — {r.what}</li>
          ))}
          <li><b>지금까지 {fmt(R.length)}번 고침</b> · 작업대를 만든 지 {fmt(age)}일째입니다.</li>
        </ul>
      </Card>

      <Card title="달마다 얼마나 고쳤나">
        <table>
          <tbody>
            <tr><th>달</th><th className="n">고친 횟수</th><th className="n">새 칸</th><th className="n">추가 줄</th><th className="n">삭제 줄</th></tr>
            {monthKeys.map((m) => {
              const x = months[m];
              return <tr key={m}><td>{m.replace('-', '년 ')}월</td><td className="n">{x.n}번</td><td className="n">{x.cells}칸</td><td className="n">{fmt(x.add)}</td><td className="n">{fmt(x.del)}</td></tr>;
            })}
            <tr className="sum"><td>합계(처음부터 지금까지)</td><td className="n">{R.length}번</td><td className="n">{newCells}칸</td><td className="n">{fmt(add)}</td><td className="n">{fmt(del)}</td></tr>
          </tbody>
        </table>
      </Card>

      <Card title={<>칸마다 <small>자주 고친 칸이 위로</small></>}>
        <table>
          <tbody>
            <tr><th>칸</th><th className="n">고친 횟수</th><th className="n">마지막으로 고친 날</th></tr>
            {cellKeys.map((s) => <tr key={s}><td>{cellName(s)}</td><td className="n">{touched[s].n}번</td><td className="n">{touched[s].last}</td></tr>)}
          </tbody>
        </table>
      </Card>

      <Card title={<>최근 기록 <small>최근 것부터</small></>}>
        <table>
          <tbody>
            <tr><th style={{ width: 110 }}>날짜</th><th>무엇을 고쳤나</th><th>칸</th><th className="n">줄</th></tr>
            {R.slice().reverse().map((r, i) => (
              <tr key={i}>
                <td>{r.date}</td>
                <td>{r.what}{r.why && <><br /><small style={{ color: 'var(--muted2)' }}>왜: {r.why}</small></>}</td>
                <td className="cells">{r.cells.map((s) => <span key={s} className={r.newCells.includes(s) ? 'new' : ''}>{cellName(s)}</span>)}</td>
                <td className="n">+{fmt(r.added)} / −{fmt(r.removed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="tip">
        <b>기록 남기는 법</b> — 작업대를 고친 뒤 클로드에게 이렇게 말하십시오.
        <pre className="ask">{'방금 고친 것을 src/data/workbench.ts 「changeLog」 맨 아래에 한 줄 남겨 줘.\n날짜 · 무엇을 고쳤나(한 줄) · 왜 · 손댄 칸 · 새로 만든 칸 · 추가 줄 · 삭제 줄을 적어 줘.'}</pre>
        <p style={{ margin: '8px 0 0' }}>처음부터 클로드의 규칙(CLAUDE.md)에 「작업대를 고치면 고친기록에 한 줄 남긴다」를 넣어 두면 말하지 않아도 남깁니다.</p>
      </div>
      <p className="hint">횟수 · 줄 수는 사실일 뿐 점수가 아닙니다. 많이 고친 것보다, 고친 칸을 <b>실제로 쓰는지</b>가 중요합니다 — 안 쓰는 칸은 작업대 지도에서 접습니다. (바오밥 작업대 「병합 현황」을 1인 작업대용으로 줄인 칸)</p>
    </div>
  );
}
