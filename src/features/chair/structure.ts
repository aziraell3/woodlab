/* 나만의 의자 — 구조 · 짜임. 사이즈 단계의 치수를 부재로 나누고, 부재끼리 맞추는 법을 정합니다. 단위 mm.
 *
 * 추천 굵기와 맞는 범위, 장부 · 목심 크기는 목공에서 흔히 쓰는 어림 규칙입니다(강도 계산이 아님).
 * 자리 — x 앞쪽(+) · y 위(+) · z 옆(가운데 0). 앉는 면 뒤끝이 x = 0 이고, 등받이가 있으면 기둥은 그 뒤에 섭니다. */
import { closest, FRAME_JOINTS, frameJoint, numbers, pick, REVEAL, round, type FrameJoint, type Joint, type P3, type Part, type Pt, type Shape, type Solid, type Spec, type View } from '../sim/kit.ts';
import { sideGeometry, type Body, type Sizes } from './model.ts';

export type BuildKey = 'leg' | 'rake' | 'apronW' | 'apronT' | 'seatT' | 'backT';
export type SeatJoint = 'button' | 'screw' | 'glue';
export type RailJoint = 'tenon' | 'dowel';
export type BackShape = 'slats' | 'rails';
export interface Build {
  /** 내가 고친 굵기만. 없으면 추천값 */
  own: Partial<Record<BuildKey, number>>;
  stretcher: boolean;
  back: BackShape;
  frame: FrameJoint;
  seat: SeatJoint;
  rail: RailJoint;
}
export type Thick = Record<BuildKey, number>;

export const SEAT_JOINTS: { key: SeatJoint; name: string; what: string }[] = [
  { key: 'button', name: '나무 단추', what: '홈에 걸린 단추가 미끄러져, 판이 늘고 줄어도 갈라지지 않습니다.' },
  { key: 'screw', name: '나사', what: '에이프런에 길쭉한 구멍을 내 판이 움직일 틈을 줍니다.' },
  { key: 'glue', name: '본드', what: '판이 꼼짝 못 하게 붙습니다. 합판일 때만 쓰세요.' },
];
export const RAIL_JOINTS: { key: RailJoint; name: string; what: string }[] = [
  { key: 'tenon', name: '장부', what: '기댈 때 빠지려는 힘을 장부 옆면이 잡아 줍니다.' },
  { key: 'dowel', name: '목심', what: '구멍 두 개로 잇습니다. 자리를 정확히 맞춰야 합니다.' },
];

export function buildSpecs(body: Body, s: Sizes, b: Build): Spec<BuildKey>[] {
  const row = (key: BuildKey, name: string, why: string, rec: number, lo: number, hi: number, min: number, max: number, step: number, low: string, high: string): Spec<BuildKey> =>
    ({ key, name, why, unit: 'mm', step, rec, lo, hi, min, max, low, high });
  /* 작은 의자에서 앞뒤 다리가 맞붙지 않게 */
  const legMax = Math.max(24, Math.min(70, Math.floor((Math.min(s.seatW, s.seatD) - 20) / 3.2)));
  const list = [
    row('leg', '다리 굵기', '정사각 단면 한 변', Math.min(40, legMax), Math.min(34, legMax), Math.min(50, legMax), 24, legMax, 1, '짜임이 들어갈 자리가 모자랍니다', '의자가 무겁고 둔해 보입니다'),
    row('apronW', '에이프런 폭', b.stretcher ? '버팀대가 있어 좁아도 됩니다' : '다리 사이를 잡는 띠의 높이', b.stretcher ? 55 : 65, b.stretcher ? 40 : 55, 90, 30, 120, 5, '의자가 흔들리기 쉽습니다', '앉는 판 아래가 답답해 보입니다'),
    row('apronT', '에이프런 두께', '장부 두께의 세 배쯤', 20, 18, 26, 12, 32, 1, '장부가 얇아 부러지기 쉽습니다', '다리보다 묵직해집니다'),
    row('seatT', '앉는 판 두께', s.seatW > 500 ? '너비가 500을 넘어 두껍게' : '너비 500까지', s.seatW > 500 ? 25 : 20, s.seatW > 500 ? 22 : 18, 32, 12, 45, 1, '앉으면 가운데가 휩니다', '무겁고 투박해집니다'),
  ];
  if (s.backH) {
    const far = -sideGeometry(body, s).backTop.x, rec = Math.max(30, round(far * 0.4, 5));
    list.push(
      row('backT', '등받이 부재 두께', '가로대 기준', 20, 16, 26, 10, 32, 1, '기대면 휘고 짜임이 약합니다', '등받이 쪽이 무거워집니다'),
      row('rake', '뒷다리 벌림', '바닥에서 뒤로 나간 거리', rec, rec - 15, rec + 40, 0, Math.max(150, rec + 60), 5, '기대면 뒤로 넘어가기 쉽습니다', '지나가다 발에 걸립니다'),
    );
  }
  return list;
}

