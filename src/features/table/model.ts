/* 나만의 테이블 — 앉는(서는) 사람의 몸에서 테이블 치수를 끌어내는 계산. 단위 mm.
 *
 * 앉아 쓰는 테이블은 「의자」의 추천 치수로 앉은 사람을 기준으로 합니다. 비율은 어림값이고, 직접 잰 값이 있으면 그 값을 씁니다.
 * 추천값과 맞는 범위는 specs() 한 곳에서만 정합니다. */
import { bodyOf as chairBody, CHAIR_KIND, sideGeometry, sizesOf as chairSizesOf, specs as chairSpecs, SHOE, type Body, type Idea as ChairIdea, type Sizes as ChairSizes } from '../chair/model.ts';
import { MOODS, num, numbers, pick, readNotes, round, strokes, text, type Notes, type Pt, type Spec, type Stroke, type View } from '../sim/kit.ts';
import type { SimKind } from '../sim/works.ts';
import { readBuild, type Build } from './structure.ts';

export type Use = 'dining' | 'desk' | 'sofa' | 'bench';
export type SizeKey = 'height' | 'width' | 'depth' | 'over';
export type Sizes = Record<SizeKey, number>;
export type MeasureKey = 'pop' | 'elbow' | 'stand';

export const USES: { key: Use; name: string; what: string }[] = [
  { key: 'dining', name: '식탁', what: '마주 앉아 함께 먹기' },
  { key: 'desk', name: '책상', what: '혼자 앉아 쓰고 읽기' },
  { key: 'sofa', name: '소파 테이블', what: '소파 앞에 낮게 두기' },
  { key: 'bench', name: '작업대', what: '서서 톱질 · 대패질하기' },
];
export const PEOPLE = [2, 4, 6, 8];

const FIELDS: Record<MeasureKey, { name: string; how: string; min: number; max: number }> = {
  pop: { name: '오금 높이', how: '바닥에서 무릎 뒤 접히는 곳까지', min: 180, max: 600 },
  elbow: { name: '앉은 팔꿈치 높이', how: '앉은 면에서 굽힌 팔꿈치 아래까지', min: 100, max: 400 },
  stand: { name: '선 팔꿈치 높이', how: '바닥에서 굽힌 팔꿈치 아래까지', min: 500, max: 1400 },
};
/* 쓰임에 따라 치수에 들어가는 것만 물어봄 */
export const fieldsOf = (use: Use) => (use === 'bench' ? ['stand'] : use === 'sofa' ? ['pop'] : ['pop', 'elbow']).map((k) => ({ key: k as MeasureKey, ...FIELDS[k as MeasureKey] }));

export interface Idea {
  name: string;
  use: Use;
  /** 식탁에 앉는 사람 수 */
  people: number;
  moods: string[];
  memo: string;
  /** 쓰는 사람의 키(mm) */
  height: number;
  measured: Partial<Record<MeasureKey, number>>;
}
export interface Table {
  idea: Idea;
  sketch: Record<View, Stroke[]>;
  /** 내가 고친 치수만. 없으면 추천값 */
  sizes: Partial<Sizes>;
  build: Build;
  notes: Notes;
}

/* ── 쓰는 사람 ── */
export interface User {
  body: Body;
  /** 앉은 의자. 서서 쓰면 null */
  chair: { idea: ChairIdea; sizes: ChairSizes } | null;
  /** 앉은 팔꿈치(앉은 면에서) · 선 팔꿈치(바닥에서) */
  elbow: number;
  stand: number;
  /** 넓적다리 윗면의 높이. 다리가 상판 밑으로 들어가지 않으면 0 */
  thighTop: number;
}
export function userOf(idea: Idea, guessOnly = false): User {
  const H = idea.height, m = guessOnly ? {} : idea.measured;
  const base = CHAIR_KIND.read({}).idea;
  const sit: ChairIdea = { ...base, height: H, use: idea.use === 'sofa' ? 'lounge' : idea.use === 'desk' ? 'work' : 'dining', measured: { pop: m.pop, elbow: m.elbow } };
  const body = chairBody(sit), sizes = chairSizesOf(chairSpecs(sit), {});
  const knees = idea.use === 'dining' || idea.use === 'desk';
  return { body, chair: idea.use === 'bench' ? null : { idea: sit, sizes }, elbow: body.elbow, stand: m.stand ?? round(H * 0.63, 5), thighTop: knees ? Math.round(sizes.seatH + 0.085 * H) : 0 };
}
export const guessOf = (idea: Idea): Record<MeasureKey, number> => { const u = userOf(idea, true); return { pop: u.body.pop, elbow: u.elbow, stand: u.stand }; };

