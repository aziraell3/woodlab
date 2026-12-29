import { hardware, knob, PIN_D, PIN_X, RECESS } from './hardware.ts';
import { DT_IN, DT_OUT, type DoorType, type PartId } from './model.ts';

/* 소형수납장 3D 모형 — 부재마다 이음(주먹장 · 사개 · 장부 · 홈)까지 실제 모양으로 만듭니다.
 * 좌표(mm): X 왼쪽→오른쪽, D 앞→뒤, Y 위→아래. 화면으로 넘길 때 (x, 위, 앞) 으로 바꿉니다.
 * 부재 = 단면(바깥 윤곽 + 구멍)을 한 축으로 밀어낸 기둥 여러 개의 합 */
export type P2 = [number, number];
export type P3 = [number, number, number];
export interface Prism { axis: 0 | 1 | 2; loops: P2[][]; lo: number; hi: number } /* 축 0=X(단면 D,Y) 1=D(단면 X,Y) 2=Y(단면 X,D) */

export type PieceId = Exclude<PartId, 'sides'> | 'sideL' | 'sideR';
/** 철물에만 쓰는 것 */
interface Extra {
  /** 쇠의 반짝임 0~1. 있으면 모서리 선도 회색 */
  shine?: number;
  /** 이름표를 달지 않는 딸린 조각 */
  quiet?: boolean;
  /** 똑같은 것이 또 있어, 그 부품만 볼 때는 숨김 */
  twin?: boolean;
  /** 이 부재에 붙어 있어, 그 부재를 숨기면 같이 숨김 */
  on?: PieceId;
}
export interface Piece extends Extra {
  id: PieceId;
  prisms: Prism[];
  /** 벌려 보기에서 옮길 거리 (X, D, Y) */
  away: P3;
  color: P3;
  /** 나뭇결 방향(화면 축 0 x · 1 위 · 2 앞), 없으면 -1 */
  grain: number;
  /** 벌리거나 그 부품만 볼 때 세로축 (x, d) 둘레로 펼치는 각 */
  turn?: { x: number; d: number; angle: number };
  /** 문을 열 때 경첩 핀 둘레로 함께 도는 조각 */
  swing?: boolean;
  /** 앞뒤 축 둘레로 돌려 깎은 모양 — 가운데 (x, y), 옆모습 [D, 반지름] 을 차례로 */
  lathe?: { x: number; y: number; side: P2[] };
  /** 그 부품만 볼 때 더 떼어 놓을 거리 (X, D, Y) */
  solo?: P3;
}
export interface Mesh extends Extra { id: PieceId; tris: Float32Array; lines: Float32Array; box: [P3, P3]; away: P3; color: P3; grain: number; turn?: { x: number; z: number; angle: number }; /** 경첩 핀 자리와, 벌려 보기에서 문 전체가 앞으로 나오는 거리 */ swing?: { x: number; z: number; out: number }; solo?: P3 }