export function thickOf(list: Spec<BuildKey>[], b: Build): Thick {
  const out: Thick = { leg: 40, rake: 0, apronW: 65, apronT: 20, seatT: 20, backT: 20 };
  for (const s of list) out[s.key] = Math.min(s.max, Math.max(s.min, b.own[s.key] ?? s.rec));
  return out;
}

export const RAIL_W = 60;
/* 등받이 가로대–기둥: 한쪽에서만 들어감 */
export function railJoint(t: Thick, kind: RailJoint): Joint {
  const deep = Math.min(25, Math.round(t.leg * 0.6));
  if (kind === 'dowel') return { kind, deep, t: closest(t.backT * 0.4, [6, 8, 10]), w: 0, count: 2, peg: deep + 25 };
  return { kind, deep, t: closest(t.backT / 3, [6, 9, 12]), w: RAIL_W - 15, count: 1, peg: 0 };
}

export interface Structure { parts: Part[]; shapes: Shape[]; solids: Solid[]; top: number; left: number; right: number; /** 등받이가 뻗는 방향 */ up: Pt; /** 앉는 판 아랫면 높이 */ under: (x: number) => number }

export const ARM_T = 24, ARM_W = 50;
const STR_W = 25, STR_T = 18, SLAT_W = 40, SLAT_T = 12;

