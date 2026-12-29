import { CATCH_X, HINGE_HALF as HALF, HINGE_Y } from './model.ts';
import type { P2, P3, Piece, Prism } from './solids.ts';

/* 철물 — 나비경첩(1.5인치)과 자석 빠찌링. 도면에는 크기만 있어 모양은 흔한 제품을 본떴습니다.
 * 좌표는 solids.ts 와 같습니다(X 오른쪽, D 뒤, Y 아래, mm) */
const STEEL: P3 = [0.75, 0.77, 0.8], SCREW: P3 = [0.66, 0.68, 0.7], PLASTIC: P3 = [0.9, 0.88, 0.82], MAGNET: P3 = [0.24, 0.24, 0.26];

const rect = (a1: number, b1: number, a2: number, b2: number): P2[] => [[a1, b1], [a2, b1], [a2, b2], [a1, b2]];
const disc = (cx: number, cy: number, r: number): P2[] => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const cross = (x: number, y: number, r: number, w: number): P2[] =>
  ([[-w, -r], [w, -r], [w, -w], [r, -w], [r, w], [w, w], [w, r], [-w, r], [-w, w], [-r, w], [-r, -w], [-w, -w]] as P2[]).map(([a, b]) => [x + a, y + b]);

/** 십자 나사 — face 는 머리가 보이는 면, dir 는 박히는 방향(±1), h 머리 두께, len 전체 길이 */
function screw(axis: 0 | 1 | 2, a: number, b: number, face: number, dir: 1 | -1, r: number, h: number, len: number): Prism[] {
  const part = (loops: P2[][], from: number, to: number): Prism => ({ axis, loops, lo: Math.min(face + dir * from, face + dir * to), hi: Math.max(face + dir * from, face + dir * to) });
  return [part([disc(a, b, r), cross(a, b, r * 0.62, r * 0.14)], 0, h * 0.5), part([disc(a, b, r)], h * 0.5, h), part([disc(a, b, r * 0.42)], h, len - 2), part([disc(a, b, r * 0.2)], len - 2, len)];
}

/* 경첩 — 두께 1 날개를 옆판과 문 세로재에 판 깊이 1 홈에 하나씩 앉히고, 마디는 앞으로 나옴. 문 틈 1 은 그대로 남음 */
export const PIN_X = 18.5, PIN_D = -2; /* 문이 도는 축 */
/** 날개 윤곽(D, Y) — 폭 14, 안쪽 위 · 아래 모서리 5R. from 은 앞쪽 끝. 아래에서 시작해 위로 */
const WIDE = 14, ROUND = 5;
const leafShape = (y: number, from: number): P2[] => {
  const turn = (s: 1 | -1) => Array.from({ length: 11 }, (_, i): P2 => { const a = (i / 10) * (Math.PI / 2); return [WIDE - ROUND + ROUND * Math.sin(a), y + s * (HALF - ROUND + ROUND * Math.cos(a))]; });
  return [[from, y + HALF], ...turn(1), ...turn(-1).reverse(), [from, y - HALF]];
};
/** 경첩 홈 — 깊이, 위아래 자리 [위, 아래] 와 홈 윤곽 */
export const RECESS = { deep: 1, at: HINGE_Y.map((y) => ({ span: [y - HALF, y + HALF] as P2, shape: leafShape(y, 0) })) };
/** 심지를 감싸는 마디 3개 — 위 · 아래는 옆판 날개, 가운데 1개는 문 날개 */
const KNUCKLE = (HALF * 2) / 3;
const HOLES: P2[] = [[8, -10], [8, 10]];

function hinge(y: number, twin: boolean): Piece[] {
  const half = (door: boolean): Pick<Piece, 'prisms'>[] => {
    const [lo, hi] = door ? [19, 20] : [17, 18];
    const mine = [0, 1, 2].filter((i) => (i % 2 === 1) === door).map((i): P2 => [y - HALF + i * KNUCKLE + 0.2, y - HALF + (i + 1) * KNUCKLE - 0.2]);
    return [
      { prisms: [
        { axis: 0, loops: [leafShape(y, 0.2), ...HOLES.map(([d, dy]) => disc(d, y + dy, 2.3))], lo, hi },
        ...mine.flatMap(([a, b]): Prism[] => [{ axis: 2, loops: [disc(PIN_X, PIN_D, 2)], lo: a, hi: b }, { axis: 0, loops: [rect(PIN_D, a, 0.2, b)], lo, hi }]),
      ] },
      { prisms: HOLES.flatMap(([d, dy]) => screw(0, d, y + dy, door ? 19 : 18, door ? 1 : -1, 2.3, 0.9, 11)) },
    ];
  };
  const common = { id: 'hinge' as const, away: [-75, -100, 0] as P3, grain: -1, shine: 1, twin };
  const turn = { x: PIN_X, d: PIN_D, angle: (165 * Math.PI) / 180 };
  const [leaf, screws] = half(false), [doorLeaf, doorScrews] = half(true);
  return [
    { ...common, ...leaf, color: STEEL },
    { ...common, ...screws, color: SCREW, quiet: true },
    { ...common, ...doorLeaf, color: STEEL, turn, quiet: true },
    { ...common, ...doorScrews, color: SCREW, turn, quiet: true },
    { ...common, prisms: [{ axis: 2, loops: [disc(PIN_X, PIN_D, 1.1)], lo: y - HALF - 0.9, hi: y + HALF + 0.9 }], color: SCREW, quiet: true },
  ];
}

