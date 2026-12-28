import { clickName, pageCodeName } from './codes';

/* 통계보기 자료 — 모으는 쪽은 track.js, 저장은 supabase/migrations 의 stat_track · stat_summary */

declare global {
  interface Window { wbStats?: { isLocal: boolean; flush: () => void } }
}

interface Row { page: string | null; path: string; views: number; clicks: number; visitors: number; ms: number }
interface ClickRow { page: string | null; path: string; area: string; code: string | null; label: string | null; n: number }
export interface Summary {
  totals: { views: number; clicks: number; visitors: number; sessions: number; ms: number };
  buckets: { bucket: string; views: number; clicks: number; visitors: number }[];
  pages: Row[];
  clicks: ClickRow[];
  sources: { name: string; n: number }[];
  devices: { name: string; n: number }[];
}

interface LocalEvent { at: number; kind: 'view' | 'click' | 'stay'; path: string; page?: string; code?: string; visitor: string; session: string; area?: string; label?: string; source?: string; device?: string; ms?: number }

/* 날짜는 어디서 보든 한국 시간 */
const DAY = 86400000, KST = 9 * 3600000;
const dayKey = (t: number) => new Date(t + KST).toISOString().slice(0, 10);
const hourKey = (t: number) => new Date(t + KST).toISOString().slice(11, 13);

/* 빈 날(시간)도 0 으로 채운 칸 목록 */
export function bucketKeys(days: number, now = Date.now()): string[] {
  if (days <= 1) return Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
  return Array.from({ length: days }, (_, i) => dayKey(now - (days - 1 - i) * DAY));
}

function summarize(all: LocalEvent[], days: number): Summary {
  const from = dayKey(Date.now() - (days - 1) * DAY);
  const ev = all.filter((e) => dayKey(e.at) >= from);
  const views = ev.filter((e) => e.kind === 'view'), clicks = ev.filter((e) => e.kind === 'click');
  const group = <T,>(list: T[], key: (e: T) => string) => {
    const m = new Map<string, T[]>();
    list.forEach((e) => { const k = key(e); const g = m.get(k); if (g) g.push(e); else m.set(k, [e]); });
    return [...m];
  };
  const count = (g: LocalEvent[]) => ({
    views: g.filter((e) => e.kind === 'view').length,
    clicks: g.filter((e) => e.kind === 'click').length,
    visitors: new Set(g.map((e) => e.visitor)).size,
    ms: g.reduce((s, e) => s + (e.kind === 'stay' ? e.ms ?? 0 : 0), 0),
  });
  const tally = (key: 'source' | 'device') => group(views.filter((e) => e[key]), (e) => e[key]!).map(([name, g]) => ({ name, n: g.length })).sort((a, b) => b.n - a.n);
  return {
    totals: { ...count(ev), sessions: new Set(ev.map((e) => e.session)).size },
    buckets: group(ev, (e) => (days <= 1 ? hourKey(e.at) : dayKey(e.at))).map(([bucket, g]) => ({ bucket, ...count(g) })),
    pages: group(ev, keyOf).map(([, g]) => ({ page: g[0].page ?? null, path: g[0].path, ...count(g) })).sort((a, b) => b.views - a.views || b.clicks - a.clicks),
    clicks: group(clicks, (e) => JSON.stringify([keyOf(e), e.area, e.code ?? '', e.code ? '' : e.label])).map(([, g]) => ({ page: g[0].page ?? null, path: g[0].path, area: g[0].area ?? '', code: g[0].code ?? null, label: g[0].label ?? null, n: g.length })).sort((a, b) => b.n - a.n),
    sources: tally('source'),
    devices: tally('device'),
  };
}

export const isLocalStats = () => window.wbStats?.isLocal ?? true;

export async function loadStats(days: number): Promise<Summary> {
  window.wbStats?.flush();
  if (isLocalStats()) {
    let all: LocalEvent[] = [];
    try { all = JSON.parse(localStorage.getItem('wb-stats') ?? '[]'); } catch { /* 깨진 기록은 빈 것으로 봄 */ }
    return summarize(all, days);
  }
  const { supabase } = await import('../../lib/supabase');
  if (!supabase) throw new Error('수파베이스 주소가 없습니다');
  const { data, error } = await supabase.rpc('stat_summary', { days });
  if (error) throw new Error(error.message);
  return data as Summary;
}

/* 이 브라우저를 통계에서 빼기 */
const OFF = 'wb-stat-off';
export function isExcluded(): boolean {
  try { return localStorage.getItem(OFF) === '1'; } catch { return false; }
}
export function setExcluded(v: boolean) {
  try { if (v) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF); } catch { /* 저장이 막히면 그대로 */ }
}

/* 화면을 가르는 열쇠 — 코드가 있으면 코드, 메뉴에 없는 주소는 주소 그대로 */
export const keyOf = (e: { page?: string | null; path: string }): string => e.page ?? e.path;
export const pageName = (e: { page?: string | null; path: string }): string => (e.page && pageCodeName(e.page)) || e.path;
export const clickLabel = (c: { code: string | null; label: string | null }): string => (c.code && clickName(c.code)) || c.label || c.code || '';

export const sourceName = (s: string) => (s === 'direct' ? '직접 (주소 입력 · 즐겨찾기)' : s);
export const deviceName = (s: string) => (s === 'mobile' ? '폰 · 좁은 화면' : 'PC · 넓은 화면');

export function duration(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return s + '초';
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}분${s % 60 ? ` ${s % 60}초` : ''}` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`;
}
