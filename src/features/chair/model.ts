/* 나만의 의자 — 몸 치수에서 의자 치수를 끌어내는 계산. 단위는 mm, 각도는 도.
 *
 * 몸 치수는 키에 곱하는 어림 비율(BODY_RATIO)입니다. 사람마다 다르므로 직접 잰 값이 있으면 그 값을 씁니다.
 * 추천값과 맞는 범위는 specs() 한 곳에서만 정합니다. */

import type { SimKind } from '../sim/works.ts';
import { readBuild, type Build } from './structure.ts';

export type Use = 'dining' | 'work' | 'lounge' | 'stool';
export type SizeKey = 'seatH' | 'seatD' | 'seatW' | 'slope' | 'backH' | 'backAngle' | 'armH';
export type BodyKey = 'pop' | 'thigh' | 'hip' | 'elbow';
export type View = 'side' | 'front';
export type Sizes = Record<SizeKey, number>;
export type Body = Record<BodyKey, number> & { height: number };
export interface Stroke { w: number; p: number[] }

export const USES: { key: Use; name: string; what: string }[] = [
  { key: 'dining', name: '식탁 의자', what: '한 시간쯤 바르게 앉기' },
  { key: 'work', name: '작업 의자', what: '책상 앞에서 오래 앉기' },
  { key: 'lounge', name: '휴식 의자', what: '낮고 깊게 기대기' },
  { key: 'stool', name: '스툴', what: '등받이 없이 잠깐 앉기' },
];

export const MOODS = ['가벼운', '묵직한', '둥근', '각진', '단순한', '전통적인', '따뜻한', '장난스러운'];

export const BODY_FIELDS: { key: BodyKey; name: string; how: string; min: number; max: number }[] = [
  { key: 'pop', name: '오금 높이', how: '바닥에서 무릎 뒤 접히는 곳까지', min: 180, max: 600 },
  { key: 'thigh', name: '엉덩이–오금 길이', how: '벽에 붙인 엉덩이에서 무릎 뒤까지', min: 200, max: 650 },
  { key: 'hip', name: '엉덩이 너비', how: '앉았을 때 가장 넓은 곳', min: 180, max: 700 },
  { key: 'elbow', name: '팔꿈치 높이', how: '앉은 면에서 굽힌 팔꿈치 아래까지', min: 100, max: 400 },
];
const BODY_RATIO: Record<BodyKey, number> = { pop: 0.245, thigh: 0.275, hip: 0.21, elbow: 0.15 };

/* 신발 굽 */
export const SHOE = 20;

export interface Idea {
  name: string;
  use: Use;
  moods: string[];
  memo: string;
  arms: boolean;
  /** 앉을 사람의 키(mm) */
  height: number;
  /** 직접 잰 값(mm). 없으면 키로 어림 */
  measured: Partial<Record<BodyKey, number>>;
}

export interface Chair {
  idea: Idea;
  sketch: Record<View, Stroke[]>;
  /** 내가 고친 치수만. 없으면 추천값 */
  sizes: Partial<Sizes>;
  /** 구조 · 짜임 */
  build: Build;
  /** 단계 메모. 아이디어의 메모는 idea.memo */
  notes: { sketch: string; size: string; build: string };
}

const round = (v: number, step: number) => Math.round(v / step) * step;

export function bodyOf(idea: Idea, guessOnly = false): Body {
  const at = (k: BodyKey) => (guessOnly ? undefined : idea.measured[k]) ?? round(idea.height * BODY_RATIO[k], 5);
  return { height: idea.height, pop: at('pop'), thigh: at('thigh'), hip: at('hip'), elbow: at('elbow') };
}

export interface Spec<K extends string = SizeKey> {
  key: K;
  name: string;
  why: string;
  unit: 'mm' | '°';
  step: number;
  min: number;
  max: number;
  rec: number;
  /** 몸에 맞는 범위 */
  lo: number;
  hi: number;
  low: string;
  high: string;
}

/* 쓰임별 차이 — 오금 높이 · 오금 길이 · 엉덩이 너비에서 더하고 빼는 값, 키에 곱하는 등받이 높이 */
const BY_USE: Record<Use, { h: number; d: number; w: number; back: number; angle: number; slope: number }> = {
  dining: { h: 0, d: -50, w: 70, back: 0.225, angle: 100, slope: 3 },
  work: { h: 0, d: -50, w: 90, back: 0.27, angle: 97, slope: 2 },
  lounge: { h: -50, d: -30, w: 130, back: 0.35, angle: 108, slope: 8 },
  stool: { h: 0, d: -120, w: 0, back: 0, angle: 90, slope: 0 },
};

