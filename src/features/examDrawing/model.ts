/* 가구제작기능사 공개과제 「소형수납장」 — 도면 치수로 다시 그린 모형 (단위 mm)
 *
 * 치수 근거: 큐넷 공개문제 4-3쪽 도면(2023.02.28 등록). 원본 그림을 옮긴 것이 아니라 치수로 새로 그립니다.
 * 원본은 가운데를 끊어 그렸지만(NS) 여기서는 끊지 않고 실제 비율로 그립니다.
 * 좌표 — 평면도: x 왼쪽→오른쪽, y 뒤→앞 · 정면도: x 왼쪽→오른쪽, y 위→아래 · 측면도(오른쪽 옆): x 앞→뒤, y 위→아래
 * calc 로 표시한 구간은 도면에 숫자가 없어 다른 치수로 계산한 값입니다(화면에 보라색).
 */

export type ViewKey = 'top' | 'front' | 'side' | 'joint';
export type DoorType = '가' | '나' | '다' | '라';
export type PartId = 'top' | 'sides' | 'bottom' | 'shelf' | 'stile' | 'rail' | 'panel' | 'back' | 'dowel' | 'hinge' | 'knob' | 'catch';

/* board 몸통 · hid 숨은선 · door 문 · dhid 문 숨은선 · hatch 마구리 빗금 · metal 철물 · cut 끊은 자리 */
export type Ink = 'board' | 'hid' | 'door' | 'dhid' | 'hatch' | 'metal' | 'mhid' | 'cut';
export interface Shape { c: Ink; d: string }
export interface Dim {
  dir: 'h' | 'v';
  /** 치수를 재는 물체 가장자리(mm). 치수선은 여기서 off(px)만큼 떨어집니다 */
  at: number;
  off: number;
  p: number[];
  calc?: number[];
  tag?: string;
  /** 배율(px/mm)이 이보다 작으면 이름표를 숨김. 다른 글자와 겹치는 자리에만 씀 */
  tagFrom?: number;
}
export interface Note { x: number; y: number; dx: number; dy: number; text: string }
export interface View {
  key: ViewKey;
  title: string;
  mag: number;
  box: [number, number, number, number];
  pad: { l: number; r: number; t: number; b: number };
  shapes: Shape[];
  dims: Dim[];
  notes: Note[];
  parts: Partial<Record<PartId, string>>;
}

export const VIEW_KEYS: ViewKey[] = ['top', 'front', 'side', 'joint'];
export const VIEW_LABEL: Record<ViewKey, string> = { top: '평면도', front: '정면도', side: '측면도', joint: '문 맞춤' };
export const DOOR_TYPES: DoorType[] = ['가', '나', '다', '라'];
export const DOOR_TYPE_TEXT: Record<DoorType, string> = {
  가: '앞면은 45° 연귀. 세로재 장부가 위로 나와 윗면에 마구리가 보입니다.',
  나: '앞면은 45° 연귀. 가로재 장부가 옆으로 나와 옆면에 마구리가 보입니다.',
  다: '가로재가 끝까지 지나갑니다. 세로재의 가운데 장부가 위로 나옵니다.',
  라: '세로재가 끝까지 지나갑니다. 가로재의 가운데 장부가 옆으로 나옵니다.',
};

