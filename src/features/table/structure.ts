/* 나만의 테이블 — 구조 · 짜임. 사이즈의 치수를 상판 · 다리 · 에이프런 · 버팀대로 나눕니다. 단위 mm.
 *
 * 추천 굵기와 짜임 크기는 목공에서 흔히 쓰는 어림 규칙입니다(강도 계산이 아님).
 * 자리 — x 폭 쪽(앞 모서리 0) · y 위(+) · z 길이 쪽(가운데 0). 「옆모습」은 짧은 쪽, 「앞모습」은 긴 쪽에서 본 것 */
import { FRAME_JOINTS, frameJoint, numbers, pick, REVEAL, type FrameJoint, type Joint, type P3, type Part, type Pt, type Shape, type Spec, type View } from '../sim/kit.ts';
import type { Sizes, Use, User } from './model.ts';

export type BuildKey = 'topT' | 'leg' | 'apronW' | 'apronT';
export type TopJoint = 'button' | 'clip' | 'screw';
export type LegShape = 'straight' | 'taper';
export interface Build {
  own: Partial<Record<BuildKey, number>>;
  /** 고르지 않았으면 쓰임에 따름 — 작업대만 넣음 */
  stretcher: boolean | null;
  shape: LegShape;
  frame: FrameJoint;
  top: TopJoint;
}
export type Thick = Record<BuildKey, number>;

export const TOP_JOINTS: { key: TopJoint; name: string; what: string }[] = [
  { key: 'button', name: '나무 단추', what: '에이프런 홈에 걸린 단추가 미끄러져, 상판이 늘고 줄어도 갈라지지 않습니다.' },
  { key: 'clip', name: 'Z 철물', what: '한쪽은 상판에 나사로, 한쪽은 에이프런 홈에 겁니다. 빠르고 상판을 떼기 쉽습니다.' },
  { key: 'screw', name: '나사', what: '에이프런에 길쭉한 구멍을 내 상판이 움직일 틈을 줍니다.' },
];

export const hasStretcher = (b: Build, use: Use) => b.stretcher ?? use === 'bench';
/* 에이프런 아래가 너무 낮으면 버팀대가 들어갈 자리가 없음 */
export const canStretch = (s: Sizes, t: Thick) => legRoom(s, t) >= STR_W + 60;

export function buildSpecs(use: Use, u: User, s: Sizes, b: Build): Spec<BuildKey>[] {
  const row = (key: BuildKey, name: string, why: string, rec: number, lo: number, hi: number, min: number, max: number, step: number, low: string, high: string): Spec<BuildKey> =>
    ({ key, name, why, unit: 'mm', step, rec, lo, hi, min, max, low, high });
  const bench = use === 'bench', sofa = use === 'sofa', long = s.width > 1500;
  /* 작은 테이블에서 다리가 맞붙지 않게 */
  const legMax = Math.max(30, Math.min(120, Math.floor((Math.min(s.width, s.depth) - 2 * s.over) / 4)));
  const topT = bench ? 50 : sofa ? 22 : long ? 30 : 25, leg = Math.min(legMax, bench ? 80 : sofa ? 45 : long ? 70 : 60);
  const top = row('topT', '상판 두께', bench ? '망치질을 받아 내게' : long ? '길이 1500을 넘어 두껍게' : '길이 1500까지', topT, topT - (bench ? 10 : 4), topT + (bench ? 30 : 13), 15, 100, 1, bench ? '두드리면 튀고 울립니다' : '가운데가 처지거나 휩니다', '무거워 옮기기 어렵습니다');
  const t = Math.min(top.max, Math.max(top.min, b.own.topT ?? top.rec));
  /* 허벅지 위로 남는 높이 — 에이프런은 이 안에 들어와야 함. 5mm 여유 */
  const free = u.thighTop ? Math.floor((s.height - t - u.thighTop - 5) / 5) * 5 : Infinity;
  const base = bench ? 120 : sofa ? 65 : long ? 100 : 90;
  const rec = Math.max(40, Math.min(base, free)), hi = Math.max(40, Math.min(base + 40, free)), lo = Math.min(rec, base - (bench ? 30 : 20));
  const legMin = Math.min(24, legMax);
  return [
    top,
    row('leg', '다리 굵기', '정사각 단면 한 변', leg, Math.min(leg, leg - Math.round(leg * 0.17)), Math.min(legMax, leg + 20), legMin, legMax, 1, '짜임이 들어갈 자리가 모자라 흔들립니다', '둔해 보이고 무릎 자리가 줄어듭니다'),
    row('apronW', '에이프런 폭', free < base ? '허벅지가 들어가게 좁힘' : '다리 사이를 잡는 띠의 높이', rec, lo, hi, 30, 180, 5, '테이블이 옆으로 흔들립니다', u.thighTop && free < base + 40 ? '허벅지가 에이프런에 닿습니다' : '아래가 답답해 보입니다'),
    row('apronT', '에이프런 두께', '장부 두께의 세 배쯤', bench ? 30 : sofa ? 20 : 22, bench ? 26 : 18, bench ? 40 : 30, 12, 45, 1, '장부가 얇아 부러지기 쉽습니다', '다리보다 묵직해집니다'),
  ];
}

