import { allCells, groups } from '../config/menu';
import { workbench } from '../data/workbench';
import { dday, summarizeWeek } from '../lib/time';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { Stat } from '../components/ui/Stat';
import { Tag } from '../components/ui/Tag';
import { TimeBar } from '../components/ui/TimeBar';

/* 홈 · 이번 주 — 모든 숫자는 자료에서 셉니다 (바오밥 작업대 첫 화면을 본뜸: 숫자 카드 → 카드) */
export default function HomePage() {
  const D = workbench;
  const w = D.timeLogs.length ? summarizeWeek(D.timeLogs[0]) : null;
  const ds = D.dueDates.map((x) => ({ x, d: dday(x.date) })).filter((o) => !o.d.past).sort((a, b) => a.d.n - b.d.n);
  const cells = allCells();
  const done = cells.filter((c) => c.status === 'done').length;

  return (
    <>
      <PageHeader title="이번 주" sub="이번 주에 볼 것만 모입니다. 숫자는 아래 칸들에서 저절로 옵니다 — 여기에 직접 적지 않습니다." />

      <div className="grid stats">
        <Stat label="이번 주 모르는 시간" value={w ? w.unknown : '—'} unit="시간" tone="accent" to="time"
          sub={w ? `깨어 있는 ${w.awake}시간 − 적은 ${w.total}시간` : '시간 집계에 이번 주를 넣으면 나옵니다'} />
        <Stat label="가장 가까운 날짜" value={ds.length ? ds[0].d.text : '—'} to="dates"
          sub={ds.length ? ds[0].x.what : '챙길 날짜가 없습니다'} tone={ds.length && ds[0].d.n <= 7 ? 'warn' : ''} />
        <Stat label="만든 가구" value={D.works.length} unit="개" sub="홈페이지의 재료" to="works" />
        <Stat label="열린 칸" value={done} unit={'/ ' + cells.length} sub="회차마다 하나씩 열립니다" to="map" />
      </div>

      <Card title={'이번 주 시간' + (w ? ' · ' + w.week : '')} more={{ to: 'time', label: '시간 집계' }}>
        {w ? <TimeBar week={w} /> : <div className="empty">아직 적은 주가 없습니다. 클로드 코드에게 「src/data/workbench.ts 의 timeLogs 에 이번 주 한 줄 넣어 줘」라고 말하십시오.</div>}
      </Card>

      <div className="grid">
        <Card title="다가오는 날짜" more={{ to: 'dates', label: '전체' }} count={ds.length}>
          {ds.length ? (
            <table>
              <tbody>
                {ds.slice(0, 3).map(({ x, d }) => (
                  <tr key={x.date + x.what}>
                    <td className="dday" style={{ width: 70 }}>{d.text}</td>
                    <td>
                      {x.what}{x.example && <> <Tag tone="ex">예시</Tag></>}<br />
                      <span className="legend">{x.date} · 놓치면 {x.ifMissed}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="empty">챙길 날짜가 없습니다.</div>}
        </Card>
        <Card title="이번 주 검토 — 무엇을 바꿀까 하나만" count={D.weeklyReview.length}>
          {D.weeklyReview.length ? (
            <table>
              <tbody>
                <tr><th>이번 주에 볼 것</th><th style={{ width: '24%' }}>어디서</th></tr>
                {D.weeklyReview.map((r) => <tr key={r.item}><td>{r.item}</td><td>{r.where}</td></tr>)}
              </tbody>
            </table>
          ) : <div className="empty">아직 없습니다. 주 1회 10분 — 시간 집계를 보고 「이번 주에 바꿀 것」 하나를 클로드 코드에게 「src/data/workbench.ts 의 weeklyReview 에 넣어 줘」라고 말하십시오.</div>}
        </Card>
      </div>

      <Card title="작업대 지도" more={{ to: 'map', label: '지도 열기' }}>
        <p style={{ margin: '0 0 8px' }}>칸 <b>{cells.length}개</b> 중 <b>{done}개</b>가 열렸습니다. 나머지는 AI 수업 회차마다 하나씩 열립니다.</p>
        {groups.map((g) => {
          const d = g.cells.filter((c) => c.status === 'done').length;
          return <span key={g.key}><Tag tone={d === g.cells.length ? 'done' : d ? 'auto' : 'planned'}>{g.title} {d}/{g.cells.length}</Tag> </span>;
        })}
      </Card>
    </>
  );
}
