import { workbench } from '../data/workbench';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { Stat } from '../components/ui/Stat';
import '../styles/search.css';

/* 검색 현황 — 서치콘솔 「실적」 사본. 합계 · 클릭률 · 평균 순위(노출 가중)는 화면이 계산 */
export default function SearchPage() {
  const S = workbench.searchStats;
  const rows = S.queries;
  let impressions = 0, clicks = 0, weighted = 0;
  rows.forEach((r) => { impressions += r.impressions; clicks += r.clicks; weighted += r.position * r.impressions; });
  const ctr = impressions ? (clicks / impressions) * 100 : 0;
  const position = impressions ? weighted / impressions : 0;

  return (
    <div className="pg-search">
      <PageHeader title="검색 현황" sub="구글에서 내 홈페이지가 얼마나 보이고, 어떤 검색어로 눌렸나 — 서치콘솔 「실적」을 옮겨 온 칸입니다." />
      <div className="fake">가상 견본입니다 — 숫자는 지어낸 것입니다. {S.basis}</div>
      <div className="grid4">
        <Stat label="노출" value={impressions.toLocaleString()} unit="회" sub="검색 결과에 보인 횟수" />
        <Stat label="클릭" value={clicks.toLocaleString()} unit="회" sub="눌러서 들어온 횟수" />
        <Stat label="클릭률" value={ctr.toFixed(1)} unit="%" sub="클릭 ÷ 노출" />
        <Stat label="평균 순위" value={position.toFixed(1)} unit="위" sub="낮을수록 위(노출 가중)" />
      </div>
      <Card title="검색어별" count={rows.length}>
        <table className="t">
          <tbody>
            <tr><th>검색어</th><th>노출</th><th>클릭</th><th>평균 순위</th></tr>
            {rows.slice().sort((a, b) => b.impressions - a.impressions).map((r) => (
              <tr key={r.query}><td>{r.query}</td><td>{r.impressions}</td><td>{r.clicks}</td><td>{r.position.toFixed(1)}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>
      <section className="card how">
        <b>이 칸은 어떻게 채우나</b><br />
        ① 구글 서치콘솔 → <b>실적</b>에서 기간(예: 지난 28일)을 정하고 <b>검색어</b> 표를 내려받습니다(내보내기 → CSV)<br />
        ② 클로드에게 「이 CSV로 내작업대 검색 현황 칸을 만들어 줘」 — 합계 · 클릭률 · 평균 순위는 <b>화면이 계산</b>합니다(숫자를 적지 않음)<br />
        ③ 일주일에 한 번 새로 받아 바꿉니다. <b>구글은 2~3일 늦게 확정</b>하므로 오늘 숫자는 아직 비어 있을 수 있습니다.<br />
        <span style={{ color: '#8a5a00' }}>「검색어별 합은 전체보다 작을 수 있습니다 — 구글이 일부 검색어를 가려 줍니다.」</span>
      </section>
    </div>
  );
}
