import type { Loft, Piece } from './assembly';
import type { P3 } from './kit';

/* 조립 화면의 작은 WebGL 그리개 — 부재마다 자리를 따로 주고, 원근 없이(도면처럼) 그립니다 */
export interface Eye { yaw: number; pitch: number; zoom: number }
export interface Placed { key: string; off: P3; alpha: number; lit: boolean }
export interface View { eye: Eye; center: P3; radius: number }
export interface Scene { load: (pieces: Piece[], size: { x: number; z: number }) => void; draw: (v: View, list: Placed[]) => ((p: P3) => [number, number]) | null; dispose: () => void }

const VS = `attribute vec3 p;attribute vec3 n;uniform mat3 R;uniform vec3 C;uniform vec3 off;uniform vec2 S;uniform float lift;varying vec3 vn;varying vec3 wp;
void main(){vec3 q=R*(p+off-C);gl_Position=vec4(q.xy*S,-q.z*0.0002-lift,1.0);vn=R*n;wp=p;}`;
/* 어느 쪽을 보든 앞면으로 비춤. 결은 G 방향, 결을 가로지른 마구리는 조금 진하게 */
const FS = `precision mediump float;varying vec3 vn;varying vec3 wp;uniform vec4 col;uniform vec3 G;uniform vec3 gv;uniform float flat_;
void main(){vec3 o=col.rgb;if(flat_<0.5){vec3 n=normalize(vn);if(n.z<0.0)n=-n;o*=0.62+0.46*max(dot(n,normalize(vec3(-0.35,0.8,0.55))),0.0);
if(dot(G,G)>0.5){if(abs(dot(n,gv))>0.9)o*=0.84;else{float al=dot(wp,G);vec3 r=wp-al*G;float ac=(r.x+r.y*0.9+r.z*1.1)/13.0;float s=pow(0.5+0.5*sin((ac+0.35*sin(al*0.012+ac))*6.2832),8.0);o*=1.0-0.09*s;}}}
gl_FragColor=vec4(o,col.a);}`;

type Rgb = [number, number, number];
const WOOD: Rgb = [0.9, 0.75, 0.58], LIT: Rgb = [0.84, 0.5, 0.2], PEG: Rgb = [0.62, 0.34, 0.1], METAL: Rgb = [0.55, 0.58, 0.62], HOLE: Rgb = [0.26, 0.13, 0.02];

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
function normal(ring: P3[]): P3 {
  const n: P3 = [0, 0, 0];
  ring.forEach((p, i) => { const c = cross(p, ring[(i + 1) % ring.length]); n[0] += c[0]; n[1] += c[1]; n[2] += c[2]; });
  return unit(n);
}

/* 오목한 윤곽(꺾인 뒷다리 · 귀를 따낸 판)도 삼각형으로 — 귀 자르기 */
function fill(ring: P3[]): P3[] {
  const n = normal(ring).map(Math.abs), drop = n.indexOf(Math.max(...n)), [i, j] = [0, 1, 2].filter((k) => k !== drop);
  const area = (a: P3, b: P3, c: P3) => (b[i] - a[i]) * (c[j] - a[j]) - (b[j] - a[j]) * (c[i] - a[i]);
  let turn = 0;
  ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; turn += p[i] * q[j] - q[i] * p[j]; });
  const left = [...ring], out: P3[] = [], sign = Math.sign(turn) || 1;
  while (left.length > 3) {
    const k = left.findIndex((b, m) => {
      const a = left[(m + left.length - 1) % left.length], c = left[(m + 1) % left.length];
      if (area(a, b, c) * sign <= 0) return false;
      return left.every((p) => p === a || p === b || p === c || area(a, b, p) * sign < 0 || area(b, c, p) * sign < 0 || area(c, a, p) * sign < 0);
    });
    const m = k < 0 ? 0 : k;
    out.push(left[(m + left.length - 1) % left.length], left[m], left[(m + 1) % left.length]);
    left.splice(m, 1);
  }
  return [...out, ...left];
}

function solid(l: Loft): { tris: number[]; lines: number[] } {
  const tris: number[] = [], lines: number[] = [], n = l.a.length;
  const push = (pts: P3[], nor: P3) => pts.forEach((p) => tris.push(...p, ...nor));
  const line = (p: P3, q: P3) => lines.push(...p, 0, 0, 0, ...q, 0, 0, 0);
  for (const ring of [l.a, l.b]) { push(fill(ring), normal(ring)); ring.forEach((p, i) => line(p, ring[(i + 1) % n])); }
  l.a.forEach((p, i) => {
    const j = (i + 1) % n, q = l.a[j], r = l.b[j], s = l.b[i];
    push([p, q, r, p, r, s], unit(cross(sub(q, p), sub(s, p))));
    if (!l.round) line(p, s);
  });
  return { tris, lines };
}

interface Batch { buf: WebGLBuffer; count: number; tone: 'wood' | 'peg' | 'metal' | 'hole'; mode: number }