export function structure(body: Body, s: Sizes, t: Thick, b: Build): Structure {
  const g = sideGeometry(body, s), L = t.leg, W = s.seatW / 2, hasBack = s.backH > 0, hasArm = s.armH > 0;
  const a = (s.slope * Math.PI) / 180, cos = Math.cos(a), tan = Math.tan(a);
  const lean = hasBack ? ((s.backAngle - 90 + s.slope) * Math.PI) / 180 : 0;
  const under = (x: number) => g.seatBack.y + x * tan - t.seatT / cos; // 앉는 판 아랫면
  const setback = hasArm ? 0 : 10; // 팔걸이가 없으면 다리는 앉는 판 앞끝에서 10 들어감
  const f2 = g.seatFront.x - setback, f1 = f2 - L;
  /* 뒷다리 앞면 */
  const rearFace = (y: number) => (!hasBack ? 10 + L : y <= g.seatBack.y ? -t.rake * (1 - y / g.seatBack.y) : -Math.tan(lean) * (y - g.seatBack.y));
  const inner = s.seatW - 2 * L; // 다리 안쪽 사이
  const joint = frameJoint(t, b.frame), rail = railJoint(t, b.rail);
  const cut = (j: Joint) => (j.kind === 'dowel' ? 0 : 2 * j.deep);

  const parts: Part[] = [], shapes: Shape[] = [], solids: Solid[] = [];
  const add = (id: string, name: string, qty: number, size: [number, number, number], note: string, view: View, at: Pt) =>
    parts.push({ id, no: parts.length + 1, name, qty, size: size.map(Math.round) as [number, number, number], note, tag: { view, at } });
  const draw = (id: string, view: View, pts: Pt[], hidden?: boolean) => shapes.push({ id, view, pts, hidden });
  const box = (x1: number, x2: number, y1: number, y2: number): Pt[] => [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }];
  /* 옆모습 윤곽을 z1 ~ z2 로 밀어낸 입체 */
  const bar = (id: string, key: string, side: -1 | 0 | 1, pts: Pt[], z1: number, z2: number) => solids.push({ id, key, side, a: pts.map((p): P3 => [p.x, p.y, z1]), b: pts.map((p): P3 => [p.x, p.y, z2]) });
  const bars = (id: string, pts: Pt[], z1: number, z2: number) => { bar(id, id + '-l', -1, pts, -z2, -z1); bar(id, id + '-r', 1, pts, z1, z2); };
  const pair = (id: string, y1: number, y2: number, z1 = W - L, z2 = W, hidden?: boolean) => { draw(id, 'front', box(-z2, -z1, y1, y2), hidden); draw(id, 'front', box(z1, z2, y1, y2), hidden); };
  const joinText = (j: Joint) => (j.kind === 'dowel' ? '양 끝 목심' : `양 끝 장부 ${j.deep}씩 포함`);

  /* 뒷다리 */
  const rearTop = hasBack ? g.backTop.y : under(10 + L);
  if (hasBack) {
    const bt = g.backTop;
    const leg = [{ x: -t.rake, y: 0 }, { x: 0, y: g.seatBack.y }, bt, { x: bt.x - Math.cos(lean) * L, y: bt.y - Math.sin(lean) * L }, { x: -L, y: g.seatBack.y }, { x: -t.rake - L, y: 0 }];
    draw('rear', 'side', leg);
    bars('rear', leg, W - L, W);
    /* 꺾인 부재를 한 판재에서 따낼 때 — 발끝과 머리를 잇는 선에서 꺾인 곳까지가 더 필요한 폭 */
    const len = Math.hypot(bt.x + t.rake, bt.y), sag = Math.abs((bt.x + t.rake) * g.seatBack.y - bt.y * t.rake) / len;
    add('rear', '뒷다리 · 기둥', 2, [Math.ceil(len) + 10, Math.ceil(L + sag), L], '꺾인 모양을 한 판재에서 따냄', 'side', { x: rearFace(rearTop * 0.86) - L / 2, y: rearTop * 0.86 });
  } else {
    const leg = [{ x: 10, y: 0 }, { x: 10 + L, y: 0 }, { x: 10 + L, y: rearTop }, { x: 10, y: under(10) }];
    draw('rear', 'side', leg);
    bars('rear', leg, W - L, W);
    add('rear', '뒷다리', 2, [Math.ceil(rearTop), L, L], s.slope ? `윗면을 ${s.slope}°로 자름` : '', 'side', { x: 10 + L / 2, y: rearTop * 0.45 });
  }
  pair('rear', 0, rearTop);

  /* 등받이 */
  if (hasBack) {
    const at = (d: number) => g.seatBack.y + Math.cos(lean) * d; // 등받이를 따라 d 만큼 올라간 높이
    const across = (id: string, from: number, w: number, z = W - L) => {
      draw(id, 'front', box(-z, z, at(from), at(from + w)));
      const c = Math.cos(lean), n = Math.sin(lean), m = (L - t.backT) / 2, p = (d: number, back: number): Pt => ({ x: -n * d - c * back, y: at(d) - n * back });
      const cut = [p(from, m), p(from + w, m), p(from + w, m + t.backT), p(from, m + t.backT)];
      draw(id, 'side', cut, true);
      bar(id, `${id}-${Math.round(from)}`, 0, cut, -z, z);
    };
    const low = Math.min(90, s.backH * 0.25), room = s.backH - RAIL_W - 40 - low;
    if (b.back === 'slats' && room >= 60) {
      const n = Math.max(2, Math.floor((inner + 35) / (SLAT_W + 35))), gap = (inner - n * SLAT_W) / (n + 1);
      const mid = (L - SLAT_T) / 2, q = (d: number, back: number): Pt => ({ x: -Math.sin(lean) * d - Math.cos(lean) * back, y: at(d) - Math.sin(lean) * back });
      const slat = [q(low + 40, mid), q(s.backH - RAIL_W, mid), q(s.backH - RAIL_W, mid + SLAT_T), q(low + 40, mid + SLAT_T)];
      for (let i = 0; i < n; i++) { const z = -inner / 2 + gap + i * (SLAT_W + gap); draw('slat', 'front', box(z, z + SLAT_W, at(low + 40), at(s.backH - RAIL_W))); bar('slat', 'slat-' + i, 0, slat, z, z + SLAT_W); }
      across('top', s.backH - RAIL_W, RAIL_W);
      across('low', low, 40);
      add('top', '등받이 윗가로대', 1, [inner + cut(rail), RAIL_W, t.backT], joinText(rail), 'front', { x: 0, y: at(s.backH - RAIL_W / 2) });
      add('low', '등받이 아랫가로대', 1, [inner + cut(rail), 40, t.backT], joinText(rail), 'front', { x: 0, y: at(low + 20) });
      add('slat', '등살', n, [room + 20, SLAT_W, SLAT_T], '위아래 장부 10씩 포함', 'front', { x: -inner / 2 + gap + SLAT_W / 2, y: at(low + 40 + room / 2) });
    } else {
      const n = Math.max(2, Math.round((s.backH - low) / 130)), step = (s.backH - low - RAIL_W) / (n - 1);
      /* 낮은 등받이는 겹치지 않는 개수만 */
      const count = step < RAIL_W + 10 ? 1 : n;
      /* 팔걸이 짜임과 기둥 속에서 만나는 가로대는 가까운 쪽으로 비켜 놓음. 맨 위는 아래로만 */
      const c = Math.cos(lean), gap = 3, armLo = (s.seatH + s.armH - ARM_T - at(0)) / c - gap, armHi = (s.seatH + s.armH - at(0)) / c + gap;
      const clear = (d: number, i: number) => {
        if (!hasArm || d >= armHi || d + RAIL_W <= armLo) return d;
        const down = armLo - RAIL_W, up = armHi;
        return i === 0 || (d - down <= up - d && down >= 0) ? down : up;
      };
      /* 위에서부터 놓되, 비키다가 윗것과 붙거나 판 아래로 내려가면 뺌 */
      const rows: number[] = [];
      for (let i = 0; i < count; i++) { const d = clear(s.backH - RAIL_W - i * step, i); if (!i || (d >= 0 && d + RAIL_W + 10 <= rows[rows.length - 1])) rows.push(d); }
      for (const d of rows) across('top', d, RAIL_W);
      add('top', '등받이 가로대', rows.length, [inner + cut(rail), RAIL_W, t.backT], joinText(rail), 'front', { x: 0, y: at(s.backH - RAIL_W / 2) });
    }
  }

  /* 앞다리 */
  const frontTop = hasArm ? s.seatH + s.armH - ARM_T : under(f2);
  const fleg = [{ x: f1, y: 0 }, { x: f2, y: 0 }, { x: f2, y: frontTop }, { x: f1, y: hasArm ? frontTop : under(f1) }];
  draw('front', 'side', fleg);
  bars('front', fleg, W - L, W);

  /* 에이프런 */
  const sideMid = (rearFace(g.seatBack.y) + f1) / 2, h = t.apronW;
  /* 뒤 어깨는 기운 뒷다리 앞면을 따라 비스듬함 — 재단 길이는 긴 아래쪽 기준 */
  const r1 = rearFace(under(0)), r0 = rearFace(under(0) - h / cos), sideLen = (f1 - Math.min(r0, r1)) / cos;
  const rail1 = [{ x: r0, y: under(r0) - h / cos }, { x: f1, y: under(f1) - h / cos }, { x: f1, y: under(f1) }, { x: r1, y: under(r1) }];
  draw('side', 'side', rail1);
  bars('side', rail1, W - REVEAL - t.apronT, W - REVEAL);
  const fm = f2 - REVEAL - t.apronT, fy = under(f1);
  const fa = box(fm, fm + t.apronT, fy - h, fy);
  draw('apron', 'side', fa, true);
  bar('apron', 'apron-f', 0, fa, -inner / 2, inner / 2);
  /* 뒤 에이프런은 뒷다리 바깥(뒤) 면에서 REVEAL 만큼 들어가고, 다리 기울기를 따라 기움 */
  const ry = under(hasBack ? -L : 10), rx = (y: number) => (hasBack ? rearFace(y) - L + REVEAL : 10 + REVEAL);
  const ra = [{ x: rx(ry - h), y: ry - h }, { x: rx(ry - h) + t.apronT, y: ry - h }, { x: rx(ry) + t.apronT, y: ry }, { x: rx(ry), y: ry }];
  draw('apron', 'side', ra, true);
  bar('apron', 'apron-b', 0, ra, -inner / 2, inner / 2);
  draw('apron', 'front', box(-inner / 2, inner / 2, fy - h, fy));
  pair('side', fy - h, fy, W - REVEAL - t.apronT, W - REVEAL, true);

  /* 버팀대 */
  if (b.stretcher) {
    const y = Math.round(s.seatH * 0.3), x1 = rearFace(y - STR_W / 2), sj = L * 0.5, mid = (x1 + f1) / 2;
    const st = [{ x: x1, y: y - STR_W / 2 }, { x: f1, y: y - STR_W / 2 }, { x: f1, y: y + STR_W / 2 }, { x: rearFace(y + STR_W / 2), y: y + STR_W / 2 }];
    draw('str', 'side', st);
    bars('str', st, W - L / 2 - STR_T / 2, W - L / 2 + STR_T / 2);
    draw('mid', 'side', box(mid - STR_T / 2, mid + STR_T / 2, y - STR_W / 2, y + STR_W / 2), true);
    const z = W - L / 2 - STR_T / 2, dowel = b.frame === 'dowel';
    bar('mid', 'mid', 0, box(mid - STR_T / 2, mid + STR_T / 2, y - STR_W / 2, y + STR_W / 2), -z, z);
    draw('mid', 'front', box(-z, z, y - STR_W / 2, y + STR_W / 2));
    pair('front', 0, frontTop);
    add('front', '앞다리', 2, [Math.ceil(frontTop), L, L], hasArm ? '팔걸이까지 올라감' : s.slope ? `윗면을 ${s.slope}°로 자름` : '', 'side', { x: (f1 + f2) / 2, y: frontTop * 0.12 });
    add('str', '옆 버팀대', 2, [f1 - x1 + (dowel ? 0 : 2 * Math.round(sj)), STR_W, STR_T], dowel ? '양 끝 목심' : `양 끝 장부 ${Math.round(sj)}씩 포함`, 'side', { x: x1 + (f1 - x1) * 0.25, y });
    add('mid', '가운데 버팀대', 1, [2 * z + (dowel ? 0 : 24), STR_W, STR_T], dowel ? '양 끝 목심' : '양 끝 장부 12씩 포함', 'front', { x: 0, y });
  } else {
    pair('front', 0, frontTop);
    add('front', '앞다리', 2, [Math.ceil(frontTop), L, L], hasArm ? '팔걸이까지 올라감' : s.slope ? `윗면을 ${s.slope}°로 자름` : '', 'side', { x: (f1 + f2) / 2, y: frontTop * 0.35 });
  }
  add('apron', '앞 · 뒤 에이프런', 2, [inner + cut(joint), h, t.apronT], joinText(joint), 'front', { x: 0, y: fy - h / 2 });
  add('side', '옆 에이프런', 2, [sideLen + cut(joint), h, t.apronT], joinText(joint) + (s.slope || t.rake ? ' · 어깨를 비스듬히 자름' : ''), 'side', { x: sideMid, y: under(sideMid) - h / 2 });

  /* 앉는 판 — 등받이가 있으면 기둥 사이로 기둥 굵기만큼 더 들어감 */
  const sx = hasBack ? -L : 0, topY = (x: number) => g.seatBack.y + x * tan;
  if (hasBack) draw('seat', 'side', [{ x: sx, y: topY(sx) }, { x: 0, y: topY(0) }, { x: 0, y: under(0) }, { x: sx, y: under(sx) }], true);
  draw('seat', 'side', [{ x: 0, y: topY(0) }, { x: g.seatFront.x, y: s.seatH }, { x: g.seatFront.x, y: under(g.seatFront.x) }, { x: 0, y: under(0) }]);
  /* 위에서 본 판 윤곽 — 기둥과 팔걸이 다리 자리를 귀에서 따냄 */
  const half: [number, number][] = [...(hasBack ? [[sx, W - L], [0, W - L]] : []), [0, W], ...(hasArm ? [[f1, W], [f1, W - L], [g.seatFront.x, W - L]] : [[g.seatFront.x, W]])] as [number, number][];
  const plan = [...half, ...[...half].reverse().map(([x, z]): [number, number] => [x, -z])];
  solids.push({ id: 'seat', key: 'seat', side: 0, a: plan.map(([x, z]): P3 => [x, under(x), z]), b: plan.map(([x, z]): P3 => [x, topY(x), z]) });
  const sz = hasArm ? W - L : W;
  draw('seat', 'front', box(-sz, sz, under(g.seatFront.x), s.seatH));
  add('seat', '앉는 판', 1, [s.seatW, s.seatD + (hasBack ? L / cos : 0), t.seatT], hasBack ? (hasArm ? '네 귀를 다리에 맞춰 따냄' : '뒤 두 귀를 기둥에 맞춰 따냄') : '', 'front', { x: -sz * 0.62, y: (s.seatH + under(g.seatFront.x)) / 2 });

  /* 팔걸이 */
  if (hasArm) {
    const y2 = s.seatH + s.armH, x1 = rearFace(y2), x2 = f2 + 10;
    const arm = [{ x: rearFace(y2 - ARM_T), y: y2 - ARM_T }, { x: x2, y: y2 - ARM_T }, { x: x2, y: y2 }, { x: x1, y: y2 }];
    draw('arm', 'side', arm);
    bars('arm', arm, W - L / 2 - ARM_W / 2, W - L / 2 + ARM_W / 2);
    pair('arm', y2 - ARM_T, y2, W - L / 2 - ARM_W / 2, W - L / 2 + ARM_W / 2);
    add('arm', '팔걸이', 2, [x2 - x1 + (b.rail === 'dowel' ? 0 : rail.deep), ARM_W, ARM_T], b.rail === 'dowel' ? '기둥에 목심' : `기둥 쪽 장부 ${rail.deep} 포함`, 'side', { x: (x1 + x2) / 2, y: y2 - ARM_T / 2 });
  }

  const xs = shapes.filter((q) => q.view === 'side').flatMap((q) => q.pts.map((p) => p.x)), ys = shapes.flatMap((q) => q.pts.map((p) => p.y));
  return { parts, shapes, solids, up: { x: -Math.sin(lean), y: Math.cos(lean) }, under, top: Math.max(...ys), left: Math.min(...xs), right: Math.max(...xs) };
}

