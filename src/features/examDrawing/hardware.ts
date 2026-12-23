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

/* 경첩 — 문과 옆판 사이 1mm 틈에 날개 두 장이 포개지고, 마디는 앞으로 나옴 */
const PIN_X = 18.5, PIN_D = -2, HALF = 19, KNUCKLE = (HALF * 2) / 5;
const HOLES: P2[] = [[10, -13], [5.5, 0], [10, 13]];

function hinge(y: number, twin: boolean): Piece[] {
  const half = (door: boolean): Pick<Piece, 'prisms'>[] => {
    const [lo, hi] = door ? [18.55, 19] : [18, 18.45];
    const mine = [0, 1, 2, 3, 4].filter((i) => (i % 2 === 1) === door).map((i): P2 => [y - HALF + i * KNUCKLE + 0.2, y - HALF + (i + 1) * KNUCKLE - 0.2]);
    return [
      { prisms: [
        { axis: 0, loops: [rect(0.2, y - HALF, 14, y + HALF), ...HOLES.map(([d, dy]) => disc(d, y + dy, 2.3))], lo, hi },
        ...mine.flatMap(([a, b]): Prism[] => [{ axis: 2, loops: [disc(PIN_X, PIN_D, 2)], lo: a, hi: b }, { axis: 0, loops: [rect(PIN_D, a, 0.2, b)], lo, hi }]),
      ] },
      { prisms: HOLES.flatMap(([d, dy]) => screw(0, d, y + dy, door ? 18.55 : 18.45, door ? 1 : -1, 2.3, 0.42, 11)) },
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
  const slot = (x: number): P2[] => rect(x - 1.2, 28.6, x + 1.2, 33.4);
  const mouth = rect(233, 20, 246, 23.6);
  const body = { id: 'catch' as const, away: [0, 0, -50] as P3, grain: -1 };
  const plate = { id: 'catch' as const, away: [0, -200, -70] as P3, grain: -1, shine: 1, quiet: true, on: 'rail' as const, solo: [0, -15, 0] as P3 };
  return [
    { ...body, color: PLASTIC, shine: 0.2, prisms: [
      { axis: 1, loops: [rect(231, 18, 248, 25), mouth], lo: 19.8, hi: 26 }, { axis: 1, loops: [rect(231, 18, 248, 25)], lo: 26, hi: 27.4 },
      { axis: 2, loops: [rect(231, 27.4, 248, 35), slot(235.5), slot(243.5)], lo: 18, hi: 19.8 },
    ] },
    { ...body, color: STEEL, shine: 1, quiet: true, prisms: [20, 22.6].map((y): Prism => ({ axis: 1, loops: [rect(233, y, 246, y + 1)], lo: 19, hi: 26 })) },
    { ...body, color: MAGNET, shine: 0.3, quiet: true, prisms: [{ axis: 1, loops: [rect(233, 21, 246, 22.6)], lo: 19.6, hi: 26 }] },
    { ...body, color: SCREW, shine: 1, quiet: true, prisms: [235.5, 243.5].flatMap((x) => screw(2, x, 31, 21, -1, 2.4, 1.2, 12)) },
    { ...plate, color: STEEL, prisms: [{ axis: 1, loops: [[[233.2, 19.5], [245.8, 19.5], [247, 20.7], [247, 30.3], [245.8, 31.5], [233.2, 31.5], [232, 30.3], [232, 20.7]], disc(239.5, 28.2, 2.4)], lo: 18, hi: 19 }] },
    { ...plate, color: SCREW, prisms: screw(1, 239.5, 28.2, 19, -1, 2.4, 0.9, 11) },
  ];
}

export const hardware = (): Piece[] => [...hinge(120, false), ...hinge(341, true), ...magnetCatch()];
