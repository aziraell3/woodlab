import { useId } from 'react';
import type { Pt } from '../sim/kit';
import { sideGeometry, type Body, type Sizes } from './model';

/* 앉은 사람 — 마네킹 외곽선. 관절 자리(sideGeometry)에 단순한 덩어리를 붙이고 바깥 선만 남깁니다.
 * 숫자는 모두 키에 대한 비율입니다. 얼굴 · 손가락 같은 세부는 일부러 그리지 않습니다 */

type P = [number, number];
const n = (v: number) => v.toFixed(1);

/* 점들을 지나는 닫힌 곡선. 화면 y = −높이 */
function curve(pts: Pt[]): string {
  const at = (i: number) => pts[(i + pts.length) % pts.length];
  let d = `M${n(pts[0].x)} ${n(-pts[0].y)}`;
  pts.forEach((p, i) => {
    const a = at(i - 1), q = at(i + 1), b = at(i + 2);
    d += `C${n(p.x + (q.x - a.x) / 6)} ${n(-p.y - (q.y - a.y) / 6)} ${n(q.x - (b.x - p.x) / 6)} ${n(-q.y + (b.y - p.y) / 6)} ${n(q.x)} ${n(-q.y)}`;
  });
  return d + 'Z';
}

/* from 에서 to 로 가는 축 위의 점들. [축을 따라 0~1, 오른쪽으로 벗어난 비율] — 앉은 사람은 오른쪽(+x)을 봄 */
function along(from: Pt, to: Pt, H: number, pts: P[]): Pt[] {
  const l = Math.hypot(to.x - from.x, to.y - from.y) || 1, ux = (to.x - from.x) / l, uy = (to.y - from.y) / l;
  return pts.map(([t, f]) => ({ x: from.x + ux * l * t + uy * f * H, y: from.y + uy * l * t - ux * f * H }));
}
const mirror = (half: P[]): P[] => [...half, ...half.filter(([x]) => x > 0).reverse().map(([x, y]): P => [-x, y])];

/* 덩어리들의 바깥 선만 — 자기 안쪽과, 앞에 놓인 덩어리에 가려진 곳을 가림. layers 는 뒤에서 앞으로 */
function Outline({ layers }: { layers: string[][] }) {
  const id = useId();
  return (
    <g className="mc-person">
      {layers.map((parts, i) => (
        <g key={i}>
          <mask id={id + i} maskUnits="userSpaceOnUse" x={-3000} y={-3000} width={6000} height={6000}>
            <path fill="#fff" d="M-3000-3000h6000v6000h-6000z" />
            {layers.slice(i).flat().map((d, k) => <path key={k} fill="#000" d={d} />)}
          </mask>
          <g mask={`url(#${id + i})`}>{parts.map((d, k) => <path key={k} className="line" d={d} />)}</g>
        </g>
      ))}
    </g>
  );
}

const TORSO: P[] = [[-0.13, -0.028], [0, -0.062], [0.35, -0.05], [0.72, -0.06], [0.97, -0.045], [1.09, -0.008], [1.03, 0.032], [0.76, 0.06], [0.4, 0.055], [0.05, 0.057], [-0.13, 0.025]];
const NECK: P[] = [[-0.15, -0.03], [0.35, -0.026], [0.8, -0.028], [0.8, 0.024], [0.4, 0.022], [-0.1, 0.028]];
const HEAD_SIDE: P[] = [[0, 0.066], [0.036, 0.051], [0.051, 0.016], [0.047, -0.02], [0.035, -0.05], [0.018, -0.061], [-0.006, -0.051], [-0.033, -0.036], [-0.051, 0.004], [-0.038, 0.047]];
const HEAD_FRONT: P[] = [[0, 0.066], [0.03, 0.053], [0.043, 0.018], [0.039, -0.02], [0.024, -0.05], [0, -0.062]];
const UPPER_ARM: P[] = [[-0.15, 0], [-0.06, 0.025], [0.2, 0.031], [0.6, 0.025], [1, 0.021], [1.11, 0], [1, -0.021], [0.6, -0.024], [0.2, -0.03], [-0.06, -0.025]];
const FOREARM: P[] = [[-0.12, 0], [0, 0.021], [0.35, 0.022], [0.8, 0.016], [1.15, 0.017], [1.36, 0], [1.15, -0.014], [0.8, -0.014], [0.35, -0.021], [0, -0.021]];
const SHIN: P[] = [[-0.12, 0], [0, -0.037], [0.3, -0.034], [0.7, -0.023], [1.08, -0.021], [1.08, 0.021], [0.7, 0.023], [0.3, 0.039], [0, 0.034]];
const FOOT: P[] = [[-0.032, 0.005], [-0.036, 0.024], [-0.021, 0.052], [0.022, 0.054], [0.06, 0.034], [0.1, 0.022], [0.113, 0.011], [0.104, 0.004], [0.04, 0.004]];

/** 서 있는 자세처럼 의자에서 나오지 않는 관절 자리 */
export type Pose = Pick<ReturnType<typeof sideGeometry>, 'hip' | 'knee' | 'ankle' | 'shoulder' | 'head' | 'elbow' | 'hand' | 'sole'>;

