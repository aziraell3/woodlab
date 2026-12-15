import { workbench } from '../data/workbench';
import { dday } from '../lib/time';
import { PageHeader } from '../components/layout/PageHeader';
import { Tag } from '../components/ui/Tag';

/* 챙길 날짜 — 남은 날(D-day)은 화면이 오늘 기준으로 셉니다 */
export default function DatesPage() {
  const rows = workbench.dueDates.map((x) => ({ x, d: dday(x.date) })).sort((a, b) => a.d.n - b.d.n);

  return (
    <>
      <PageHeader title="챙길 날짜" sub="놓치면 되돌릴 수 없는 날짜만 적습니다. 남은 날(D-day)은 화면이 오늘 기준으로 셉니다." />
      {rows.length ? (
        <div className="card">
          <table>
            <tbody>
              <tr><th style={{ width: '14%' }}>남은 날</th><th style={{ width: '18%' }}>날짜</th><th>무엇</th><th>놓치면</th></tr>
              {rows.map(({ x, d }) => (
                <tr key={x.date + x.what} className={d.past ? 'past' : undefined}>
                  <td className={d.past ? 'past' : 'dday'}>{d.text}</td>
                  <td>{x.date}</td>
                  <td>{x.what}{x.example && <> <Tag tone="ex">예시</Tag></>}</td>
                  <td>{x.ifMissed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">아직 챙길 날짜가 없습니다. 클로드에게 「src/data/workbench.ts 의 dueDates 에 [날짜] [무엇] [놓치면] 넣어 줘」라고 말하십시오.</div>
      )}
      <div className="note">「예시」 표시가 있는 날짜는 실제 날짜가 아닙니다. 자격시험 날짜는 큐넷(q-net.or.kr)에서 내가 직접 확인해 적습니다 — 해마다 바뀝니다.</div>
      <div className="tip">날짜가 없는 일(「운동 시작하기」 같은 것)은 적지 않습니다. 넣으면 이 칸이 못 지킨 약속 목록이 되고, 그러면 안 보게 됩니다.</div>
    </>
  );
}