/* 식탁에서 한 사람이 쓰는 폭 */
export const SEAT_ROOM = 600;
export const perSide = (idea: Idea) => (idea.use === 'dining' ? Math.ceil(idea.people / 2) : 1);

export function specs(idea: Idea): Spec<SizeKey>[] {
  const u = userOf(idea), use = idea.use, H = idea.height, n = perSide(idea), seat = u.chair?.sizes.seatH ?? 0;
  const mm = (key: SizeKey, name: string, why: string, rec: number, down: number, up: number, min: number, max: number, low: string, high: string): Spec<SizeKey> => {
    const r = round(rec, 5);
    return { key, name, why, unit: 'mm', step: 5, rec: r, lo: r - down, hi: r + up, min: Math.min(min, r - down - 40), max: Math.max(max, r + up + 60), low, high };
  };
  const height = {
    dining: () => mm('height', '높이', `앉는 높이 ${seat} + 팔꿈치 ${u.elbow} + 35`, seat + u.elbow + 35, 20, 25, 400, 900, '허벅지가 끼고 등을 굽히게 됩니다', '어깨가 들려 팔이 불편합니다'),
    desk: () => mm('height', '높이', `앉는 높이 ${seat} + 팔꿈치 ${u.elbow} + 20`, seat + u.elbow + 20, 20, 20, 400, 900, '허벅지가 끼고 고개를 숙이게 됩니다', '어깨가 들려 금방 뭉칩니다'),
    sofa: () => mm('height', '높이', '소파의 앉는 높이만큼', seat, 50, 50, 200, 600, '잔을 놓을 때 허리를 많이 굽힙니다', '소파에 앉은 눈앞을 가립니다'),
    bench: () => mm('height', '높이', `선 팔꿈치 ${u.stand} − 키의 11%`, u.stand - H * 0.11, 50, 50, 400, 1200, '허리를 굽히고 일하게 됩니다', '대패를 몸무게로 누르지 못합니다'),
  }[use]();
  const width = {
    dining: () => mm('width', '길이', `한 사람에 ${SEAT_ROOM} × ${n}명 + 다리 자리 100`, SEAT_ROOM * n + 100, 100, 300, 600, 3000, '옆 사람과 팔꿈치가 부딪칩니다', '멀어서 이야기하기 어렵습니다'),
    desk: () => mm('width', '길이', '화면과 책을 나란히', 1200, 200, 400, 700, 2200, '책을 펴면 자리가 모자랍니다', '양 끝에 손이 닿지 않습니다'),
    sofa: () => mm('width', '길이', '소파 길이의 절반에서 2/3', 1100, 200, 200, 400, 1800, '소파 끝자리에서 손이 닿지 않습니다', '지나다닐 길이 좁아집니다'),
    bench: () => mm('width', '길이', '긴 판재를 올려놓을 만큼', 1500, 300, 500, 800, 2600, '긴 부재가 밖으로 처집니다', '무거워 옮기기 어렵습니다'),
  }[use]();
  const reach = H * 0.4;
  const depth = {
    dining: () => mm('depth', '폭', '마주 앉은 두 사람의 그릇 + 가운데 접시', 800, 50, 100, 500, 1200, '가운데 접시를 놓을 자리가 없습니다', '가운데 음식에 손이 닿지 않습니다'),
    desk: () => mm('depth', '폭', '눈에서 화면까지 500 넘게', 700, 100, 100, 400, 1000, '화면이 눈에 너무 가깝습니다', '안쪽에 손이 닿지 않습니다'),
    sofa: () => mm('depth', '폭', '잔과 책을 함께 놓을 만큼', 550, 100, 100, 300, 900, '큰 접시가 밖으로 나옵니다', '지나다닐 길이 좁아집니다'),
    bench: () => mm('depth', '폭', '팔을 뻗어 닿는 거리 (키의 40%)', reach, 100, 80, 400, 1000, '판재를 올리면 흔들립니다', '건너편에 손이 닿지 않습니다'),
  }[use]();
  const [o, lo, hi] = { dining: [50, 20, 120], desk: [20, 0, 80], sofa: [20, 0, 80], bench: [70, 40, 120] }[use];
  const over: Spec<SizeKey> = {
    key: 'over', name: '상판 내밀기', why: use === 'bench' ? '클램프를 물릴 턱' : '다리 바깥으로 나온 길이', unit: 'mm', step: 5, rec: o, lo, hi, min: 0, max: 200,
    low: use === 'bench' ? '클램프를 물릴 자리가 모자랍니다' : '상판과 다리가 붙어 무거워 보입니다', high: '끝을 누르면 기울 수 있습니다',
  };
  return [height, width, depth, over];
}