export function PersonSide({ body, sizes, stand }: { body: Body; sizes: Sizes; stand?: Pose }) {
  const g = stand ?? sideGeometry(body, sizes), H = body.height;
  const from = (o: Pt, pts: P[]): Pt[] => pts.map(([x, y]) => ({ x: o.x + x * H, y: o.y + y * H }));
  const knee = (0.036 * H) / Math.hypot(g.knee.x - g.hip.x, g.knee.y - g.hip.y); // 무릎이 관절보다 앞으로 나온 만큼
  /* 넓적다리 — 아래는 앉는 면에 닿아 평평함 */
  const thigh: P[] = [[-0.2, 0], [-0.1, 0.0425], [0.5, 0.0425], [0.95, 0.039], [1 + knee, 0], [0.95, -0.037], [0.5, -0.046], [0, -0.054], [-0.16, -0.034]];
  /* 팔걸이가 없으면 손을 넓적다리에 얹음 */
  const hx = g.elbow.x + 0.155 * H, top = g.hip.y + ((g.knee.y - g.hip.y) * (hx - g.hip.x)) / (g.knee.x - g.hip.x) + 0.056 * H;
  const hand = stand || sizes.armH ? g.hand : { x: hx, y: Math.min(g.elbow.y, top) };
  return (
    <Outline layers={[
      [curve(along(g.hip, g.shoulder, H, TORSO)), curve(along(g.shoulder, g.head, H, NECK)), curve(from(g.head, HEAD_SIDE)), curve(along(g.hip, g.knee, H, thigh.map(([t, f]): P => [t, -f]))), curve(along(g.knee, g.ankle, H, SHIN)), curve(from({ x: g.ankle.x, y: g.sole }, FOOT))],
      [curve(along(g.shoulder, g.elbow, H, UPPER_ARM)), curve(along(g.elbow, hand, H, FOREARM))],
    ]} />
  );
}

export function PersonFront({ body, sizes: s, stand }: { body: Body; sizes: Sizes; stand?: Pose }) {
  const g = stand ?? sideGeometry(body, s), H = body.height;
  const hw = body.hip / 2 / H, kx = body.hip * 0.27, S = g.shoulder.y, K = g.knee.y;
  const at = (x: number, y: number, pts: P[], k = 1): Pt[] => pts.map(([a, b]) => ({ x: x + a * H * k, y: y + b * H }));
  const drop = (g.hip.y - S) / H, up = (g.head.y - S) / H, shin = (g.sole - K) / H;
  const torso = mirror([[0, 0.036], [0.05, 0.027], [0.088, 0.016], [0.112, 0.003], [0.108, -0.035], [0.088, drop * 0.36], [Math.min(0.08, hw * 0.88), drop * 0.62], [hw * 0.98, drop * 0.95], [hw * 0.8, drop - 0.04], [0, drop - 0.045]]);
  const neck: P[] = [[-0.024, up], [0.024, up], [0.026, up * 0.45], [0.036, 0.01], [-0.036, 0.01], [-0.026, up * 0.45]];
  /* 넓적다리는 보는 쪽으로 뻗어 있으므로 무릎부터 아래만 보임 */
  const lower: P[] = [[0.042, 0], [0.037, shin * 0.25], [0.031, shin * 0.55], [0.022, shin * 0.82], [0.03, shin * 0.95], [0.026, shin + 0.004], [-0.024, shin + 0.004], [-0.027, shin * 0.95], [-0.021, shin * 0.82], [-0.029, shin * 0.55], [-0.036, shin * 0.25], [-0.041, 0]];
  const rise = (g.hip.y - K) / H; // 서 있으면 넓적다리까지 다 보임
  const leg: P[] = stand ? [[0, rise + 0.02], [0.045, rise], [0.047, rise * 0.6], ...lower, [-0.046, rise * 0.6], [-0.05, rise]] : [[0, 0.043], [0.032, 0.031], ...lower, [-0.031, 0.031]];
  const sh = 0.109 * H, ex = !stand && s.armH ? Math.max(sh, Math.min(sh + 0.06 * H, s.seatW / 2 - 20)) : sh + 0.02 * H;
  const both = (f: (k: 1 | -1) => Pt[]) => [curve(f(-1)), curve(f(1))];
  /* 손 — 팔걸이가 있으면 그 위에서 보는 쪽으로, 없으면 무릎 위에 */
  const elbow = { x: ex, y: g.elbow.y }, hand = stand ? { x: sh, y: g.hand.y } : { x: kx + 0.012 * H, y: Math.min(g.elbow.y - 0.03 * H, K + 0.03 * H) };
  const arm = [along({ x: sh, y: S - 0.019 * H }, elbow, H * 0.86, UPPER_ARM)];
  if (stand || !s.armH) arm.push(along(elbow, hand, H, [[-0.12, 0], [0, 0.019], [0.5, 0.019], [1, 0.02], [1.22, 0], [1, -0.02], [0.5, -0.019], [0, -0.019]]));
  return (
    <Outline layers={[
      [curve(at(0, S, torso)), curve(at(0, S, neck)), curve(at(0, g.head.y, mirror(HEAD_FRONT)))],
      both((k) => at(k * kx, K, leg, k)),
      ...([-1, 1] as const).map((k) => arm.map((q) => curve(q.map((p) => ({ x: p.x * k, y: p.y }))))),
    ]} />
  );
}
