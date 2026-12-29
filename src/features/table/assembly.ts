/* 나만의 테이블 — 조립. 짧은 쪽 틀 두 개를 만들고, 긴 부재로 이어 닫은 뒤 상판을 얹습니다. 자리는 structure.ts 와 같음 */
import { tongue, type Assembly, type AssemblyStep, type Cut, type End, type Loft, type Move, type Piece } from '../sim/assembly.ts';
import { frameJoint, type P3 } from '../sim/kit.ts';
import type { Sizes, Use } from './model.ts';
import { structure, type Build, type Thick } from './structure.ts';

const none: P3 = [0, 0, 0];

export function assembly(use: Use, s: Sizes, t: Thick, b: Build): Assembly {
  const f = structure(use, s, t, b), U = f.under, j = frameJoint(t, b.frame), dowel = j.kind === 'dowel';
  const cross = f.crossAt.length > 0, str = f.bodies.some((x) => x.id === 'str');
  const plan = ['near', 'far', 'long', 'close', 'top', 'fix'], at = (k: string) => plan.indexOf(k);
  const moveOf = (id: string, key: string): Move => {
    if (id === 'leg') return key[4] === 'n' ? { step: at('near'), from: 0, to: 0.45, path: [[-200, 0, 0], none] } : { step: at('far'), from: 0, to: 1, path: [[220, 0, 0], none] };
    if (id === 'short' || id === 'str') return { step: at('near'), from: 0.4, to: 1, path: [[220, 0, 0], none] };
    if (id === 'cross') return { step: at('long'), from: 0, to: 0.4, path: [[0, 200, 0], none] };
    if (id === 'long') return { step: at('long'), from: cross ? 0.35 : 0, to: cross ? 0.8 : 0.7, path: [[key === 'long-n' ? -240 : 240, 0, 0], none] };
    if (id === 'mid') return { step: at('long'), from: 0.6, to: 1, path: [[-(s.depth / 2 + 200), 0, 0], none] };
    return { step: at('top'), from: 0, to: 1, path: [[0, 320, 0], none] };
  };

  const pieces = new Map<string, Piece>();
  for (const x of f.bodies) pieces.set(x.key, { id: x.id, key: x.key, side: x.side, grain: x.grain, lofts: [...x.lofts], holes: [], move: moveOf(x.id, x.key) });
  const join = (key: string, into: string, e: End, dir: P3, c: Cut) => {
    const r = tongue(e, dir, c);
    pieces.get(key)!.lofts.push(...r.lofts);
    pieces.get(into)!.holes.push(...r.holes);
  };

  /* ── 짜임 ── */
  const frameCut = (long: 0 | 1): Cut => (dowel ? { deep: j.deep, t: j.t, low: 0, high: 0, pegs: j.count } : { deep: j.deep, t: j.t, low: 5, high: 10, long: j.kind === 'miter' ? long : undefined });
  const small = (deep: number, th = 7): Cut => (dowel ? { deep, t: 8, low: 0, high: 0, pegs: 1 } : { deep, t: th, low: 4, high: 6 });
  for (const x of f.bodies) {
    const { a, b: z } = x.lofts[0], lr = x.side < 0 ? 'l' : 'r'; // a · z 는 z 가 작은 쪽 · 큰 쪽 윤곽 [뒤아래 · 앞아래 · 앞위 · 뒤위]
    if (x.id === 'long') {
      const k = x.key[5], long = k === 'n' ? 0 : 1; // 바깥 면이 긴 쪽
      join(x.key, `leg-${k}l`, a as End, [0, 0, -1], frameCut(long));
      join(x.key, `leg-${k}r`, z as End, [0, 0, 1], frameCut(long));
    } else if (x.id === 'short' || x.id === 'str') {
      const c = () => (x.id === 'short' ? frameCut(x.side < 0 ? 0 : 1) : small(f.strDeep));
      join(x.key, `leg-n${lr}`, [a[0], z[0], z[3], a[3]], [-1, 0, 0], c());
      join(x.key, `leg-f${lr}`, [a[1], z[1], z[2], a[2]], [1, 0, 0], c());
    } else if (x.id === 'cross') {
      join(x.key, 'long-n', [a[0], z[0], z[3], a[3]], [-1, 0, 0], small(f.crossDeep));
      join(x.key, 'long-f', [a[1], z[1], z[2], a[2]], [1, 0, 0], small(f.crossDeep));
    } else if (x.id === 'mid') {
      join(x.key, 'str-l', a as End, [0, 0, -1], small(12));
      join(x.key, 'str-r', z as End, [0, 0, 1], small(12));
    }
  }

  /* ── 상판 고정 ── 에이프런 안쪽 면마다. 축 along 을 따라 c 자리에, 안쪽 면 face 에서 판 안쪽(inward)으로 */
  const fixAt = (into: string, key: string, along: 'x' | 'z', c: number, face: number, inward: 1 | -1) => {
    const p = (l: number, y: number, d: number): P3 => (along === 'x' ? [c + l, y, face + d * inward] : [face + d * inward, y, c + l]);
    const box = (w: number, y1: number, y2: number, d1: number, d2: number, tone: Loft['tone']): Loft => {
      const r = (d: number): P3[] => [p(-w, y1, d), p(w, y1, d), p(w, y2, d), p(-w, y2, d)];
      return { a: r(d1), b: r(d2), tone };
    };
    const hole = (w: number, y1: number, y2: number) => pieces.get(into)!.holes.push(box(w, y1, y2, 0.4, 1, undefined).a);
    const move = (path: P3[]): Move => ({ step: at('fix'), from: 0.15, to: 0.75, path }), away = (d: number, y: number): P3 => (along === 'x' ? [0, y, d * inward] : [d * inward, y, 0]);
    let lofts: Loft[], path: P3[];
    if (b.top === 'button') {
      lofts = [box(15, U - 19, U, 2, 36, 'peg'), box(15, U - 19, U - 13, -7, 2, 'peg')];
      hole(20, U - 20, U - 12);
      path = [away(14, -160), away(14, 0), none];
    } else if (b.top === 'clip') {
      lofts = [box(9, U - 13, U - 11, -7, 8, 'metal'), box(9, U - 13, U, 6, 8, 'metal'), box(9, U - 2, U, 8, 32, 'metal')];
      hole(16, U - 15, U - 10);
      path = [away(14, -160), away(14, 0), none];
    } else {
      const mid = -t.apronT / 2, ring = (y: number, r: number): P3[] => Array.from({ length: 12 }, (_, i) => p(Math.cos((i * Math.PI) / 6) * r, y, mid + Math.sin((i * Math.PI) / 6) * r));
      const y1 = U - t.apronW + 14;
      lofts = [{ a: ring(y1, 2.5), b: ring(U + t.topT * 0.6, 2.5), tone: 'metal', round: true }, { a: ring(y1 - 3, 5), b: ring(y1, 5), tone: 'metal', round: true }];
      const y = U - t.apronW - 0.4;
      pieces.get(into)!.holes.push([p(-9, y, mid - 5), p(9, y, mid - 5), p(9, y, mid + 5), p(-9, y, mid + 5)]);
      path = [away(0, -t.apronW - 80), none];
    }
    pieces.set(key, { id: 'fix', key, side: 0, grain: b.top === 'button' ? away(1, 0) : none, lofts, holes: [], move: move(path) });
  };
  /* 긴 쪽은 가운데 가로대 사이마다 둘 — 가로대와 겹치지 않음 */
  const inner = f.bodies.find((x) => x.key === 'long-n')!.lofts[0], z0 = inner.a[0][2], z1 = inner.b[0][2], bays = f.crossAt.length + 1;
  for (const k of ['n', 'f'] as const) {
    const r = f.bodies.find((x) => x.key === 'long-' + k)!.lofts[0].a, face = k === 'n' ? r[1][0] : r[0][0];
    for (let i = 0; i < bays; i++) for (const q of [0.25, 0.75]) fixAt('long-' + k, `fix-${k}${i}${q}`, 'z', z0 + ((z1 - z0) * (i + q)) / bays, face, k === 'n' ? 1 : -1);
  }
  for (const k of ['l', 'r'] as const) {
    const x = f.bodies.find((q) => q.key === 'short-' + k)!.lofts[0], face = k === 'l' ? x.b[0][2] : x.a[0][2];
    for (const q of [0.3, 0.7]) fixAt('short-' + k, `fix-${k}${q}`, 'x', x.a[0][0] + (x.a[1][0] - x.a[0][0]) * q, face, k === 'l' ? 1 : -1);
  }

  /* ── 말 ── */
  const into = `${dowel ? '목심이' : '장부가'} 다리 속으로 ${j.deep}mm`;
  const words: Record<string, [string, string]> = {
    near: ['앞다리에 짧은 부재 끼우기', `${into} 들어갑니다. 왼쪽과 오른쪽 틀을 따로 만듭니다.`],
    far: ['뒷다리 끼우기', '짧은 부재의 반대쪽 끝에 다리를 끼웁니다. 짧은 쪽 틀 두 개가 됩니다.'],
    long: ['긴 부재 놓기', (cross ? '가운데 가로대를 두 긴 에이프런 사이에 먼저 끼웁니다.' : '긴 에이프런 둘을 두 틀 사이에 맞춥니다.') + (str ? ' 긴 버팀대도 함께 놓습니다.' : '')],
    close: ['양쪽 틀 닫기', '긴 부재의 짜임이 한꺼번에 들어갑니다. 클램프로 조이고 대각선 두 길이가 같은지 잽니다.'],
    top: ['상판 얹기', '네 변의 내민 길이가 같게 맞춥니다. 본드는 바르지 않습니다.'],
    fix: {
      button: ['나무 단추로 고정하기', '단추를 에이프런 홈에 걸고 상판에 나사로 조입니다. 긴 쪽은 상판이 움직일 틈을 남깁니다.'],
      clip: ['Z 철물로 고정하기', '철물을 에이프런 홈에 걸고 상판에 나사로 조입니다. 긴 쪽은 상판이 움직일 틈을 남깁니다.'],
      screw: ['나사로 고정하기', '에이프런의 길쭉한 구멍으로 상판까지 나사를 조입니다.'],
    }[b.top] as [string, string],
  };
  const all = [...pieces.values()];
  const steps = plan.map((k, i): AssemblyStep => {
    const ids = [...new Set(all.filter((p) => p.move.step === i).map((p) => p.id))];
    const parts = ids.map((id) => {
      const part = f.parts.find((p) => p.id === id);
      return { id, no: part?.no, name: part?.name ?? { button: '나무 단추', clip: 'Z 철물', screw: '나사' }[b.top], qty: all.filter((p) => p.id === id && p.move.step === i).length };
    });
    return { title: words[k][0], how: words[k][1], parts };
  });
  return { pieces: all, steps, spread: Math.max(140, t.leg + 80), close: at('close'), fix: at('fix') };
}