const rect = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1}H${x2}V${y2}H${x1}Z`;
const hl = (y: number, ...xs: number[]) => pairs(xs).map(([a, b]) => `M${a} ${y}H${b}`).join('');
const vl = (x: number, ...ys: number[]) => pairs(ys).map(([a, b]) => `M${x} ${a}V${b}`).join('');
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
function pairs(v: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i], v[i + 1]]);
  return out;
}

/* 측면도 기준(앞에서부터) 주먹장 경계. 바깥면(마구리)과 안쪽면(기준선)은 3mm 차이 */
export const DT_OUT = [20, 49, 84, 113, 148, 177, 212, 241];
export const DT_IN = [17, 52, 81, 116, 145, 180, 209, 244];
/* 사개 경계(뒤에서부터) */
const FINGER = [18, 50, 82, 114, 146, 178, 210, 242];
const back = (v: number[]) => v.map((x) => 260 - x).reverse();

const LEG = 'M0 0H260V450H225A15 15 0 0 0 210 435H155.98A30 30 0 0 1 130 420A30 30 0 0 1 104.02 435H50A15 15 0 0 0 35 450H0Z';

function topView(): View {
  const o = back(DT_OUT), n = back(DT_IN);
  const pins = [0, 2, 4, 6].map((i) => `M302 ${n[i]}L320 ${o[i]}V${o[i + 1]}L302 ${n[i + 1]}Z`).join('');
  const fingers = [0, 2, 4, 6].map((i) => rect(0, FINGER[i], 18, FINGER[i + 1])).join('');
  return {
    key: 'top', title: '평면도', mag: 1, box: [0, 0, 320, 275], pad: { l: 92, r: 150, t: 48, b: 116 },
    shapes: [
      { c: 'hatch', d: fingers + pins },
      { c: 'board', d: rect(0, 0, 320, 260) + fingers + pins },
      { c: 'hid', d: vl(18, 0, 18, 50, 82, 114, 146, 178, 210, 242, 260) + vl(302, 0, n[0], n[1], n[2], n[3], n[4], n[5], n[6], n[7], 260) },
      { c: 'hid', d: rect(13, 10, 307, 15) + hl(232, 18, 302) + hl(242, 18, 302) },
      { c: 'dhid', d: rect(19, 242, 301, 260) + vl(54, 242, 260) + vl(266, 242, 260) + rect(48, 248, 272, 254) },
      { c: 'mhid', d: [45, 202].map((y) => rect(18, y - 5, 28, y + 5) + rect(9, y - 4, 18, y + 4) + rect(292, y - 5, 302, y + 5) + rect(302, y - 4, 311, y + 4)).join('') + rect(281.25, 242, 285.75, 265.3) },
      { c: 'metal', d: 'M273.2 260Q276.9 265.2 271.1 271.2L271 272.4Q271 275 273.7 275H293.3Q296 275 296 272.4L295.9 271.2Q290.1 265.2 293.8 260ZM279.5 242A4 4 0 0 1 287.5 242Z' },
    ],
    dims: [
      { dir: 'h', at: 0, off: -22, p: [0, 13, 18, 302, 307, 320] },
      { dir: 'v', at: 0, off: -22, p: [0, ...FINGER, 260], tag: '사개' },
      { dir: 'v', at: 0, off: -62, p: [0, 10, 15], tag: '뒤판' },
      { dir: 'v', at: 320, off: 22, p: [0, ...o, 260], calc: [0, 2, 4, 6, 8], tag: '바깥' },
      { dir: 'v', at: 320, off: 64, p: [0, ...n, 260], calc: [1, 3, 5, 7], tag: '안쪽' },
      { dir: 'v', at: 320, off: 106, p: [0, 260] },
      { dir: 'h', at: 275, off: 22, p: [0, 18, 19, 54, 266, 301, 302, 320] },
      { dir: 'h', at: 275, off: 46, p: [19, 301], tag: '문' },
      { dir: 'h', at: 275, off: 70, p: [0, 320] },
      { dir: 'v', at: 0, off: -62, p: [242, 260], tag: '문' },
      /* 다보 구멍 중심 — 뒤쪽 · 앞쪽 모두 옆판 뒤끝(0)에서 잰 거리. 도면에는 없어 계산한 값 */
      { dir: 'v', at: 48, off: 0, p: [0, 45], calc: [0] },
      { dir: 'v', at: 90, off: 0, p: [0, 202], calc: [0], tag: '옆판 뒤끝 기준' },
    ],
    notes: [{ x: 281.25, y: 252, dx: -26, dy: -28, text: '피스 Ø4.5' }],
    parts: {
      top: `M0 0H320V${o[0]}${[0, 2, 4, 6].map((i) => `V${o[i]}L302 ${n[i]}V${n[i + 1]}L320 ${o[i + 1]}`).join('')}V260H0${[...FINGER].reverse().map((y, i) => `V${y}${i % 2 ? 'H0' : 'H18'}`).join('')}V0Z`,
      sides: rect(0, 0, 18, 260) + rect(302, 0, 320, 260), bottom: rect(18, 0, 302, 242), shelf: rect(18, 15, 302, 232),
      stile: rect(19, 242, 54, 260) + rect(266, 242, 301, 260), rail: rect(19, 242, 301, 260), panel: rect(48, 248, 272, 254), back: rect(13, 10, 307, 15),
      dowel: [45, 202].map((y) => rect(9, y - 5, 28, y + 5) + rect(292, y - 5, 311, y + 5)).join(''), knob: rect(270, 238, 297, 275),
    },
  };
}

/** 경첩 — 문(19~440)의 위 · 아래 끝에서 경첩 끝까지 80 씩 띄움. HINGE_Y 는 경첩 중심, 높이의 반은 19 */
export const HINGE_HALF = 19, HINGE_Y = [19 + 80 + HINGE_HALF, 440 - 80 - HINGE_HALF];

/** 자석 빠찌링 — 폭 17. 손잡이 쪽 문 끝(301)에서 빠찌링 끝까지 50 띄움. CATCH_X 는 왼쪽 끝 */
export const CATCH_X = 301 - 50 - 17;

function frontView(type: DoorType): View {
  const miter = type === '가' || type === '나';
  const stileTenon = type === '가' || type === '다';
  const vert = [54, 266].map((x) => vl(x, 19, 54, 405, 440)).join('');
  const horz = [54, 405].map((y) => hl(y, 19, 54, 266, 301)).join('');
  const face = miter ? 'M19 19L54 54M301 19L266 54M19 440L54 405M301 440L266 405' : type === '다' ? horz : vert;
  const m = miter ? {
    stile: 'M19 19L54 54V405L19 440ZM301 19L266 54V405L301 440Z', rail: 'M19 19H301L266 54H54ZM19 440H301L266 405H54Z',
  } : type === '다' ? { stile: rect(19, 54, 54, 405) + rect(266, 54, 301, 405), rail: rect(19, 19, 301, 54) + rect(19, 405, 301, 440) }
    : { stile: rect(19, 19, 54, 440) + rect(266, 19, 301, 440), rail: rect(54, 19, 266, 54) + rect(54, 405, 266, 440) };
  const hinges = HINGE_Y.map((y) => rect(16.5, y - HINGE_HALF, 20.5, y + HINGE_HALF)).join('');
  return {
    key: 'front', title: `정면도 (문 ${type}형)`, mag: 1, box: [0, 0, 320, 450], pad: { l: 92, r: 150, t: 24, b: 116 },
    shapes: [
      { c: 'hid', d: vl(18, 0, 18) + vl(302, 0, 18) + rect(18, 191, 302, 209) + hl(382, 0, 320) + hl(400, 0, 320) + [420, 435].map((y) => hl(y, 0, 18, 302, 320)).join('') },
      { c: 'dhid', d: rect(48, 48, 272, 411) + (stileTenon ? vert : horz) },
      { c: 'mhid', d: rect(18, 209, 28, 219) + rect(10, 210, 18, 218) + rect(292, 209, 302, 219) + rect(302, 210, 310, 218) + rect(CATCH_X, 19, CATCH_X + 17, 26) },
      { c: 'board', d: rect(0, 0, 320, 18) + rect(0, 18, 18, 450) + rect(302, 18, 320, 450) },
      { c: 'door', d: rect(19, 19, 301, 440) + rect(54, 54, 266, 405) + face },
      { c: 'metal', d: hinges + circle(283.5, 229.5, 12.5) + circle(283.5, 229.5, 9.8) },
    ],
    dims: [
      { dir: 'h', at: 450, off: 22, p: [0, 18, 19, 54, 266, 301, 302, 320] },
      { dir: 'h', at: 450, off: 46, p: [19, 301] },
      { dir: 'h', at: 450, off: 70, p: [0, 320] },
      { dir: 'v', at: 320, off: 22, p: [0, 18, 191, 209, 219, 382, 400, 420, 435, 450] },
      { dir: 'v', at: 320, off: 64, p: [0, 191, 382, 440, 450] },
      { dir: 'v', at: 320, off: 106, p: [0, 450] },
      { dir: 'v', at: 0, off: -22, p: [19, 54, 405, 440], calc: [1], tag: '문' },
      { dir: 'v', at: 0, off: -62, p: [0, 18, 19, 440, 450] },
      /* 문 끝에서 빠찌링 끝까지. 도면에는 없어 정한 값 */
      { dir: 'h', at: 34, off: 0, p: [CATCH_X + 17, 301], calc: [0] },
      /* 문 끝에서 경첩 끝까지. 도면에는 없어 정한 값 */
      { dir: 'v', at: 62, off: 0, p: [19, HINGE_Y[0] - HINGE_HALF], calc: [0], tag: '경첩' },
      { dir: 'v', at: 62, off: 0, p: [HINGE_Y[1] + HINGE_HALF, 440], calc: [0], tag: '경첩' },
    ],
    notes: [
      { x: CATCH_X + 8, y: 26, dx: -26, dy: 26, text: '자석 빠찌링' },
      { x: 48, y: 150, dx: 26, dy: 0, text: '알판 홈 6' },
      { x: 283.5, y: 242, dx: -30, dy: 26, text: '손잡이 Ø25' },
    ],
    parts: {
      top: rect(0, 0, 320, 18), sides: rect(0, 18, 18, 450) + rect(302, 18, 320, 450), bottom: rect(0, 382, 320, 400), shelf: rect(18, 191, 302, 209),
      stile: m.stile, rail: m.rail, panel: rect(48, 48, 272, 411), back: rect(13, 13, 307, 387),
      dowel: rect(10, 209, 28, 219) + rect(292, 209, 310, 219), hinge: hinges, knob: circle(283.5, 229.5, 12.5), catch: rect(CATCH_X, 19, CATCH_X + 17, 26),
    },
  };
}

function sideView(): View {
  const tails = [[0, 20], [49, 84], [113, 148], [177, 212], [241, 260]].map(([a, b]) => rect(a, 0, b, 18)).join('');
  const tenons = rect(25, 382, 65, 400) + rect(195, 382, 235, 400);
  return {
    key: 'side', title: '측면도 (오른쪽 옆)', mag: 1, box: [-15, 0, 260, 450], pad: { l: 92, r: 150, t: 76, b: 116 },
    shapes: [
      { c: 'hatch', d: tails + tenons },
      { c: 'hid', d: DT_IN.map((x) => vl(x, 0, 18)).join('') + hl(18, 20, 49, 84, 113, 148, 177, 212, 241) + rect(245, 13, 250, 387) + rect(28, 191, 245, 209) + hl(382, 18, 25, 65, 195, 235, 260) + hl(400, 18, 25, 65, 195, 235, 260) },
      { c: 'dhid', d: rect(0, 19, 18, 440) + vl(6, 19, 440) + vl(12, 19, 440) + [48, 411].map((y) => hl(y, 6, 12)).join('') + [54, 405].map((y) => hl(y, 0, 18)).join('') },
      { c: 'mhid', d: circle(58, 214, 5) + circle(215, 214, 5) + hl(214, 50, 66, 182, 223) + vl(58, 206, 222) + vl(215, 206, 222) + rect(18, 18, 35, 25) + rect(-5.3, 227.25, 18, 231.75) },
      { c: 'board', d: LEG + tails + tenons },
      { c: 'metal', d: 'M0 219.2Q-5.2 222.9 -11.2 217.1L-12.4 217Q-15 217 -15 219.7V239.3Q-15 242 -12.4 242L-11.2 241.9Q-5.2 236.1 0 239.8ZM18 225.5A4 4 0 0 1 18 233.5Z' },
    ],
    dims: [
      { dir: 'h', at: 0, off: -22, p: [0, ...DT_OUT, 260], calc: [0, 2, 4, 6, 8], tag: '바깥' },
      { dir: 'h', at: 0, off: -46, p: [0, ...DT_IN, 260], calc: [1, 3, 5, 7], tag: '안쪽' },
      { dir: 'h', at: 450, off: 22, p: [0, 35, 130, 225, 260] },
      { dir: 'h', at: 450, off: 46, p: [0, 25, 65, 195, 235, 260] },
      { dir: 'h', at: 450, off: 70, p: [0, 260] },
      { dir: 'v', at: 260, off: 22, p: [0, 13, 18, 191, 382, 387, 400, 420, 435, 450] },
      { dir: 'v', at: 260, off: 64, p: [0, 214], calc: [0], tag: '다보 중심' },
      { dir: 'v', at: 260, off: 106, p: [0, 450] },
      { dir: 'v', at: 190, off: 0, p: [18, 214], calc: [0] },
      { dir: 'v', at: -15, off: -22, p: [405, 440], tag: '문' },
      { dir: 'v', at: -15, off: -62, p: [0, 18, 19, 440, 450] },
      /* 다보 구멍 중심 — 옆판 뒤끝(260)에서 잰 거리. 도면에는 없어 계산한 값 */
      { dir: 'h', at: 219, off: 13, p: [215, 260], calc: [0], tag: '옆판 뒤끝 기준', tagFrom: 0.55 },
      { dir: 'h', at: 191, off: -10, p: [58, 260], calc: [0] },
      { dir: 'h', at: 90, off: 0, p: [245, 250, 260] },
      { dir: 'h', at: 330, off: 0, p: [0, 6, 12, 18] },
      /* 지판 장부 네 모서리 — 옆판 뒤끝(260)에서 잰 거리. 도면에는 없어 계산한 값 */
      { dir: 'h', at: 382, off: -13, p: [235, 260], calc: [0] },
      { dir: 'h', at: 382, off: -29, p: [195, 260], calc: [0], tag: '옆판 뒤끝 기준' },
      { dir: 'h', at: 382, off: -45, p: [65, 260], calc: [0] },
      { dir: 'h', at: 382, off: -61, p: [25, 260], calc: [0] },
    ],
    notes: [
      { x: 58, y: 209, dx: 20, dy: -34, text: 'Ø10' },
      { x: 214.4, y: 439.4, dx: 12, dy: -20, text: 'R15' },
      { x: 141, y: 431, dx: 22, dy: -26, text: 'R30' },
      { x: 35, y: 25, dx: 24, dy: 22, text: '자석 빠찌링' },
      { x: 4, y: 231.75, dx: -14, dy: 34, text: '피스 Ø4.5' },
    ],
    parts: {
      top: tails, sides: LEG, bottom: rect(18, 382, 260, 400), shelf: rect(28, 191, 245, 209), stile: rect(0, 19, 18, 440),
      rail: rect(0, 19, 18, 54) + rect(0, 405, 18, 440), panel: rect(6, 48, 12, 411), back: rect(245, 13, 250, 387),
      dowel: circle(58, 214, 5) + circle(215, 214, 5), knob: rect(-15, 216, 22, 243), catch: rect(18, 18, 35, 25),
    },
  };
}

/* 문 오른쪽 위 모서리. 가운데 = 앞면, 위 = 윗면, 오른쪽 = 옆면 */
function jointView(type: DoorType): View {
  const miter = type === '가' || type === '나';
  const stileTenon = type === '가' || type === '다';
  const mid = rect(30, 6, 65, 12), sideMid = rect(79, 26, 85, 61);
  const hatch = { 가: mid, 나: sideMid, 다: mid + rect(73, 26, 79, 61) + rect(85, 26, 91, 61), 라: rect(30, 0, 65, 6) + rect(30, 12, 65, 18) + sideMid }[type];
  const stile = miter ? 'M65 26L30 61V91H65Z' : type === '다' ? rect(30, 61, 65, 91) : rect(30, 26, 65, 91);
  const rail = miter ? 'M0 26H65L30 61H0Z' : type === '다' ? rect(0, 26, 65, 61) : rect(0, 26, 30, 61);
  return {
    key: 'joint', title: `문 맞춤 상세 — ${type}형 (2배 크기)`, mag: 2, box: [0, 0, 91, 91], pad: { l: 96, r: 30, t: 24, b: 92 },
    shapes: [
      { c: 'hatch', d: hatch },
      { c: 'dhid', d: hl(55, 0, 36) + vl(36, 55, 91) + (stileTenon ? vl(30, 26, 61) : hl(61, 30, 65)) + (type === '가' ? sideMid : type === '나' ? mid : '') },
      { c: 'door', d: hatch + 'M0 0H65V18H0M0 26H65V91M0 61H30V91M73 91V26H91V91' + (miter ? 'M65 26L30 61' : type === '다' ? hl(61, 30, 65) : vl(30, 26, 61)) },
      { c: 'cut', d: vl(0, 0, 18, 26, 61) + hl(91, 30, 65, 73, 91) },
    ],
    dims: [
      { dir: 'v', at: 0, off: -22, p: [0, 6, 12, 18] },
      { dir: 'v', at: 0, off: -62, p: [0, 18] },
      { dir: 'v', at: 0, off: -22, p: [26, 55, 61], calc: [0] },
      { dir: 'v', at: 0, off: -62, p: [26, 61] },
      { dir: 'h', at: 91, off: 22, p: [30, 65] },
      { dir: 'h', at: 91, off: 22, p: [73, 79, 85, 91] },
      { dir: 'h', at: 91, off: 46, p: [73, 91] },
    ],
    notes: [
      { x: 8, y: 9, dx: 0, dy: 0, text: '윗면' }, { x: 8, y: 42, dx: 0, dy: 0, text: '앞면 · 가로재' },
      { x: 50, y: 84, dx: 0, dy: 0, text: '세로재' }, { x: 82, y: 78, dx: 0, dy: 0, text: '옆면' },
    ],
    parts: { stile, rail, panel: 'M0 55H36V91H30V61H0Z' },
  };
}

export function buildViews(type: DoorType): Record<ViewKey, View> {
  return { top: topView(), front: frontView(type), side: sideView(), joint: jointView(type) };
}

export interface Part { id: PartId; name: string; qty: number; size: string; given: string; note: string; calc?: boolean; /** 재단할 때 깊이(둘째 치수)에서 뺄 수 있는 여유. 「부재 크기」에만 보임(CAD · 3D 에는 넣지 않음) */ cut?: string }

/* 마감 치수(가로결 길이 × 폭 × 두께)와 지급재료 크기. 지급재료와 부재의 짝은 크기를 보고 맞춘 것 */
export const PARTS: Part[] = [
  { id: 'top', name: '천판', qty: 1, size: '320 × 260 × 18T', given: '350 × 270 × 18T', note: '왼쪽 사개, 오른쪽 주먹장' },
  { id: 'sides', name: '옆판', qty: 2, size: '450 × 260 × 18T', given: '480 × 270 × 18T', note: '왼쪽 사개, 오른쪽 주먹장. 아래 다리 곡선 R15 · R30' },
  { id: 'bottom', name: '바닥판', qty: 1, size: '320 × 242 × 18T', given: '350 × 270 × 18T', note: '양 끝 장부 18 포함. 장부 폭 40, 한쪽에 2개', calc: true, cut: '−1mm' },
  { id: 'shelf', name: '선반', qty: 1, size: '284 × 217 × 18T', given: '300 × 240 × 18T', note: '옆판 사이 안쪽 치수. 끼울 여유는 따로 뺌', calc: true, cut: '−1mm' },
  { id: 'stile', name: '문 세로재', qty: 2, size: '421 × 35 × 18T', given: '440 × 40 × 18T', note: '안쪽에 알판 홈 폭 6, 깊이 6' },
  { id: 'rail', name: '문 가로재', qty: 2, size: '282 × 35 × 18T', given: '440 × 40 × 18T', note: '안쪽에 알판 홈 폭 6, 깊이 6' },
  { id: 'panel', name: '문 알판 (MDF)', qty: 1, size: '363 × 224 × 6T', given: '420 × 290 × 6T', note: '홈 바닥까지 꽉 찬 치수. 끼울 여유는 따로 뺌', calc: true },
  { id: 'back', name: '뒤판 (합판)', qty: 1, size: '374 × 294 × 5T', given: '434 × 304 × 5T', note: '홈 깊이 5, 뒤에서 10 들어감. 끼울 여유는 따로 뺌', calc: true },
  { id: 'dowel', name: '선반다보', qty: 4, size: 'Ø10', given: 'Ø10', note: '중심은 천판 윗면에서 214, 천판 밑면에서 196 아래. 옆판 뒤끝에서 45 · 202(선반 앞뒤 끝에서 30)' },
  { id: 'hinge', name: '경첩', qty: 2, size: '1.5인치', given: '1.5인치', note: '왼쪽 옆판과 왼쪽 문 세로재에 날개 모양으로 깊이 1 홈을 파서 붙임. 문 위 · 아래 끝에서 경첩 끝까지 80 씩 띄움. 날개 안쪽 모서리 5R, 나사는 날개마다 2개. 마디는 3개로 가운데 1개가 문 쪽. 도면에 없어 정한 값' },
  { id: 'knob', name: '손잡이', qty: 1, size: 'Ø25', given: 'Ø25', note: '문 뒤에서 둥근머리 피스(Ø4.5)로 고정. 위치는 도면에 치수가 없어 세로재 가운데로 그림' },
  { id: 'catch', name: '자석 빠찌링', qty: 1, size: '—', given: '가구용', note: '손잡이 쪽 문 끝에서 빠찌링 끝까지 50 띄움. 위치는 정한 값이고, 크기 · 모양은 도면에 없어 흔한 제품으로 그림' },
];
