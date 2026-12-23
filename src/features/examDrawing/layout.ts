import type { View } from './model';

/* 고른 도면을 3각법 자리에 놓습니다 — 왼쪽 줄: 평면도/정면도, 오른쪽 줄: 문 맞춤/측면도.
   그림은 mm(배율 s), 치수선 자리는 화면 px 로 고정이라 확대할 때마다 다시 계산합니다 */
export interface Placed { view: View; x: number; y: number; k: number }
export interface Layout { w: number; h: number; placed: Placed[] }

const COL = { top: 0, front: 0, joint: 1, side: 1 } as const;
const ROW = { top: 0, joint: 0, front: 1, side: 1 } as const;

export function layout(views: View[], s: number, u: number): Layout {
  const lane = (of: Record<View['key'], number>, a: 0 | 1, before: 'l' | 't', after: 'r' | 'b') => {
    let pos = 0;
    const start: number[] = [];
    for (const n of [0, 1]) {
      const mine = views.filter((v) => of[v.key] === n);
      if (!mine.length) continue;
      const lo = Math.min(...mine.map((v) => v.box[a] * v.mag));
      const hi = Math.max(...mine.map((v) => v.box[a + 2] * v.mag));
      start[n] = pos + Math.max(...mine.map((v) => v.pad[before])) * u - lo * s;
      pos = start[n] + hi * s + Math.max(...mine.map((v) => v.pad[after])) * u;
    }
    return { start, size: pos };
  };
  const c = lane(COL, 0, 'l', 'r');
  const r = lane(ROW, 1, 't', 'b');
  return { w: c.size, h: r.size, placed: views.map((view) => ({ view, x: c.start[COL[view.key]], y: r.start[ROW[view.key]], k: s * view.mag })) };
}

/* 폭과 높이가 a·s + b 꼴이라 두 번 재면 화면에 맞는 배율이 바로 나옵니다 */
export function fitScale(views: View[], w: number, h: number, u: number): number {
  const a = layout(views, 1, u), b = layout(views, 2, u);
  const solve = (room: number, one: number, two: number) => (room - (2 * one - two)) / (two - one);
  return Math.max(0.12, Math.min(solve(w - 16, a.w, b.w), solve(h - 16, a.h, b.h)));
}

export function nearest(placed: Placed[], x: number, y: number): Placed {
  const away = (p: Placed) => {
    const [x1, y1, x2, y2] = p.view.box;
    return Math.hypot(Math.max(p.x + x1 * p.k - x, 0, x - p.x - x2 * p.k), Math.max(p.y + y1 * p.k - y, 0, y - p.y - y2 * p.k));
  };
  return placed.reduce((m, p) => (away(p) < away(m) ? p : m));
}