export function createScene(cv: HTMLCanvasElement): Scene | null {
  const gl = cv.getContext('webgl', { antialias: true }), prog = gl?.createProgram();
  if (!gl || !prog) return null;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('조립 3D 셰이더 오류', gl.getProgramInfoLog(prog)); return null; }
  const u = Object.fromEntries(['R', 'C', 'off', 'S', 'lift', 'col', 'G', 'gv', 'flat_'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const ap = gl.getAttribLocation(prog, 'p'), an = gl.getAttribLocation(prog, 'n');
  let store = new Map<string, { batches: Batch[]; grain: P3 }>();

  const batch = (data: number[], tone: Batch['tone'], mode: number): Batch => {
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return { buf, count: data.length / 6, tone, mode };
  };
  const paint = (b: Batch) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
    gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(an); gl.vertexAttribPointer(an, 3, gl.FLOAT, false, 24, 12);
    gl.drawArrays(b.mode, 0, b.count);
  };
  const clear = () => { store.forEach((s) => s.batches.forEach((b) => gl.deleteBuffer(b.buf))); store = new Map(); };

  /* 바닥 눈금 100mm — 큰 가구에서는 더 넓게 */
  let floor: Batch | null = null;
  const lay = (size: { x: number; z: number }) => {
    if (floor) gl.deleteBuffer(floor.buf);
    const x1 = Math.max(1000, Math.ceil(size.x / 100) * 100 + 400), z1 = Math.max(800, Math.ceil(size.z / 100) * 100 + 400), grid: number[] = [];
    for (let x = -600; x <= x1; x += 100) grid.push(x, 0, -z1, 0, 0, 0, x, 0, z1, 0, 0, 0);
    for (let z = -z1; z <= z1; z += 100) grid.push(-600, 0, z, 0, 0, 0, x1, 0, z, 0, 0, 0);
    floor = batch(grid, 'wood', gl.LINES);
  };

  return {
    load(pieces, size) {
      clear();
      lay(size);
      for (const p of pieces) {
        const by: Record<string, { tris: number[]; lines: number[] }> = {};
        for (const l of p.lofts) { const s = solid(l), t = (by[l.tone ?? 'wood'] ??= { tris: [], lines: [] }); for (const v of s.tris) t.tris.push(v); for (const v of s.lines) t.lines.push(v); }
        const batches = Object.entries(by).flatMap(([tone, d]) => [batch(d.tris, tone as Batch['tone'], gl.TRIANGLES), batch(d.lines, tone as Batch['tone'], gl.LINES)]);
        if (p.holes.length) batches.push(batch(p.holes.flatMap((h) => fill(h).flatMap((q) => [...q, 0, 1, 0])), 'hole', gl.TRIANGLES));
        store.set(p.key, { batches, grain: p.grain });
      }
    },
    draw({ eye, center, radius }, list) {
      const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return null;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      /* 화면 축 — 오른쪽 · 위 · 보는 사람 쪽. yaw 0 = 정면(앞에서) */
      const cy = Math.cos(eye.yaw), sy = Math.sin(eye.yaw), cp = Math.cos(eye.pitch), sp = Math.sin(eye.pitch);
      const right: P3 = [sy, 0, -cy], out: P3 = [cy * cp, sp, sy * cp], top: P3 = [-cy * sp, cp, -sy * sp];
      const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const scale = (Math.min(w, h) / 2 / radius) * eye.zoom; // 1mm 가 몇 픽셀인지
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0.984, 0.976, 0.957, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.uniformMatrix3fv(u.R, false, [right[0], top[0], out[0], right[1], top[1], out[1], right[2], top[2], out[2]]);
      gl.uniform3fv(u.C, center); gl.uniform2f(u.S, (scale * 2) / w, (scale * 2) / h);

      gl.uniform1f(u.flat_, 1); gl.uniform1f(u.lift, 0); gl.uniform3f(u.off, 0, 0, 0); gl.uniform3f(u.G, 0, 0, 0); gl.uniform4f(u.col, 0.86, 0.83, 0.77, 1);
      if (floor) paint(floor);
      for (const it of list) {
        const s = store.get(it.key);
        if (!s) continue;
        gl.uniform3fv(u.off, it.off); gl.uniform3fv(u.G, s.grain);
        gl.uniform3f(u.gv, dot(right, s.grain), dot(top, s.grain), dot(out, s.grain));
        for (const b of s.batches) {
          const line = b.mode === gl.LINES, c = b.tone === 'hole' ? HOLE : b.tone === 'metal' ? METAL : b.tone === 'peg' ? PEG : it.lit ? LIT : WOOD;
          const k = line ? (b.tone === 'metal' ? 0.6 : 0.45) : 1;
          gl.uniform1f(u.flat_, line || b.tone === 'hole' ? 1 : 0); gl.uniform1f(u.lift, line ? 0.0004 : 0);
          gl.uniform4f(u.col, c[0] * k, c[1] * k, c[2] * k, it.alpha);
          paint(b);
        }
      }
      return (p) => { const q = sub(p, center); return [w / 2 + dot(q, right) * scale, h / 2 - dot(q, top) * scale]; };
    },
    dispose() { clear(); if (floor) gl.deleteBuffer(floor.buf); gl.deleteProgram(prog); },
  };
}