const rect = (a1: number, b1: number, a2: number, b2: number): P2[] => [[a1, b1], [a2, b1], [a2, b2], [a1, b2]];
const box = (x1: number, x2: number, d1: number, d2: number, y1: number, y2: number): Prism => ({ axis: 1, loops: [rect(x1, y1, x2, y2)], lo: d1, hi: d2 });
const arc = (cx: number, cy: number, r: number, from: number, to: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const disc = (cx: number, cy: number, r: number) => arc(cx, cy, r, 0, Math.PI * 2, 24).slice(0, -1);

const FINGERS: P2[] = [[18, 50], [82, 114], [146, 178], [210, 242]]; /* 왼쪽 사개에서 옆판이 차지하는 자리 */
const PINS = [0, 2, 4, 6];                                          /* 오른쪽 주먹장에서 옆판이 차지하는 자리 */
const TENON: P2[] = [[25, 65], [195, 235]];
const DOWEL_D = [58, 215];

function topOutline(): P2[] {
  const out: P2[] = [[0, 0], [320, 0]];
  for (const i of PINS) out.push([320, DT_OUT[i]], [302, DT_IN[i]], [302, DT_IN[i + 1]], [320, DT_OUT[i + 1]]);
  out.push([320, 260], [0, 260]);
  for (const [a, b] of [...FINGERS].reverse()) out.push([0, b], [18, b], [18, a], [0, a]);
  return out;
}

function sidePrisms(right: boolean): Prism[] {
  const q = Math.PI / 2, mid = Math.asin(0.5); /* R30 두 호가 가운데(위로 15)에서 만나는 각 */
  const outline: P2[] = [[0, 18], [260, 18], [260, 450], ...arc(210, 450, 15, 0, -q, 10), ...arc(155.98, 405, 30, q, Math.PI - mid, 10), ...arc(104.02, 405, 30, mid, q, 10), ...arc(50, 450, 15, -q, -2 * q, 10), [0, 450]];
  const mortise = TENON.map(([a, b]) => rect(a, 382, b, 400));
  const holes = DOWEL_D.map((d) => disc(d, 214, 4));
  const groove = rect(245, 18, 250, 387);
  /* 왼쪽 옆판 안쪽 면: 경첩 날개가 앉는 홈 */
  const cutOut: P2[] = right ? outline : [...outline, ...[...RECESS.at].reverse().flatMap((r) => r.shape)];
  const layer = (a: number, b: number, loops: P2[][]): Prism => ({ axis: 0, loops, lo: right ? 320 - b : a, hi: right ? 320 - a : b });
  return [
    layer(0, 9, [outline, ...mortise]), layer(9, 13, [outline, ...mortise, ...holes]), layer(13, 18 - RECESS.deep, [outline, ...mortise, ...holes, groove]), layer(18 - RECESS.deep, 18, [cutOut, ...mortise, ...holes, groove]),
    ...(right
      ? PINS.map((i): Prism => ({ axis: 2, loops: [[[302, DT_IN[i]], [320, DT_OUT[i]], [320, DT_OUT[i + 1]], [302, DT_IN[i + 1]]]], lo: 0, hi: 18 }))
      : FINGERS.map(([a, b]): Prism => ({ axis: 2, loops: [rect(0, a, 18, b)], lo: 0, hi: 18 }))),
  ];
}

/* 문틀 — 두께 18을 6씩 세 겹으로. 겉 두 겹은 앞에서 보이는 모양, 가운데 겹은 장부와 알판 홈 */
function frame(type: DoorType, stile: boolean, far: boolean): Prism[] {
  const miter = type === '가' || type === '나', stileTenon = type === '가' || type === '다';
  let face: P2[], core: P2[];
  if (stile) {
    face = miter ? [[19, 19], [54, 54], [54, 405], [19, 440]] : type === '다' ? rect(19, 54, 54, 405) : rect(19, 19, 54, 440);
    core = stileTenon ? [[19, 19], [54, 19], [54, 48], [48, 48], [48, 411], [54, 411], [54, 440], [19, 440]] : rect(19, 54, 48, 405);
    if (far) [face, core] = [face, core].map((l) => l.map(([x, y]): P2 => [320 - x, y])) as [P2[], P2[]];
  } else {
    face = miter ? [[19, 19], [301, 19], [266, 54], [54, 54]] : type === '다' ? rect(19, 19, 301, 54) : rect(54, 19, 266, 54);
    core = stileTenon ? rect(54, 19, 266, 48) : [[19, 19], [301, 19], [301, 54], [272, 54], [272, 48], [48, 48], [48, 54], [19, 54]];
    if (far) [face, core] = [face, core].map((l) => l.map(([x, y]): P2 => [x, 459 - y])) as [P2[], P2[]];
  }
  /* 왼쪽 세로재의 바깥 옆면: 경첩 자리를 깊이 1 비우고, 날개 모양만 뺀 얇은 겹으로 다시 채움 */
  const hinged = stile && !far;
  const cutOut = (l: P2[]): P2[] => (hinged ? [...l, ...[...RECESS.at].reverse().flatMap(({ span: [a, b] }): P2[] => [[19, b], [19 + RECESS.deep, b], [19 + RECESS.deep, a], [19, a]])] : l);
  const layer = (l: P2[], lo: number, hi: number): Prism => ({ axis: 1, loops: [l], lo, hi });
  const skin = hinged ? RECESS.at.map(({ span: [a, b], shape }): Prism => ({ axis: 0, loops: [[[18, a], [18, b], ...shape.slice(1, -1)]], lo: 19, hi: 19 + RECESS.deep })) : [];
  return [layer(cutOut(face), 0, 6), layer(cutOut(core), 6, 12), layer(cutOut(face), 12, 18), ...skin];
}

export function buildPieces(type: DoorType): Piece[] {
  const T = topOutline();
  const bottom: P2[] = [[18, 18], [302, 18], ...TENON.flatMap(([a, b]): P2[] => [[302, a], [320, a], [320, b], [302, b]]), [302, 260], [18, 260],
    ...[...TENON].reverse().flatMap(([a, b]): P2[] => [[18, b], [0, b], [0, a], [18, a]])];
  const steel: P3 = [0.5, 0.58, 0.64];
  const dowel = (d: number, right: boolean): Prism[] => ([[4, 9, 18], [5, 18, 28]] as P3[]).map(([r, a, b]) => ({ axis: 0, loops: [disc(d, 214, r)], lo: right ? 320 - b : a, hi: right ? 320 - a : b }));
  return [
    { id: 'top', prisms: [{ axis: 2, loops: [T], lo: 0, hi: 13 }, { axis: 2, loops: [T, rect(13, 245, 307, 250)], lo: 13, hi: 18 }], away: [0, 0, -120], color: [0.93, 0.78, 0.59], grain: 0 },
    { id: 'sideL', prisms: sidePrisms(false), away: [-150, 0, 0], color: [0.83, 0.63, 0.43], grain: 1 },
    { id: 'sideR', prisms: sidePrisms(true), away: [150, 0, 0], color: [0.83, 0.63, 0.43], grain: 1 },
    { id: 'bottom', prisms: [{ axis: 2, loops: [bottom, rect(18, 245, 302, 250)], lo: 382, hi: 387 }, { axis: 2, loops: [bottom], lo: 387, hi: 400 }], away: [0, 0, 0], color: [0.93, 0.78, 0.59], grain: 0 },
    { id: 'shelf', prisms: [box(18, 302, 28, 245, 191, 209)], away: [0, 0, 0], color: [0.96, 0.86, 0.7], grain: 0 },
    { id: 'back', prisms: [box(13, 307, 245, 250, 13, 387)], away: [0, 170, 0], color: [0.88, 0.81, 0.66], grain: 1 },
    { id: 'stile', prisms: frame(type, true, false), swing: true, away: [-70, -200, 0], color: [0.74, 0.5, 0.31], grain: 1 },
    { id: 'stile', prisms: frame(type, true, true), swing: true, away: [70, -200, 0], color: [0.74, 0.5, 0.31], grain: 1 },
    { id: 'rail', prisms: frame(type, false, false), swing: true, away: [0, -200, -70], color: [0.87, 0.65, 0.43], grain: 0 },
    { id: 'rail', prisms: frame(type, false, true), swing: true, away: [0, -200, 70], color: [0.87, 0.65, 0.43], grain: 0 },
    { id: 'panel', prisms: [box(48, 272, 6, 12, 48, 411)], swing: true, away: [0, -200, 0], color: [0.8, 0.73, 0.62], grain: -1 },
    ...[false, true].map((r): Piece => ({ id: 'dowel', prisms: DOWEL_D.flatMap((d) => dowel(d, r)), away: [r ? 75 : -75, 0, 0], color: steel, grain: -1 })),
    knob(),
    ...hardware(),
  ];
}

/* ── 안팎 판정과 면 · 모서리 ── */
const flat = (axis: number, p: P3): [number, number, number] => (axis === 0 ? [p[1], p[2], p[0]] : axis === 1 ? [p[0], p[2], p[1]] : [p[0], p[1], p[2]]);
const solid = (axis: number, a: number, b: number, t: number): P3 => (axis === 0 ? [t, a, b] : axis === 1 ? [a, t, b] : [a, b, t]);

export function inside(piece: Piece, p: P3): boolean {
  if (piece.lathe) {
    const { x, y, side } = piece.lathe, r = Math.hypot(p[0] - x, p[2] - y);
    if (side.some(([d1, r1], i) => { const [d2, r2] = side[i + 1] ?? [d1, r1]; return d1 !== d2 && (p[1] - d1) * (p[1] - d2) <= 0 && r <= r1 + ((r2 - r1) * (p[1] - d1)) / (d2 - d1); })) return true;
  }
  return piece.prisms.some((s) => {
    const [a, b, t] = flat(s.axis, p);
    if (t < s.lo || t > s.hi) return false;
    let odd = false;
    for (const l of s.loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
      if (l[i][1] > b !== l[j][1] > b && a < ((l[j][0] - l[i][0]) * (b - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) odd = !odd;
    }
    return odd;
  });
}

/* 단면을 꼭짓점 높이마다 띠로 잘라 사다리꼴로 나눕니다(구멍이 있어도 됨) */
function bands(loops: P2[][]): P2[][] {
  const cuts = [...new Set(loops.flat().map((p) => +p[1].toFixed(6)))].sort((x, y) => x - y);
  const out: P2[][] = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const lo = cuts[k], hi = cuts[k + 1], mid = (lo + hi) / 2;
    if (hi - lo < 1e-5) continue;
    const hit: { m: number; a: number; b: number }[] = [];
    for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
      const [x1, y1] = l[i], [x2, y2] = l[j];
      if (y1 > mid === y2 > mid) continue;
      const at = (y: number) => x1 + ((x2 - x1) * (y - y1)) / (y2 - y1);
      hit.push({ m: at(mid), a: at(lo), b: at(hi) });
    }
    hit.sort((x, y) => x.m - y.m);
    for (let i = 0; i + 1 < hit.length; i += 2) out.push([[hit[i].a, lo], [hit[i + 1].a, lo], [hit[i + 1].b, hi], [hit[i].b, hi]]);
  }
  return out;
}

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** 도면 좌표 (X, D, Y) → 화면 좌표 (오른쪽, 위, 앞), 가운데가 원점 */
const world = ([x, d, y]: P3): P3 => [x - 160, 225 - y, 130 - d];
export const worldAway = ([x, d, y]: P3): P3 => [x, -y, -d];

export function meshOf(piece: Piece): Mesh {
  const tris: number[] = [], lines: number[] = [], corners: P3[] = [];
  const edges = new Map<string, [P3, P3]>();
  const key = (p: P3) => p.map((v) => v.toFixed(3)).join();
  const edge = (a: P3, b: P3) => { const k = [key(a), key(b)].sort(); if (k[0] !== k[1]) edges.set(k.join('|'), [a, b]); };
  const face = (pts: P3[], n: P3 | P3[]) => {
    const w = pts.map(world), m = pts.map((_, i) => worldAway((Array.isArray(n[0]) ? n[i] : n) as P3));
    for (let i = 1; i + 1 < w.length; i++) for (const j of [0, i, i + 1]) tris.push(...w[j], ...m[j]);
  };
  for (const s of piece.prisms) {
    const zero = solid(s.axis, 0, 0, 0), up = sub(solid(s.axis, 0, 0, 1), zero);
    for (const q of bands(s.loops)) {
      face(q.map(([a, b]) => solid(s.axis, a, b, s.lo)), [-up[0], -up[1], -up[2]]);
      face(q.map(([a, b]) => solid(s.axis, a, b, s.hi)), up);
    }
    for (const l of s.loops) {
      const area = l.reduce((sum, [a, b], i) => { const [c, d] = l[(i + 1) % l.length]; return sum + a * d - c * b; }, 0);
      const side = l.map(([a, b], i): P2 => { const [c, d] = l[(i + 1) % l.length], n = (Math.hypot(c - a, d - b) || 1) * Math.sign(area); return [(d - b) / n, (a - c) / n]; });
      /* 곡선 마디에서는 이웃 면과 방향을 섞어 매끈하게 */
      const blend = (i: number, j: number): P2 => { const [a, b] = side[i], [c, d] = side[(j + l.length) % l.length]; return a * c + b * d > 0.93 ? [(a + c) / 2, (b + d) / 2] : [a, b]; };
      l.forEach(([a1, b1], i) => {
      const [a2, b2] = l[(i + 1) % l.length];
      const len = Math.hypot(a2 - a1, b2 - b1);
      if (len < 1e-6) return;
      const p = [solid(s.axis, a1, b1, s.lo), solid(s.axis, a2, b2, s.lo), solid(s.axis, a2, b2, s.hi), solid(s.axis, a1, b1, s.hi)];
      const [na, nb] = side[i];
      const flip = inside({ ...piece, prisms: [s] }, solid(s.axis, (a1 + a2) / 2 + na * 0.02, (b1 + b2) / 2 + nb * 0.02, (s.lo + s.hi) / 2)) ? -1 : 1;
      const [n1, n2] = [blend(i, i - 1), blend(i, i + 1)].map(([a, b]) => solid(s.axis, a * flip, b * flip, 0));
      face(p, [n1, n2, n2, n1]);
      corners.push(p[0], p[3]);
      edge(p[0], p[1]); edge(p[3], p[2]); edge(p[0], p[3]);
      });
    }
  }
  if (piece.lathe) {
    const { x, y, side } = piece.lathe, N = 48, way = Math.sign(side[side.length - 1][0] - side[0][0]);
    /* 마디마다 바깥 방향 [축, 반지름]. 완만한 이웃과는 섞어 매끈하게, 꺾인 곳은 선으로 */
    const out = side.slice(1).map(([d, r], i): P2 => { const [e, q] = side[i], l = Math.hypot(d - e, r - q) || 1; return [(-(r - q) * way) / l, ((d - e) * way) / l]; });
    const soft = (i: number, j: number): P2 => { const a = out[i], b = out[j]; return b && a[0] * b[0] + a[1] * b[1] > 0.8 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a; };
    const spin = (k: number, d: number, r: number, cx = x, cy = y): P3 => { const t = (k / N) * Math.PI * 2; return [cx + r * Math.cos(t), d, cy + r * Math.sin(t)]; };
    for (let i = 0; i + 1 < side.length; i++) {
      const [d1, r1] = side[i], [d2, r2] = side[i + 1], a = soft(i, i - 1), b = soft(i, i + 1);
      const sharp = i > 0 && out[i][0] * out[i - 1][0] + out[i][1] * out[i - 1][1] < 0.8;
      for (let k = 0; k < N; k++) {
        face([spin(k, d1, r1), spin(k + 1, d1, r1), spin(k + 1, d2, r2), spin(k, d2, r2)], [spin(k, a[0], a[1], 0, 0), spin(k + 1, a[0], a[1], 0, 0), spin(k + 1, b[0], b[1], 0, 0), spin(k, b[0], b[1], 0, 0)]);
        corners.push(spin(k, d1, r1));
        if (sharp) lines.push(...world(spin(k, d1, r1)), ...world(spin(k + 1, d1, r1)));
      }
    }
    corners.push([x, side[side.length - 1][0], y]);
  }
  /* 겹과 겹 사이의 이은 자리나 곡선의 마디는 모서리가 아니므로, 둘레를 찍어 보고 꺾인 곳만 선으로 남깁니다 */
  for (const [a, b] of edges.values()) {
    const dir = unit(sub(b, a)), len = Math.hypot(...sub(b, a));
    const u = unit(cross(dir, Math.abs(dir[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(dir, u);
    const stops = [0, len];
    for (const c of corners) {
      const r = sub(c, a), t = r[0] * dir[0] + r[1] * dir[1] + r[2] * dir[2];
      if (t > 0.01 && t < len - 0.01 && Math.hypot(...cross(r, dir)) < 0.01) stops.push(t);
    }
    stops.sort((x, y) => x - y);
    for (let i = 0; i + 1 < stops.length; i++) {
      if (stops[i + 1] - stops[i] < 0.01) continue;
      const m = (stops[i] + stops[i + 1]) / 2;
      let hit = 0;
      for (let k = 0; k < 48; k++) {
        const w = ((k + 0.37) / 48) * Math.PI * 2, c = Math.cos(w) * 0.04, d = Math.sin(w) * 0.04;
        if (inside(piece, [0, 1, 2].map((j) => a[j] + dir[j] * m + u[j] * c + v[j] * d) as P3)) hit++;
      }
      if (hit === 0 || hit === 48 || Math.abs(hit / 48 - 0.5) < 0.06) continue;
      for (const t of [stops[i], stops[i + 1]]) lines.push(...world([0, 1, 2].map((j) => a[j] + dir[j] * t) as P3));
    }
  }
  const lo: P3 = [Infinity, Infinity, Infinity], hi: P3 = [-Infinity, -Infinity, -Infinity];
  for (const c of corners.map(world)) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], c[j]); hi[j] = Math.max(hi[j], c[j]); }
  return { id: piece.id, tris: new Float32Array(tris), lines: new Float32Array(lines), box: [lo, hi], away: worldAway(piece.away), color: piece.color, grain: piece.grain,
    shine: piece.shine, quiet: piece.quiet, twin: piece.twin, on: piece.on, turn: piece.turn && { x: piece.turn.x - 160, z: 130 - piece.turn.d, angle: piece.turn.angle },
    swing: piece.swing ? { x: PIN_X - 160, z: 130 - PIN_D, out: 200 } : undefined, solo: piece.solo && worldAway(piece.solo) };
}
