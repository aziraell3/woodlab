import { workbench, type TimeLog } from '../data/workbench';

export interface WeekArea { name: string; color: string; hours: number }
export interface WeekSummary { week: string; areas: WeekArea[]; total: number; awake: number; unknown: number }

/* 한 주 계산 — 영역별 시간, 합계, 모르는 시간(하루 깨어 있는 시간 × 7 − 합계) */
export function summarizeWeek(log: TimeLog): WeekSummary {
  const areas = workbench.areas.map((a) => ({ name: a.name, color: a.color || '#6b7280', hours: Number(log.hours[a.name]) || 0 }));
  const total = areas.reduce((t, a) => t + a.hours, 0);
  const awake = (Number(workbench.awakeHoursPerDay) || 16) * 7;
  return { week: log.week, areas, total, awake, unknown: Math.max(0, awake - total) };
}

export interface DDay { n: number; past: boolean; text: string }

/* 남은 날 — 오늘 기준 */
export function dday(date: string): DDay {
  const d = new Date(date + 'T00:00:00');
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  if (Number.isNaN(d.getTime())) return { text: '날짜 확인', past: false, n: 99999 };
  const n = Math.round((d.getTime() - t.getTime()) / 86400000);
  return { n, past: n < 0, text: n === 0 ? '오늘' : n > 0 ? 'D-' + n : '지남' };
}