/* 굵기 막대로는 보이지 않는, 함께 봐야 아는 것 */
export function cautions(t: Thick, b: Build): string[] {
  const out: string[] = [], j = frameJoint(t, b.frame);
  if (b.frame === 'tenon' && j.deep < 20) out.push(`장부가 다리에 ${j.deep}mm만 들어갑니다. 다리를 굵게 하거나 연귀 장부로 바꾸면 깊어집니다.`);
  if (b.frame === 'miter' && j.deep < 20) out.push(`연귀 장부도 ${j.deep}mm만 들어갑니다. 다리를 굵게 하세요.`);
  if (b.frame === 'dowel' && j.deep < 15) out.push(`목심이 다리에 ${j.deep}mm만 들어갑니다. 다리를 굵게 하세요.`);
  if (b.frame === 'dowel' && !b.stretcher) out.push('목심은 흔들림에 약한 편입니다. 버팀대를 넣어 함께 잡아 주세요.');
  if (b.seat === 'glue') out.push('원목 판을 본드로 붙이면 계절에 따라 늘고 줄다가 갈라질 수 있습니다.');
  if (t.apronT > t.leg - 8) out.push('에이프런이 다리만큼 두껍습니다. 다리를 굵게 하거나 에이프런을 얇게 하세요.');
  return out;
}

export const EMPTY_BUILD: Build = { own: {}, stretcher: false, back: 'slats', frame: 'tenon', seat: 'button', rail: 'tenon' };
const KEYS: BuildKey[] = ['leg', 'rake', 'apronW', 'apronT', 'seatT', 'backT'];
export function readBuild(raw: unknown): Build {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<Build>;
  return {
    own: numbers(v.own, KEYS),
    stretcher: v.stretcher === true,
    back: pick(v.back, ['slats', 'rails']),
    frame: pick(v.frame, FRAME_JOINTS.map((j) => j.key)),
    seat: pick(v.seat, SEAT_JOINTS.map((j) => j.key)),
    rail: pick(v.rail, RAIL_JOINTS.map((j) => j.key)),
  };
}
