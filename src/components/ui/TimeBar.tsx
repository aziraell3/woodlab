import type { WeekSummary } from '../../lib/time';

/* 시간 막대 — 영역 색 + 모르는 시간(빗금) */
export function TimeBar({ week }: { week: WeekSummary }) {
  const pct = (h: number) => (h / week.awake) * 100 + '%';
  return (
    <>
      <div className="bar">
        {week.areas.map((a) => (
          <span key={a.name} title={`${a.name} ${a.hours}시간`} style={{ width: pct(a.hours), background: a.color }} />
        ))}
        <span className="unknown" title={`모르는 시간 ${week.unknown}시간`} style={{ width: pct(week.unknown) }} />
      </div>
      <div className="legend">
        {week.areas.map((a) => (
          <span key={a.name}><i style={{ background: a.color }} />{a.name} {a.hours}</span>
        ))}
        <i className="unknown" />모르는 시간 {week.unknown} (시간)
      </div>
    </>
  );
}
