/* 나만의 의자 — 조립. 구조(structure.ts)의 부재에 장부 · 목심 · 구멍을 붙이고, 끼우는 순서와 길을 정합니다.
 * 자리는 structure.ts 와 같음 — x 앞쪽 · y 위 · z 옆. 단위 mm */
import type { Body, Sizes } from './model.ts';
import { add, tongue, unit, type Assembly, type AssemblyStep, type Cut, type End, type Loft, type Move, type Piece } from '../sim/assembly.ts';
import { frameJoint, type P3, type Solid } from '../sim/kit.ts';
import { ARM_T, ARM_W, railJoint, structure, type Build, type Thick } from './structure.ts';

export function assembly(body: Body, s: Sizes, t: Thick, b: Build): Assembly {
  const frame = structure(body, s, t, b), { solids, up, under } = frame;
  const fj = frameJoint(t, b.frame), rj = railJoint(t, b.rail);
  const hasArm = s.armH > 0, slats = solids.some((x) => x.id === 'slat'), rails = solids.some((x) => x.id === 'top');
  const spread = Math.max(120, t.leg + 60);

  /* ── 순서 ── 팔걸이가 있으면 앉는 판은 틀을 닫기 전에 넣어야 함(닫은 뒤에는 앞다리와 팔걸이에 막힘) */
  const plan = ['side', 'front', ...(slats ? ['back'] : []), 'cross', ...(hasArm ? ['seat'] : []), 'close', ...(hasArm ? [] : ['seat']), ...(b.seat === 'glue' ? [] : ['fix'])];
  const at = (k: string) => plan.indexOf(k);
  const slope = unit([0, under(0), 0], [100, under(100), 0]);
  const lift: P3 = [0, 22, 0], far = add(lift, slope, s.seatD * 0.8 + 120);
  const U = (k: number): P3 => [up.x * k, up.y * k, 0];
  const none: P3 = [0, 0, 0];
  const moves: Record<string, Move> = {
    rear: { step: at('side'), from: 0, to: 0.45, path: [[-200, 0, 0], none] },
    side: { step: at('side'), from: 0.4, to: 1, path: [[220, 0, 0], none] },
    str: { step: at('side'), from: 0.4, to: 1, path: [[220, 0, 0], none] },
    front: { step: at('front'), from: 0, to: 1, path: hasArm ? [[200, 0, 0], [200, 0, 0], none] : [[200, 0, 0], none] },
    arm: { step: at('front'), from: 0, to: 1, path: [[200, 130, 0], [200, 0, 0], none] },
    low: { step: at('back'), from: 0, to: 0.35, path: [[220, 0, 0], none] },
    slat: { step: at('back'), from: 0.25, to: 0.7, path: [U(200), none] },
    top: slats ? { step: at('back'), from: 0.6, to: 1, path: [U(200), none] } : { step: at('cross'), from: 0, to: 1, path: [[-220, 0, 0], none] },
    mid: { step: at('cross'), from: 0, to: 1, path: [[300, 0, 0], none] },
    seat: { step: at('seat'), from: 0, to: 1, path: [far, lift, none] },
  };

  const pieces = new Map<string, Piece>();
  const longest = (x: Solid): P3 => {
    if (x.id === 'seat') return [0, 0, 1]; // 앉는 판 결은 옆으로
    if (x.id === 'rear' || x.id === 'front') return [0, 1, 0];
    if (x.id === 'slat') return [up.x, up.y, 0];
    return x.side ? unit(x.a[0], x.a[1]) : [0, 0, 1];
  };
  for (const x of solids) {
    const move = x.key === 'apron-f' ? { step: at('cross'), from: 0, to: 1, path: [[220, 0, 0], none] as P3[] }
      : x.key === 'apron-b' ? { step: at('cross'), from: 0, to: 1, path: [[-220, 0, 0], none] as P3[] } : moves[x.id];
    pieces.set(x.key, { id: x.id, key: x.key, side: x.side, grain: longest(x), lofts: [{ a: x.a, b: x.b }], holes: [], move });
  }
  const join = (key: string, into: string, e: End, dir: P3, c: Cut) => {
    const r = tongue(e, dir, c);
    pieces.get(key)?.lofts.push(...r.lofts);
    pieces.get(into)?.holes.push(...r.holes);
  };

  /* ── 짜임 ── */
  const frameCut = (long?: 0 | 1): Cut => (fj.kind === 'dowel' ? { deep: fj.deep, t: fj.t, low: 0, high: 0, pegs: fj.count } : { deep: fj.deep, t: fj.t, low: 5, high: 10, long: fj.kind === 'miter' ? long : undefined });
  const railCut = (): Cut => (rj.kind === 'dowel' ? { deep: rj.deep, t: rj.t, low: 0, high: 0, pegs: rj.count } : { deep: rj.deep, t: rj.t, low: 5, high: 10 });
  const strCut = (deep: number): Cut => (fj.kind === 'dowel' ? { deep, t: 6, low: 0, high: 0, pegs: 1 } : { deep, t: 6, low: 3, high: 3 });
  for (const x of solids) {
    const { a, b: z } = x; // 옆모습 윤곽 네 점: 가로 부재는 단면, 옆 부재는 [뒤아래 · 앞아래 · 앞위 · 뒤위]
    if (x.id === 'apron') {
      const leg = x.key === 'apron-f' ? 'front' : 'rear', long = x.key === 'apron-f' ? 1 : 0; // 바깥쪽이 긴 쪽
      join(x.key, leg + '-l', a as End, [0, 0, -1], frameCut(long));
      join(x.key, leg + '-r', z as End, [0, 0, 1], frameCut(long));
    } else if (x.id === 'top' || x.id === 'low') {
      /* 단면이 [앞아래 · 앞위 · 뒤위 · 뒤아래] 차례 */
      const end = (r: P3[]): End => [r[0], r[3], r[2], r[1]];
      join(x.key, 'rear-l', end(a), [0, 0, -1], railCut());
      join(x.key, 'rear-r', end(z), [0, 0, 1], railCut());
    } else if (x.id === 'mid') {
      join(x.key, 'str-l', a as End, [0, 0, -1], strCut(12));
      join(x.key, 'str-r', z as End, [0, 0, 1], strCut(12));
    } else if (x.id === 'side' || x.id === 'str') {
      const lr = x.side < 0 ? '-l' : '-r', long = x.side < 0 ? 0 : 1, c = () => (x.id === 'side' ? frameCut(long) : strCut(Math.round(t.leg * 0.5)));
      const d = unit(a[0], a[1]);
      join(x.key, 'front' + lr, [a[1], z[1], z[2], a[2]], d, c());
      join(x.key, 'rear' + lr, [a[0], z[0], z[3], a[3]], [-d[0], -d[1], 0], c());
    } else if (x.id === 'slat') {
      const c: Cut = { deep: 10, t: 6, low: 5, high: 5 }, low = solids.find((q) => q.id === 'low')!.key, top = solids.find((q) => q.id === 'top')!.key;
      join(x.key, low, [a[0], a[3], z[3], z[0]], [-up.x, -up.y, 0], c);
      join(x.key, top, [a[1], a[2], z[2], z[1]], [up.x, up.y, 0], c);
    } else if (x.id === 'arm') {
      /* 눕혀서 u = 높이(두께 24), v = 옆(폭 50). 기둥 폭 안에 들게 양옆 턱을 둠 */
      const shoulder = (ARM_W - Math.min(t.leg - 12, 28)) / 2, e: End = [a[0], a[3], z[3], z[0]];
      /* 앞다리 머리에서 팔걸이로 올라가는 목심 하나 */
      const lr = x.side < 0 ? '-l' : '-r', leg = solids.find((q) => q.key === 'front' + lr)!;
      join(leg.key, x.key, [leg.a[2], leg.a[3], leg.b[3], leg.b[2]], [0, 1, 0], { deep: 16, t: 10, low: 0, high: 0, pegs: 1 });
      join(x.key, 'rear' + lr, e, [-1, 0, 0], rj.kind === 'dowel' ? { deep: rj.deep, t: rj.t, low: 0, high: 0, pegs: 2 } : { deep: rj.deep, t: Math.min(rj.t, ARM_T / 3), low: shoulder, high: shoulder });
    }
  }

  /* ── 앉는 판 고정 — 옆 에이프런마다 두 개 ── */
  if (b.seat !== 'glue') {
    const side = solids.find((x) => x.key === 'side-r')!, [x0, x1] = [side.a[3][0], side.a[2][0]];
    const zi = side.a[0][2], zc = zi + t.apronT / 2;
    for (const k of [-1, 1] as const) for (const q of [0.22, 0.78]) {
      const cx = x0 + (x1 - x0) * q, key = `fix${k}${q}`;
      if (b.seat === 'button') {
        const slab = (w: number, h1: number, h2: number, za: number, zb: number): Loft => {
          const r = [[cx - w, h1], [cx + w, h1], [cx + w, h2], [cx - w, h2]];
          return { a: r.map(([x, h]): P3 => [x, under(x) - h, za * k]), b: r.map(([x, h]): P3 => [x, under(x) - h, zb * k]), tone: 'peg' };
        };
        pieces.set(key, { id: 'fix', key, side: 0, grain: [0, 0, 1], lofts: [slab(14, 0, 19, zi - 34, zi - 2), slab(14, 13, 19, zi - 2, zi + 6)], holes: [], move: { step: at('fix'), from: 0.2, to: 0.75, path: [[0, -150, -14 * k], [0, 0, -14 * k], none] } });
        pieces.get(k < 0 ? 'side-l' : 'side-r')!.holes.push(slab(18, 12, 20, zi - 0.4, zi).a);
      } else {
        const ring = (y: number, r: number): P3[] => Array.from({ length: 12 }, (_, i): P3 => [cx + Math.cos((i * Math.PI) / 6) * r, y, zc * k + Math.sin((i * Math.PI) / 6) * r]);
        const y2 = under(cx) + t.seatT * 0.6, y1 = under(cx) - t.apronW + 14;
        pieces.set(key, { id: 'fix', key, side: 0, grain: none, lofts: [{ a: ring(y1, 2.5), b: ring(y2, 2.5), tone: 'metal', round: true }, { a: ring(y1 - 3, 5), b: ring(y1, 5), tone: 'metal', round: true }], holes: [], move: { step: at('fix'), from: 0.2, to: 0.75, path: [[0, -t.apronW - 70, 0], none] } });
        const y0 = under(cx) - t.apronW - 0.4;
        pieces.get(k < 0 ? 'side-l' : 'side-r')!.holes.push([[cx - 9, y0, (zc - 5) * k], [cx + 9, y0, (zc - 5) * k], [cx + 9, y0, (zc + 5) * k], [cx - 9, y0, (zc + 5) * k]]);
      }
    }
  }

  /* ── 말 ── */
  const into = fj.kind === 'dowel' ? `목심이 다리 속으로 ${fj.deep}mm` : `장부가 다리 속으로 ${fj.deep}mm`;
  const words: Record<string, [string, string]> = {
    side: ['뒷다리에 옆 부재 끼우기', `${into} 들어갑니다. 왼쪽과 오른쪽 틀을 따로 만듭니다.`],
    front: [hasArm ? '앞다리와 팔걸이 끼우기' : '앞다리 끼우기', hasArm ? '팔걸이를 앞다리 위에 목심(지름 10)으로 먼저 붙이고, 둘을 함께 뒤로 밀어 넣습니다.' : '옆 부재의 반대쪽 끝을 앞다리에 끼웁니다. 옆 틀 두 개가 됩니다.'],
    back: ['등판 짜기', '등살을 아랫가로대에 꽂고 윗가로대를 덮습니다.'],
    cross: ['가로 부재 놓기', rails && !slats ? '에이프런과 등받이 가로대를 두 틀 사이에 맞춥니다.' : '앞뒤 에이프런을 두 틀 사이에 맞춥니다.'],
    seat: hasArm ? ['앉는 판 미리 넣기', '틀을 닫으면 앞다리와 팔걸이에 막히므로 지금 넣어 둡니다.'] : ['앉는 판 얹기', (s.backH ? '앞에서 밀어 기둥 사이로 넣고 내려놓습니다.' : '앞에서 밀어 다리 위에 내려놓습니다.') + (b.seat === 'glue' ? ' 에이프런 윗면에 본드를 바릅니다.' : '')],
    close: ['양쪽 틀 닫기', '가로 부재의 짜임이 한꺼번에 들어갑니다. 클램프로 조이고 대각선 두 길이가 같은지 잽니다.'],
    fix: b.seat === 'button' ? ['나무 단추로 고정하기', '단추를 에이프런 홈에 걸고 앉는 판에 나사로 조입니다.'] : ['나사로 고정하기', '에이프런 아래에서 앉는 판까지 나사를 조입니다.'],
  };
  const all = [...pieces.values()];
  const steps = plan.map((k, i): AssemblyStep => {
    const ids = [...new Set(all.filter((p) => p.move.step === i).map((p) => p.id))];
    const parts = ids.map((id) => {
      const part = frame.parts.find((p) => p.id === id);
      return { id, no: part?.no, name: part?.name ?? (b.seat === 'button' ? '나무 단추' : '나사'), qty: all.filter((p) => p.id === id).length };
    });
    return { title: words[k][0], how: words[k][1], parts };
  });
  return { pieces: all, steps, spread, close: at('close'), fix: at('fix') };
}