export function thickOf(list: Spec<BuildKey>[], b: Build): Thick {
  const out: Thick = { topT: 25, leg: 60, apronW: 90, apronT: 22 };
  for (const s of list) out[s.key] = Math.min(s.max, Math.max(s.min, b.own[s.key] ?? s.rec));
  return out;
}

/* 부재 하나 — 입체 여러 개로 이루어질 수 있음(따낸 다리). 마구리는 [바깥 · 안] 차례가 아니라 좌표가 작은 쪽부터 */
export interface Body3 { id: string; key: string; /** 왼쪽 틀 -1 · 오른쪽 틀 1 · 긴 부재 0 */ side: -1 | 0 | 1; grain: P3; lofts: { a: P3[]; b: P3[] }[] }
export interface Structure { parts: Part[]; shapes: Shape[]; bodies: Body3[]; top: number; left: number; right: number; /** 상판 아랫면 높이 */ under: number; /** 가운데 가로대의 z 자리 */ crossAt: number[]; crossDeep: number; strDeep: number }

export const STR_T = 22, STR_W = 40, CROSS_T = 22, CLEAR = 20;
const TAPER = 0.62; // 따낸 다리의 발 굵기

export function structure(use: Use, s: Sizes, t: Thick, b: Build): Structure {
  const D = s.depth, W = s.width / 2, L = t.leg, U = s.height - t.topT, o = s.over, aW = t.apronW, aT = t.apronT;
  const zo = W - o, zi = zo - L, xi = o + L, inX = D - 2 * xi; // 다리 바깥 · 안쪽 면, 다리 사이
  const joint = frameJoint(t, b.frame), dowel = b.frame === 'dowel', cut = dowel ? 0 : 2 * joint.deep;
  const joinText = dowel ? '양 끝 목심' : `양 끝 장부 ${joint.deep}씩 포함`;

  const parts: Part[] = [], shapes: Shape[] = [], bodies: Body3[] = [];
  const add = (id: string, name: string, qty: number, size: [number, number, number], note: string, view: View, x: number, y: number) =>
    parts.push({ id, no: parts.length + 1, name, qty, size: size.map(Math.round) as [number, number, number], note, tag: { view, at: { x, y } } });
  const draw = (id: string, view: View, pts: Pt[], hidden?: boolean) => shapes.push({ id, view, pts, hidden });
  const rect = (x1: number, x2: number, y1: number, y2: number): Pt[] => [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }];
  /* 옆모습 윤곽을 z1 ~ z2 로 밀어낸 입체 */
  const slab = (pts: Pt[], z1: number, z2: number) => ({ a: pts.map((p): P3 => [p.x, p.y, z1]), b: pts.map((p): P3 => [p.x, p.y, z2]) });

  /* 상판 */
  draw('top', 'side', rect(0, D, U, s.height));
  draw('top', 'front', rect(-W, W, U, s.height));
  bodies.push({ id: 'top', key: 'top', side: 0, grain: [0, 0, 1], lofts: [slab(rect(0, D, U, s.height), -W, W)] });
  const boards = Math.max(1, Math.ceil(D / 120));
  add('top', '상판', 1, [s.width, D, t.topT], `폭 ${Math.ceil(D / boards)} 판재 ${boards}장을 이어 붙임`, 'front', -W * 0.62, U + t.topT / 2);

  /* 다리 — 따내기는 에이프런 아래 CLEAR 부터, 안쪽 두 면만 */
  const brk = U - aW - CLEAR, taper = b.shape === 'taper' && brk > 80, foot = taper ? Math.round(L * TAPER) : L;
  const thickAt = (y: number) => (!taper || y >= brk ? L : foot + ((L - foot) * y) / brk);
  const profile = (outer: number, dir: 1 | -1): Pt[] => {
    const p = (w: number, y: number): Pt => ({ x: outer + dir * w, y });
    return taper ? [p(0, 0), p(foot, 0), p(L, brk), p(L, U), p(0, U)] : [p(0, 0), p(L, 0), p(L, U), p(0, U)];
  };
  for (const [x, dir, xk] of [[o, 1, 'n'], [D - o, -1, 'f']] as const) {
    draw('leg', 'side', profile(x, dir));
    for (const side of [-1, 1] as const) {
      const ring = (w: number, y: number): P3[] => [[x, y, side * zo], [x + dir * w, y, side * zo], [x + dir * w, y, side * (zo - w)], [x, y, side * (zo - w)]];
      bodies.push({ id: 'leg', key: `leg-${xk}${side < 0 ? 'l' : 'r'}`, side, grain: [0, 1, 0], lofts: taper ? [{ a: ring(foot, 0), b: ring(L, brk) }, { a: ring(L, brk), b: ring(L, U) }] : [{ a: ring(L, 0), b: ring(L, U) }] });
    }
  }
  draw('leg', 'front', profile(-zo, 1));
  draw('leg', 'front', profile(zo, -1));
  add('leg', '다리', 4, [U, L, L], taper ? `안쪽 두 면을 발끝 ${foot}까지 따냄` : '', 'side', o + thickAt(U * 0.3) / 2, U * 0.3);

  /* 에이프런 — 긴 쪽 둘, 짧은 쪽 둘 */
  const y0 = U - aW, nx = o + REVEAL, fx = D - o - REVEAL - aT;
  for (const [x, k] of [[nx, 'n'], [fx, 'f']] as const) {
    draw('long', 'side', rect(x, x + aT, y0, U), true);
    bodies.push({ id: 'long', key: 'long-' + k, side: 0, grain: [0, 0, 1], lofts: [slab(rect(x, x + aT, y0, U), -zi, zi)] });
  }
  draw('long', 'front', rect(-zi, zi, y0, U));
  draw('short', 'side', rect(xi, D - xi, y0, U));
  for (const side of [-1, 1] as const) {
    const z = [side * (zo - REVEAL), side * (zo - REVEAL - aT)].sort((p, q) => p - q);
    draw('short', 'front', rect(z[0], z[1], y0, U), true);
    bodies.push({ id: 'short', key: 'short-' + (side < 0 ? 'l' : 'r'), side, grain: [1, 0, 0], lofts: [slab(rect(xi, D - xi, y0, U), z[0], z[1])] });
  }
  add('long', '긴 에이프런', 2, [2 * zi + cut, aW, aT], joinText, 'front', zi * 0.7, (y0 + U) / 2);
  add('short', '짧은 에이프런', 2, [inX + cut, aW, aT], joinText, 'side', D / 2, (y0 + U) / 2);

  /* 가운데 가로대 — 긴 에이프런이 벌어지거나 상판이 처지지 않게 */
  const count = 2 * zi > 1700 ? 2 : 2 * zi > 1000 ? 1 : 0, cw = Math.max(20, Math.min(50, aW - 15)), crossDeep = Math.min(12, Math.floor(aT * 0.55));
  const crossAt = Array.from({ length: count }, (_, i) => -zi + (2 * zi * (i + 1)) / (count + 1));
  crossAt.forEach((z, i) => {
    draw('cross', 'front', rect(z - CROSS_T / 2, z + CROSS_T / 2, U - cw, U), true);
    bodies.push({ id: 'cross', key: 'cross-' + i, side: 0, grain: [1, 0, 0], lofts: [slab(rect(nx + aT, fx, U - cw, U), z - CROSS_T / 2, z + CROSS_T / 2)] });
  });
  if (count) add('cross', '가운데 가로대', count, [fx - nx - aT + (dowel ? 0 : 2 * crossDeep), cw, CROSS_T], dowel ? '양 끝 목심' : `양 끝 장부 ${crossDeep}씩 포함`, 'front', crossAt[0], U - cw * 0.5);

  /* 버팀대 — 짧은 쪽 다리끼리 잇고, 그 가운데를 길게 이음 */
  let strDeep = 0;
  if (hasStretcher(b, use) && canStretch(s, t)) {
    const y = Math.min(150, Math.max(60, Math.round(U * 0.2)), Math.round((U - aW) / 2)), y1 = y - STR_W / 2, y2 = y + STR_W / 2, w1 = thickAt(y1), w2 = thickAt(y2), zc = zo - w1 / 2;
    strDeep = Math.round(w1 * 0.5);
    const side: Pt[] = [{ x: o + w1, y: y1 }, { x: D - o - w1, y: y1 }, { x: D - o - w2, y: y2 }, { x: o + w2, y: y2 }];
    draw('str', 'side', side);
    for (const k of [-1, 1] as const) {
      draw('str', 'front', rect(k * zc - STR_T / 2, k * zc + STR_T / 2, y1, y2), true);
      bodies.push({ id: 'str', key: 'str-' + (k < 0 ? 'l' : 'r'), side: k, grain: [1, 0, 0], lofts: [slab(side, k * zc - STR_T / 2, k * zc + STR_T / 2)] });
    }
    const z = zc - STR_T / 2, mid = rect(D / 2 - STR_T / 2, D / 2 + STR_T / 2, y1, y2);
    draw('mid', 'side', mid, true);
    draw('mid', 'front', rect(-zo + w1, zo - w1, y1, y2));
    bodies.push({ id: 'mid', key: 'mid', side: 0, grain: [0, 0, 1], lofts: [slab(mid, -z, z)] });
    add('str', '짧은 버팀대', 2, [D - 2 * o - 2 * w1 + (dowel ? 0 : 2 * strDeep), STR_W, STR_T], (dowel ? '양 끝 목심' : `양 끝 장부 ${strDeep}씩 포함`) + (taper ? ' · 어깨를 비스듬히 자름' : ''), 'side', D * 0.36, y);
    add('mid', '긴 버팀대', 1, [2 * z + (dowel ? 0 : 24), STR_W, STR_T], dowel ? '양 끝 목심' : '양 끝 장부 12씩 포함', 'front', 0, y);
  }
  return { parts, shapes, bodies, top: s.height, left: 0, right: D, under: U, crossAt, crossDeep, strDeep };
}