export function specs(idea: Idea): Spec[] {
  const b = bodyOf(idea), u = BY_USE[idea.use];
  const lounge = idea.use === 'lounge', stool = idea.use === 'stool';
  const mm = (key: SizeKey, name: string, why: string, rec: number, down: number, up: number, min: number, max: number, low: string, high: string): Spec => {
    const r = round(rec, 5);
    return { key, name, why, unit: 'mm', step: 5, rec: r, lo: r - down, hi: r + up, min: Math.min(min, r - down - 40), max: Math.max(max, r + up + 40), low, high };
  };
  const deg = (key: SizeKey, name: string, why: string, rec: number, down: number, up: number, min: number, max: number, low: string, high: string): Spec =>
    ({ key, name, why, unit: '°', step: 1, rec, lo: rec - down, hi: rec + up, min, max, low, high });

  const list: Spec[] = [
    mm('seatH', '앉는 높이', '오금 높이 + 신발' + (lounge ? ' − 50' : ''), b.pop + SHOE + u.h, lounge ? 40 : 25, lounge ? 30 : 15, 250, 600,
      '무릎이 들려 엉덩이에 무게가 몰립니다', '발이 바닥에서 뜹니다'),
    mm('seatD', '앉는 깊이', `엉덩이–오금 길이 − ${-u.d}`, b.thigh + u.d, 40, lounge ? 15 : 25, 220, 600,
      '허벅지를 덜 받쳐 줍니다', '무릎 뒤가 앞턱에 눌립니다'),
    mm('seatW', '앉는 너비', u.w ? `엉덩이 너비 + ${u.w}` : '엉덩이 너비만큼', b.hip + u.w, stool ? 50 : 40, 80, 220, 700,
      '엉덩이가 끼거나 밖으로 나옵니다', '몸이 놀고 자리를 많이 차지합니다'),
    deg('slope', '앉는 면 기울기', '뒤로 갈수록 낮게', u.slope, stool ? 0 : 2, 3, 0, 15,
      '몸이 앞으로 미끄러집니다', '일어서기 힘듭니다'),
  ];
  if (!stool) {
    list.push(
      mm('backH', '등받이 높이', lounge ? '어깨까지' : '앉은 면에서 어깨뼈 언저리까지', b.height * u.back, 60, 80, 150, 900,
        '등을 덜 받쳐 줍니다', '어깨를 움직이기 불편합니다'),
      deg('backAngle', '등받이 각도', '앉는 면과 등받이 사이', u.angle, 4, 5, 88, 125,
        '등이 곧추서서 금방 지칩니다', '식탁이나 책상에서 멀어집니다'),
    );
    if (lounge) list[list.length - 1].high = '누운 자세가 되어 머리받이가 필요합니다';
    if (idea.arms) {
      list.push(mm('armH', '팔걸이 높이', '앉은 면에서 팔꿈치 높이', b.elbow, 30, 15, 100, 400,
        '몸이 한쪽으로 기웁니다', '어깨가 들립니다'));
    }
  }
  return list;
}

export type Fit = 'low' | 'ok' | 'high';
export const fitOf = (s: Spec<string>, v: number): Fit => (v < s.lo ? 'low' : v > s.hi ? 'high' : 'ok');

/* 고친 값이 있으면 그 값, 없으면 추천값 */
export function sizesOf(list: Spec[], own: Partial<Sizes>): Sizes {
  const out: Sizes = { seatH: 0, seatD: 0, seatW: 0, slope: 0, backH: 0, backAngle: 90, armH: 0 };
  for (const s of list) out[s.key] = Math.min(s.max, Math.max(s.min, own[s.key] ?? s.rec));
  return out;
}

const rad = (d: number) => (d * Math.PI) / 180;
export interface Pt { x: number; y: number }

