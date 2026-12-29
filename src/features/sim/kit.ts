/* 시뮬레이터 공용 — 가구 화면들이 함께 쓰는 자료형, 치수 규칙, 다리와 에이프런의 짜임 크기. 단위 mm */

export type View = 'side' | 'front';
export interface Pt { x: number; y: number }
/* 한 획 — 굵기와 x, y 가 번갈아 나오는 점 */
export interface Stroke { w: number; p: number[] }
/** 단계 메모 */
export interface Notes { sketch: string; size: string; build: string; assemble: string }

/* 「느낌」 단추 */
export const MOODS = ['가벼운', '묵직한', '둥근', '각진', '단순한', '전통적인', '따뜻한', '장난스러운'];

export const round = (v: number, step: number) => Math.round(v / step) * step;
export const closest = (v: number, list: number[]) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

export interface Spec<K extends string> {
  key: K;
  name: string;
  why: string;
  unit: 'mm' | '°';
  step: number;
  min: number;
  max: number;
  rec: number;
  /** 맞는 범위 */
  lo: number;
  hi: number;
  low: string;
  high: string;
}

export type Fit = 'low' | 'ok' | 'high';
export const fitOf = (s: Spec<string>, v: number): Fit => (v < s.lo ? 'low' : v > s.hi ? 'high' : 'ok');

export type FrameJoint = 'tenon' | 'miter' | 'dowel';

export const FRAME_JOINTS: { key: FrameJoint; name: string; what: string }[] = [
  { key: 'tenon', name: '장부', what: '두 장부가 다리 속에서 만나기 전에 멈춥니다.' },
  { key: 'miter', name: '연귀 장부', what: '장부 끝을 45°로 잘라 더 깊이 넣습니다.' },
  { key: 'dowel', name: '목심', what: '드릴로 구멍을 뚫어 둥근 나무못으로 잇습니다.' },
];

/* 에이프런 바깥 면은 다리 바깥 면보다 이만큼 들어감 */
export const REVEAL = 3;

export interface Joint { kind: FrameJoint; /** 다리 속으로 들어가는 길이 */ deep: number; /** 장부 두께 또는 목심 지름 */ t: number; /** 장부 폭 */ w: number; count: number; /** 목심 전체 길이 */ peg: number }

/* 다리–에이프런: 앞 · 옆 에이프런의 짜임이 다리 속 같은 높이에서 만남 */
export function frameJoint(t: { leg: number; apronT: number; apronW: number }, kind: FrameJoint): Joint {
  const axis = REVEAL + t.apronT / 2; // 다리 바깥 면에서 에이프런 가운데까지
  if (kind === 'dowel') {
    const d = closest(t.apronT * 0.4, [6, 8, 10]), deep = Math.max(5, Math.min(25, Math.floor(t.leg - axis - d / 2 - 2)));
    return { kind, deep, t: d, w: 0, count: t.apronW >= 90 ? 3 : 2, peg: deep + 25 };
  }
  const th = closest(t.apronT / 3, [6, 9, 12]);
  const deep = Math.max(5, Math.floor(kind === 'miter' ? t.leg - axis + th / 2 - 1 : t.leg - axis - th / 2 - 1));
  return { kind, deep, t: th, w: t.apronW - 15, count: 1, peg: 0 };
}

export interface Part {
  id: string;
  no: number;
  name: string;
  qty: number;
  /** 재단 치수 — 길이는 장부까지 */
  size: [number, number, number];
  note: string;
  /** 그림에서 번호를 다는 자리 */
  tag: { view: View; at: Pt };
}
export interface Shape { id: string; view: View; pts: Pt[]; /** 다른 부재에 가려진 것 */ hidden?: boolean }
/** 자리 (x 앞쪽, y 위, z 옆) */
export type P3 = [number, number, number];
/** 부재 하나의 몸통 — 마주 보는 두 면 a · b 를 이은 입체. 짜임은 assembly.ts 가 붙임 */
export interface Solid { id: string; key: string; /** 왼쪽 틀 -1 · 오른쪽 틀 1 · 가로 부재 0 */ side: -1 | 0 | 1; a: P3[]; b: P3[] }

/* ── 저장된 값 읽기 — 모르는 값은 버림 ── */
export const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export function numbers<K extends string>(v: unknown, keys: readonly K[]): Partial<Record<K, number>> {
  const o = (v ?? {}) as Record<string, unknown>, out: Partial<Record<K, number>> = {};
  for (const k of keys) { const n = o[k]; if (num(n)) out[k] = n; }
  return out;
}
export const strokes = (v: unknown): Stroke[] => (Array.isArray(v) ? v.filter((x): x is Stroke => Boolean(x) && num(x.w) && Array.isArray(x.p) && x.p.length >= 2 && x.p.every(num)) : []);

export const text = (v: unknown): string => (typeof v === 'string' ? v : '');
export function readNotes(v: unknown): Notes {
  const o = (v ?? {}) as Partial<Record<keyof Notes, unknown>>;
  return { sketch: text(o.sketch), size: text(o.size), build: text(o.build), assemble: text(o.assemble) };
}
export const pick = <K extends string>(x: unknown, list: readonly K[]): K => (list.includes(x as K) ? (x as K) : list[0]);
