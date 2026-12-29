/* 조립 공용 — 부재를 입체로 만들고, 장부 · 목심 · 구멍을 붙이고, 끼우는 길을 따라 옮깁니다.
 * 자리는 x 앞쪽 · y 위 · z 옆. 단위 mm */
import type { P3 } from './kit.ts';

/** 마주 보는 두 면을 이은 입체. round = 둥근 것(옆 모서리 선을 그리지 않음) */
export interface Loft { a: P3[]; b: P3[]; tone?: 'peg' | 'metal'; round?: boolean }
/** 한 단계 안에서 from ~ to(0~1) 동안 path 를 따라 제자리(0,0,0)로 옴 */
export interface Move { step: number; from: number; to: number; path: P3[] }
export interface Piece { id: string; key: string; side: -1 | 0 | 1; grain: P3; lofts: Loft[]; holes: P3[][]; move: Move }
export interface AssemblyStep { title: string; how: string; /** 이 단계에 오는 부재와 개수 */ parts: { id: string; name: string; no?: number; qty: number }[] }
export interface Assembly { pieces: Piece[]; steps: AssemblyStep[]; /** 양쪽 틀을 벌려 두는 거리와, 닫는 단계 */ spread: number; close: number; /** 판 아래에서 고정하는 단계. 없으면 -1 */ fix: number }


export const add = (p: P3, d: P3, k = 1): P3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const mix = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const unit = (a: P3, b: P3): P3 => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; };

/* 부재 마구리(네 점: 아래앞 · 아래뒤 · 위뒤 · 위앞 차례) 안의 한 점. u 두께 쪽 0~1, v 높이 쪽 0~1 */
export type End = [P3, P3, P3, P3];
const on = (e: End, u: number, v: number) => mix(mix(e[0], e[1], u), mix(e[3], e[2], u), v);

export interface Cut { deep: number; t: number; /** 아래 · 위 턱 */ low: number; high: number; pegs?: number; /** 연귀 — 긴 쪽이 u = 0 인지 1 인지 */ long?: 0 | 1 }

/* 마구리에서 dir 로 뻗는 장부 또는 목심과, 상대 부재에 생기는 구멍 */
export function tongue(e: End, dir: P3, c: Cut): { lofts: Loft[]; holes: P3[][] } {
  const T = dist(e[0], e[1]), H = dist(e[0], e[3]), back = (ring: P3[]) => ring.map((p) => add(p, dir, -0.4)); // 구멍은 면에서 살짝 띄워 그림
  if (c.pegs) {
    const du = unit(e[0], e[1]), dv = unit(e[0], e[3]), lofts: Loft[] = [], holes: P3[][] = [];
    for (let i = 1; i <= c.pegs; i++) {
      const mid = on(e, 0.5, i / (c.pegs + 1));
      const ring = Array.from({ length: 16 }, (_, k): P3 => { const a = (k * Math.PI) / 8; return add(add(mid, du, (Math.cos(a) * c.t) / 2), dv, (Math.sin(a) * c.t) / 2); });
      lofts.push({ a: ring, b: ring.map((p) => add(p, dir, c.deep)), tone: 'peg', round: true });
      holes.push(back(ring));
    }
    return { lofts, holes };
  }
  const u0 = 0.5 - c.t / T / 2, u1 = 0.5 + c.t / T / 2, v0 = c.low / H, v1 = 1 - c.high / H;
  const ring = [on(e, u0, v0), on(e, u1, v0), on(e, u1, v1), on(e, u0, v1)];
  const reach = (u: 0 | 1) => (c.long == null || c.long === u ? c.deep : c.deep - c.t);
  const tip = [add(ring[0], dir, reach(0)), add(ring[1], dir, reach(1)), add(ring[2], dir, reach(1)), add(ring[3], dir, reach(0))];
  return { lofts: [{ a: ring, b: tip, tone: 'peg' }], holes: [back(ring)] };
}

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/* 진행 p(0 ~ 단계 수)일 때 벌어진 거리와 부재 자리. 아직 오지 않은 부재는 null */
export const spreadAt = (a: Assembly, p: number) => a.spread * (1 - ease(Math.min(1, Math.max(0, p - a.close))));
/* 고정하는 단계는 판 아래에서 벌어지므로 시점을 내렸다가(0→1) 되돌림(1→0) */
export const dipAt = (a: Assembly, p: number) => { const k = p - a.fix; return a.fix < 0 || k <= 0 || k >= 1 ? 0 : ease(Math.min(1, k / 0.2, (1 - k) / 0.2)); };
export function placeAt(a: Assembly, piece: Piece, p: number): { off: P3; alpha: number } | null {
  const { step, from, to, path } = piece.move, k = (p - step - from) / (to - from);
  if (k < 0 || (k === 0 && step + from > 0)) return null;
  const run = Math.min(1, k) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(run));
  const off = mix(path[i], path[i + 1], ease(run - i));
  return { off: add(off, [0, 0, piece.side * spreadAt(a, p)]), alpha: step + from > 0 ? Math.min(1, k * 8) : 1 };
}