/* 옆모습 자리 계산 — x 는 앞쪽(+), y 는 바닥에서 위로(+). 등받이와 앉는 면이 만나는 곳이 x = 0 */
export function sideGeometry(b: Body, s: Sizes) {
  const H = b.height, a = rad(s.slope), lean = rad(s.backH ? s.backAngle - 90 + s.slope : 3);
  const seatBack: Pt = { x: 0, y: s.seatH - s.seatD * Math.sin(a) };
  const seatFront: Pt = { x: s.seatD * Math.cos(a), y: s.seatH };
  const backTop: Pt = { x: -Math.sin(lean) * s.backH, y: seatBack.y + Math.cos(lean) * s.backH };

  const half = 0.0425 * H; // 허벅지 두께의 절반
  const hip: Pt = { x: 0.065 * H, y: seatBack.y + 0.065 * H * Math.tan(a) + half };
  const thigh = b.thigh - 0.04 * H;
  const kneeOnFloor = b.pop + SHOE + half; // 발을 바닥에 댔을 때 무릎 높이
  const gap = Math.max(0, s.seatH - b.pop - SHOE);
  const kneeY = gap > 15 ? s.seatH + half : kneeOnFloor;
  const dy = Math.max(-thigh * 0.95, Math.min(thigh * 0.95, kneeY - hip.y));
  const knee: Pt = { x: hip.x + Math.sqrt(thigh * thigh - dy * dy), y: hip.y + dy };
  const sole = Math.max(0, knee.y - kneeOnFloor);
  const ankle: Pt = { x: knee.x, y: sole + SHOE + 0.035 * H };

  const up = (from: Pt, len: number, t: number): Pt => ({ x: from.x - Math.sin(t) * len, y: from.y + Math.cos(t) * len });
  const shoulder = up(hip, 0.29 * H, lean);
  const head = up(shoulder, 0.15 * H, lean * 0.4);
  const elbow: Pt = { x: shoulder.x + 0.05 * H, y: s.armH ? s.seatH + s.armH + 0.02 * H : shoulder.y - 0.17 * H }; // 팔걸이가 있으면 그 위에
  const hand: Pt = { x: elbow.x + 0.17 * H, y: elbow.y - 0.01 * H };
  return { seatBack, seatFront, backTop, hip, knee, ankle, shoulder, head, elbow, hand, sole, headR: 0.055 * H, headTop: head.y + 0.065 * H };
}

/* 의자 전체 높이 */
export function totalHeight(b: Body, s: Sizes): number {
  const g = sideGeometry(b, s);
  return Math.round(Math.max(s.seatH, g.backTop.y, s.armH ? s.seatH + s.armH : 0));
}

/* ── 저장된 값 읽기 — 저장과 히스토리는 features/sim/works.ts ── */
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function numbers<K extends string>(v: unknown, keys: readonly K[]): Partial<Record<K, number>> {
  const o = (v ?? {}) as Record<string, unknown>, out: Partial<Record<K, number>> = {};
  for (const k of keys) { const n = o[k]; if (num(n)) out[k] = n; }
  return out;
}
const strokes = (v: unknown): Stroke[] => (Array.isArray(v) ? v.filter((x): x is Stroke => Boolean(x) && num(x.w) && Array.isArray(x.p) && x.p.length >= 2 && x.p.every(num)) : []);

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

function readChair(raw: unknown): Chair {
  const v = (raw && typeof raw === 'object' ? raw : {}) as { idea?: Partial<Idea>; sketch?: Partial<Chair['sketch']>; sizes?: unknown; build?: unknown; notes?: Partial<Chair['notes']> };
  const i = v.idea ?? {};
  return {
    idea: {
      name: text(i.name),
      use: USES.some((u) => u.key === i.use) ? i.use! : 'dining',
      moods: Array.isArray(i.moods) ? i.moods.filter((m) => MOODS.includes(m)) : [],
      memo: text(i.memo),
      arms: i.arms === true,
      height: num(i.height) ? Math.min(2000, Math.max(900, i.height)) : 1700,
      measured: numbers(i.measured, BODY_FIELDS.map((f) => f.key)),
    },
    sketch: { side: strokes(v.sketch?.side), front: strokes(v.sketch?.front) },
    sizes: numbers(v.sizes, ['seatH', 'seatD', 'seatW', 'slope', 'backH', 'backAngle', 'armH'] as const),
    build: readBuild(v.build),
    notes: { sketch: text(v.notes?.sketch), size: text(v.notes?.size), build: text(v.notes?.build) },
  };
}

export const CHAIR_KIND: SimKind<Chair> = {
  key: 'chair',
  slug: 'mychair',
  noun: '의자',
  read: readChair,
  title: (c) => c.idea.name.trim(),
  steps: [
    { key: 'idea', name: '아이디어', part: (c) => c.idea },
    { key: 'sketch', name: '스케치', part: (c) => [c.sketch, c.notes.sketch] },
    { key: 'size', name: '사이즈', part: (c) => [c.sizes, c.notes.size] },
    { key: 'build', name: '구조 · 짜임', part: (c) => [c.build, c.notes.build] },
  ],
  oldKey: 'wb-my-chair',
};
