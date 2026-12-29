import { REVEAL, type Joint, type P3 } from './kit';

/* 짜임 그림 — 벌려 놓은 모습(입체)과 다 끼운 단면. 1칸 = 1mm */
// 자리는 x 오른쪽 · y 위 · z 앞
const iso = ([x, y, z]: P3): [number, number] => [(x - z) * 0.866, (x + z) * 0.5 - y];
const face = (pts: P3[]) => 'M' + pts.map((p) => iso(p).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';

/* 보이는 세 면(위 · 앞 · 오른쪽)만 그린 상자 */
function Box({ a, b, className }: { a: P3; b: P3; className: string }) {
  const [x1, y1, z1] = a, [x2, y2, z2] = b;
  return (
    <g className={className}>
      <path className="t" d={face([[x1, y2, z1], [x2, y2, z1], [x2, y2, z2], [x1, y2, z2]])} />
      <path className="f" d={face([[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]])} />
      <path className="r" d={face([[x2, y1, z1], [x2, y1, z2], [x2, y2, z2], [x2, y2, z1]])} />
    </g>
  );
}

const pegRows = (w: number, count: number) => Array.from({ length: count }, (_, i) => (w * (i + 1)) / (count + 1));

/* 기둥(왼쪽)에서 띠(오른쪽)를 빼낸 모습 */
export function JointApart({ leg, w, t, joint, inset, label }: { leg: number; w: number; t: number; joint: Joint; /** 띠 가운데가 기둥 앞면에서 들어간 거리 */ inset: number; label: string }) {
  const H = w + 70, y0 = 35, zc = leg - inset, half = joint.t / 2, out = joint.kind === 'dowel' ? 20 : joint.deep;
  const x0 = leg + 28 + out, len = 85, ty = y0 + 5;
  const corners = [[0, H, leg], [0, 0, leg], [leg, 0, leg], [0, H, 0], [x0 + len, y0, zc + t / 2], [x0 + len, y0 + w, zc - t / 2]].map((p) => iso(p as P3));
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]), pad = 8;
  const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2];
  return (
    <svg className="mc-joint" viewBox={box.join(' ')} role="img" aria-label={label}>
      <Box a={[0, 0, 0]} b={[leg, H, leg]} className="wood a" />
      {joint.kind === 'dowel'
        ? pegRows(w, joint.count).map((d) => { const [cx, cy] = iso([leg, y0 + d, zc]); return <ellipse key={d} className="hole" cx={cx} cy={cy} rx={half * 0.8} ry={half * 1.1} />; })
        : <path className="hole" d={face([[leg, ty, zc - half], [leg, ty, zc + half], [leg, ty + joint.w, zc + half], [leg, ty + joint.w, zc - half]])} />}
      {joint.kind === 'dowel'
        ? pegRows(w, joint.count).map((d) => { const p = iso([x0 - out, y0 + d, zc]), q = iso([x0 + 2, y0 + d, zc]); return <path key={d} className="peg" style={{ strokeWidth: joint.t }} d={`M${p}L${q}`} />; })
        : joint.kind === 'miter'
          ? (
            <g className="wood c">
              <path className="t" d={face([[x0 - out + joint.t, ty + joint.w, zc - half], [x0, ty + joint.w, zc - half], [x0, ty + joint.w, zc + half], [x0 - out, ty + joint.w, zc + half]])} />
              <path className="f" d={face([[x0 - out, ty, zc + half], [x0, ty, zc + half], [x0, ty + joint.w, zc + half], [x0 - out, ty + joint.w, zc + half]])} />
            </g>
          )
          : <Box a={[x0 - out, ty, zc - half]} b={[x0, ty + joint.w, zc + half]} className="wood c" />}
      <Box a={[x0, y0, zc - t / 2]} b={[x0 + len, y0 + w, zc + t / 2]} className="wood b" />
    </svg>
  );
}

/* 다리 속을 위에서 자른 단면 — 두 에이프런의 짜임이 만나는 곳. 다리 바깥 모서리가 왼쪽 위 */
export function FramePlan({ t, joint: j }: { t: { leg: number; apronT: number }; joint: Joint }) {
  const L = t.leg, axis = REVEAL + t.apronT / 2, half = j.t / 2, end = L - j.deep, arm = 42;
  const tip = j.kind === 'miter'
    ? `M${L} ${axis - half}H${end}L${end + j.t} ${axis + half}H${L}Z`
    : `M${L} ${axis - half}H${end}V${axis + half}H${L}Z`;
  const flip = `matrix(0 1 1 0 0 0)`; // 옆 에이프런은 대각선으로 뒤집은 것
  const one = (
    <>
      <rect className="b" x={L} y={REVEAL} width={arm} height={t.apronT} />
      {j.kind === 'dowel' ? <rect className="p" x={end} y={axis - half} width={j.deep + 25} height={j.t} rx={1.5} /> : <path className="c" d={tip} />}
    </>
  );
  return (
    <svg className="mc-joint plan" viewBox={`-6 -20 ${L + arm + 12} ${L + arm + 26}`} role="img" aria-label={`다리를 위에서 자른 단면. 다리 속으로 ${j.deep}mm 들어갑니다`}>
      <rect className="a" x={0} y={0} width={L} height={L} />
      {one}
      <g transform={flip}>{one}</g>
      <path className="line" d={`M${end} -7H${L}M${end} -10v6M${L} -10v6`} />
      <text x={(end + L) / 2} y={-11}>{j.deep}</text>
    </svg>
  );
}

/* 판(앉는 판 · 상판)과 에이프런을 옆에서 자른 단면 */
export function TopSection({ t, kind, name }: { t: { top: number; apronT: number; apronW: number }; kind: 'button' | 'clip' | 'screw' | 'glue'; name: string }) {
  const S = t.top, A = t.apronT, h = Math.min(t.apronW, 60), x = 25;
  return (
    <svg className="mc-joint plan" viewBox={`-4 -4 ${x + A + 73} ${S + h + 10}`} role="img" aria-label={`${name}과 에이프런을 자른 단면`}>
      <rect className="a" x={0} y={0} width={x + A + 65} height={S} />
      <rect className="b" x={x} y={S} width={A} height={h} />
      {kind === 'button' && (
        <>
          <rect className="hole" x={x + A - 9} y={S + 12} width={9} height={8} />
          <path className="c" d={`M${x + A + 2} ${S}H${x + A + 34}V${S + 19}H${x + A - 6}V${S + 13}H${x + A + 2}Z`} />
          <path className="screw" d={`M${x + A + 18} ${S + 19}V${S * 0.4}M${x + A + 13} ${S + 19}h10`} />
        </>
      )}
      {kind === 'clip' && (
        <>
          <rect className="hole" x={x + A - 9} y={S + 11} width={9} height={4} />
          <path className="screw" d={`M${x + A - 7} ${S + 13}H${x + A + 8}V${S + 1.5}H${x + A + 32}`} />
          <path className="screw" d={`M${x + A + 21} ${S + 5}V${S * 0.4}M${x + A + 16} ${S + 4}h10`} />
        </>
      )}
      {kind === 'screw' && (
        <>
          <rect className="hole" x={x + A / 2 - 5} y={S} width={10} height={h} />
          <path className="screw" d={`M${x + A / 2} ${S + h - 14}V${S * 0.4}M${x + A / 2 - 5} ${S + h - 14}h10`} />
        </>
      )}
      {kind === 'glue' && <path className="glue" d={`M${x} ${S}h${A}`} />}
    </svg>
  );
}