export function sizesOf(list: Spec<SizeKey>[], own: Partial<Sizes>): Sizes {
  const out: Sizes = { height: 0, width: 0, depth: 0, over: 0 };
  for (const s of list) out[s.key] = Math.min(s.max, Math.max(s.min, own[s.key] ?? s.rec));
  return out;
}

/* ── 그림 속 사람의 자리 ── 테이블 앞 모서리가 x = 0. at 은 사람 그림을 옮기는 거리 */
export function placeUser(idea: Idea, s: Sizes) {
  const u = userOf(idea), H = idea.height;
  if (!u.chair) {
    const up = (y: number): Pt => ({ x: 0, y }), shoulder = up(0.82 * H), upper = 0.172 * H, fore = 0.2 * H;
    const surface = s.height + 0.022 * H, elbow = { x: 0.01 * H, y: Math.max(surface, shoulder.y - upper) };
    const drop = Math.min(fore * 0.9, elbow.y - surface), hand = { x: elbow.x + Math.sqrt(fore * fore - drop * drop), y: elbow.y - drop };
    const pose = { hip: up(0.52 * H), knee: up(0.285 * H), ankle: up(SHOE + 0.035 * H), shoulder, head: up(0.948 * H), elbow, hand, sole: 0 };
    return { ...u, pose, chairSizes: CHAIR0, at: -(0.062 * H + 40), top: H + SHOE, back: -0.07 * H };
  }
  const c = u.chair.sizes, low = idea.use === 'sofa';
  /* 팔꿈치를 상판 위에 — 의자의 팔걸이 높이를 빌려 씀 */
  const chairSizes = low ? c : { ...c, armH: Math.max(1, s.height - c.seatH) };
  const g = sideGeometry(u.body, chairSizes);
  const at = low ? -(g.knee.x + 0.036 * H + 300) : -(g.shoulder.x + 0.06 * H + 40);
  return { ...u, pose: undefined, chairSizes, at, top: g.headTop, back: Math.min(g.backTop.x - 60, g.shoulder.x - 0.07 * H) };
}
const CHAIR0: ChairSizes = { seatH: 0, seatD: 0, seatW: 0, slope: 0, backH: 0, backAngle: 90, armH: 0 };

function readTable(raw: unknown): Table {
  const v = (raw && typeof raw === 'object' ? raw : {}) as { idea?: Partial<Idea>; sketch?: Partial<Table['sketch']>; sizes?: unknown; build?: unknown; notes?: unknown };
  const i = v.idea ?? {};
  return {
    idea: {
      name: text(i.name),
      use: pick(i.use, USES.map((u) => u.key)),
      people: PEOPLE.includes(i.people as number) ? i.people! : 4,
      moods: Array.isArray(i.moods) ? i.moods.filter((m) => MOODS.includes(m)) : [],
      memo: text(i.memo),
      height: num(i.height) ? Math.min(2000, Math.max(900, i.height)) : 1700,
      measured: numbers(i.measured, ['pop', 'elbow', 'stand'] as const),
    },
    sketch: { side: strokes(v.sketch?.side), front: strokes(v.sketch?.front) },
    sizes: numbers(v.sizes, ['height', 'width', 'depth', 'over'] as const),
    build: readBuild(v.build),
    notes: readNotes(v.notes),
  };
}

export const TABLE_KIND: SimKind<Table> = {
  key: 'table',
  slug: 'mytable',
  noun: '테이블',
  read: readTable,
  title: (t) => t.idea.name.trim(),
  steps: [
    { key: 'idea', name: '아이디어', part: (t) => t.idea },
    { key: 'sketch', name: '스케치', part: (t) => [t.sketch, t.notes.sketch] },
    { key: 'size', name: '사이즈', part: (t) => [t.sizes, t.notes.size] },
    { key: 'build', name: '구조 · 짜임', part: (t) => [t.build, t.notes.build] },
    { key: 'assemble', name: '조립', part: (t) => t.notes.assemble },
  ],
};