/* 자석 빠찌링 — 천판 밑의 본체와, 문 뒤에 붙어 자석에 달라붙는 철판 */
function magnetCatch(): Piece[] {
  const C = CATCH_X;
  const slot = (x: number): P2[] => rect(x - 1.2, 28.6, x + 1.2, 33.4);
  const mouth = rect(C + 2, 20, C + 15, 23.6);
  const body = { id: 'catch' as const, away: [0, 0, -50] as P3, grain: -1 };
  const plate = { id: 'catch' as const, away: [0, -200, -70] as P3, grain: -1, shine: 1, quiet: true, swing: true, on: 'rail' as const, solo: [0, -15, 0] as P3 };
  return [
    { ...body, color: PLASTIC, shine: 0.2, prisms: [
      { axis: 1, loops: [rect(C, 18, C + 17, 25), mouth], lo: 19.8, hi: 26 }, { axis: 1, loops: [rect(C, 18, C + 17, 25)], lo: 26, hi: 27.4 },
      { axis: 2, loops: [rect(C, 27.4, C + 17, 35), slot(C + 4.5), slot(C + 12.5)], lo: 18, hi: 19.8 },
    ] },
    { ...body, color: STEEL, shine: 1, quiet: true, prisms: [20, 22.6].map((y): Prism => ({ axis: 1, loops: [rect(C + 2, y, C + 15, y + 1)], lo: 19, hi: 26 })) },
    { ...body, color: MAGNET, shine: 0.3, quiet: true, prisms: [{ axis: 1, loops: [rect(C + 2, 21, C + 15, 22.6)], lo: 19.6, hi: 26 }] },
    { ...body, color: SCREW, shine: 1, quiet: true, prisms: [C + 4.5, C + 12.5].flatMap((x) => screw(2, x, 31, 21, -1, 2.4, 1.2, 12)) },
    { ...plate, color: STEEL, prisms: [{ axis: 1, loops: [[[C + 2.2, 19.5], [C + 14.8, 19.5], [C + 16, 20.7], [C + 16, 30.3], [C + 14.8, 31.5], [C + 2.2, 31.5], [C + 1, 30.3], [C + 1, 20.7]], disc(C + 8.5, 28.2, 2.4)], lo: 18, hi: 19 }] },
    { ...plate, color: SCREW, prisms: screw(1, C + 8.5, 28.2, 19, -1, 2.4, 0.9, 11) },
  ];
}

/* 손잡이 — 원본 측면도의 옆모습: 문에 닿는 쪽이 조금 넓고, 가운데가 잘록하고, 끝이 Ø25 로 벌어짐. [D, 반지름] */
const KNOB_X = 283.5, KNOB_Y = 229.5;
const curve = (a: P2, c: P2, b: P2, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
export const knob = (): Piece => ({
  id: 'knob', prisms: [], swing: true, away: [70, -260, 0], color: [0.6, 0.36, 0.2], grain: -1,
  lathe: { x: KNOB_X, y: KNOB_Y, side: [[0, 0], ...curve([0, 10.3], [-5.2, 6.6], [-11.2, 12.4], 14), ...curve([-12.4, 12.5], [-15, 12.5], [-15, 9.8], 8), [-15, 0]] },
});

/* 손잡이 피스 — 문 뒤에서 세로재를 지나 손잡이에 박히는 둥근머리 피스(원본 측면도 · 평면도의 모양) */
function knobScrew(): Piece[] {
  const x = KNOB_X, y = KNOB_Y, R = 4.2, H = 3.8, flat = 1.9, end = Math.acos(flat / R), top = 18 + H * Math.sin(end);
  const at = (r: number, lo: number, hi: number, extra: P2[][] = []): Prism => ({ axis: 1, loops: [disc(x, y, r), ...extra], lo, hi });
  const dome = Array.from({ length: 11 }, (_, i): P2 => { const a = (end * i) / 10; return [18 + H * Math.sin(a), R * Math.cos(a)]; });
  const common = { id: 'knob' as const, swing: true, quiet: true, away: [70, -130, 0] as P3, solo: [0, 16, 0] as P3, color: SCREW, grain: -1, shine: 1 };
  return [
    { ...common, prisms: [], lathe: { x, y, side: [[18, 0], ...dome, [top, 0]] } },
    { ...common, prisms: [at(flat, top, top + 0.35, [cross(x, y, 1.45, 0.4)]), at(2.25, -3.6, 18), at(1.2, -5.3, -3.6)] },
  ];
}

export const hardware = (): Piece[] => [...knobScrew(), ...hinge(HINGE_Y[0], false), ...hinge(HINGE_Y[1], true), ...magnetCatch()];
