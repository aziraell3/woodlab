import { workbench } from '../data/workbench';
import { summarizeWeek } from '../lib/time';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { TimeBar } from '../components/ui/TimeBar';

function Diff({ a, b }: { a: number; b: number }) {
  const d = a - b;
  if (d > 0) return <span className="up">+{d}</span>;
  if (d < 0) return <span className="down">{d}</span>;
  return <>0</>;
}

/* 시간 집계 — 영역은 내가 정하고, 「모르는 시간」은 화면이 계산합니다 */
export default function TimePage() {
  const D = workbench;
  const header = <PageHeader title="시간 집계" sub="한 주에 내 시간이 어디로 갔나. 영역은 내가 정하고, 「모르는 시간」은 화면이 계산합니다." />;
  if (!D.timeLogs.length) return <>{header}<div className="card">아직 적은 주가 없습니다. src/data/workbench.ts 의 timeLogs 에 한 줄을 넣으십시오.</div></>;

  const ws = D.timeLogs.map(summarizeWeek);
  const [w, p] = ws;

  return (
    <>
      {header}
      <Card title={'이번 주 · ' + w.week}><TimeBar week={w} /></Card>

      <Card title="주별 기록">
        <table>
          <tbody>
            <tr><th>주</th>{D.areas.map((a) => <th key={a.name}>{a.name}</th>)}<th>적은 합계</th><th>모르는 시간</th></tr>
            {ws.map((x) => (
              <tr key={x.week}>
                <td>{x.week}</td>
                {x.areas.map((a) => <td key={a.name}>{a.hours}</td>)}
                <td>{x.total}</td>
                <td><b>{x.unknown}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="legend">모르는 시간 = 하루 깨어 있는 {D.awakeHoursPerDay}시간 × 7일 − 적은 합계 · 단위: 시간</p>
      </Card>

      {p && (
        <Card title="지난주와 나란히 — 무엇이 변했나">
          <table>
            <tbody>
              <tr><th>영역</th><th>{p.week}</th><th>{w.week}</th><th>변화</th></tr>
              {w.areas.map((a, i) => (
                <tr key={a.name}><td>{a.name}</td><td>{p.areas[i].hours}</td><td>{a.hours}</td><td><Diff a={a.hours} b={p.areas[i].hours} /></td></tr>
              ))}
              <tr><td><b>모르는 시간</b></td><td>{p.unknown}</td><td>{w.unknown}</td><td><Diff a={w.unknown} b={p.unknown} /></td></tr>
            </tbody>
          </table>
          <p className="legend">좋다 · 나쁘다는 화면이 판단하지 않습니다. 무엇을 바꿀지는 내가 정하고 「이번 주 검토」에 한 줄 적습니다.</p>
        </Card>
      )}

      <div className="note"><b>★「모르는 시간」을 지우지 마십시오.</b> 지우면 적은 시간이 「내 전체」로 보이고, 남겨 두면 어디가 새는지 보입니다. 영역은 처음엔 3개 — 5개를 넘기지 않습니다.</div>
    </>
  );
}