/* 상판이 계절에 따라 폭 쪽으로 늘고 주는 길이 — 폭의 1%쯤으로 어림 */
export const swell = (s: Sizes) => Math.max(1, Math.round(s.depth * 0.01));

/* 무릎이 들어갈 높이 — 바닥에서 에이프런 아래까지 */
export const legRoom = (s: Sizes, t: Thick) => s.height - t.topT - t.apronW;

/* 굵기 막대로는 보이지 않는, 함께 봐야 아는 것 */
export function cautions(use: Use, u: User, s: Sizes, t: Thick, b: Build): string[] {
  const out: string[] = [], j: Joint = frameJoint(t, b.frame), str = hasStretcher(b, use) || !canStretch(s, t), room = legRoom(s, t);
  if (u.thighTop && room < u.thighTop) out.push(`에이프런 아래가 ${room}mm라 허벅지(${u.thighTop}mm)가 걸립니다. 에이프런을 좁히거나 상판을 얇게, 또는 높이를 올리세요.`);
  if (b.frame !== 'dowel' && j.deep < 25) out.push(`${b.frame === 'miter' ? '연귀 장부도' : '장부가'} 다리에 ${j.deep}mm만 들어갑니다. 다리를 굵게 하세요.`);
  if (b.frame === 'dowel' && j.deep < 15) out.push(`목심이 다리에 ${j.deep}mm만 들어갑니다. 다리를 굵게 하세요.`);
  if (b.frame === 'dowel' && !str) out.push('목심은 흔들림에 약한 편입니다. 버팀대를 넣어 함께 잡아 주세요.');
  if (use === 'bench' && !str) out.push('대패질을 하면 옆으로 흔들립니다. 버팀대를 넣어 주세요.');
  if (t.apronT > t.leg - 12) out.push('에이프런이 다리만큼 두껍습니다. 다리를 굵게 하거나 에이프런을 얇게 하세요.');
  return out;
}

const KEYS: BuildKey[] = ['topT', 'leg', 'apronW', 'apronT'];
export function readBuild(raw: unknown): Build {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<Build>;
  return {
    own: numbers(v.own, KEYS),
    stretcher: typeof v.stretcher === 'boolean' ? v.stretcher : null,
    shape: pick(v.shape, ['straight', 'taper']),
    frame: pick(v.frame, FRAME_JOINTS.map((j) => j.key)),
    top: pick(v.top, TOP_JOINTS.map((j) => j.key)),
  };
}
