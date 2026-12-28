import type { Mesh } from './solids';

/* 부재 모형을 그리는 작은 WebGL 그리개 — 외부 라이브러리 없이 (주먹장 3D 와 같은 방식) */
export interface Camera { yaw: number; pitch: number; zoom: number; panX: number; panY: number }
export const HOME: Camera = { yaw: 0.6, pitch: 0.38, zoom: 1, panX: 0, panY: 0 };
type V3 = [number, number, number];

const VS = `attribute vec3 p;attribute vec3 n;uniform mat4 mvp;uniform vec3 off;uniform vec4 T;uniform float shine;uniform vec3 L;uniform vec3 col;uniform mediump vec3 G;uniform mediump float uLine;varying vec3 vc;varying vec3 wp;varying float endg;
vec2 turn(vec2 v){return vec2(v.x*T.z-v.y*T.w,v.x*T.w+v.y*T.z);}
void main(){vec3 q=p,m=n;q.xz=T.xy+turn(p.xz-T.xy);m.xz=turn(n.xz);gl_Position=mvp*vec4(q+off,1.0);wp=p;endg=abs(dot(n,G));
float d=max(dot(m,L),0.0);vc=uLine>0.5?col:col*(0.66-0.16*shine+0.42*d)+vec3(0.3*shine*pow(d,10.0));}`;
/* 나뭇결은 G 방향으로 흐르고, 결을 가로지른 마구리 면은 조금 진하게 */
const FS = `precision mediump float;varying vec3 vc;varying vec3 wp;varying float endg;uniform vec3 G;uniform float uLine;
void main(){vec3 o=vc;if(uLine<0.5&&dot(G,G)>0.5){if(endg>0.9){o*=0.8;}else{float al=dot(wp,G);vec3 r=wp-al*G;float ac=(r.x+r.y*0.9+r.z*1.1)/13.0;
float s=pow(0.5+0.5*sin((ac+0.35*sin(al*0.012+ac))*6.2832),8.0);o*=1.0-0.1*s;}}gl_FragColor=vec4(o,1.0);}`;

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
function mul(a: number[], b: number[]): number[] {
  const o = new Array<number>(16).fill(0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k];
  return o;
}

export interface Frame { mmPerPx: number; project: (p: V3) => [number, number] | null }
export interface Viewer { load: (meshes: Mesh[]) => void; draw: (show: (m: Mesh) => boolean, fit: (m: Mesh) => boolean, spread: number, room: number, open: number, solo: boolean, cam: Camera) => Frame | null; dispose: () => void }

/** 벌린 정도(0~1) · 문이 열린 각(라디안) · 그 부품만 볼 때의 자리와 각도 */
function pose(m: Mesh, spread: number, open: number, solo: boolean) {
  const off = m.away.map((v, j) => v * spread + (solo && m.solo ? m.solo[j] : 0)) as V3;
  const swing = solo ? 0 : open, pin = m.turn ?? m.swing;
  const a = m.turn ? (solo ? m.turn.angle : m.turn.angle * spread + swing * (1 - spread)) : m.swing ? swing : 0;
  const c = Math.cos(a), s = Math.sin(a);
  if (m.swing) { /* 문은 통째로 앞에 나온 뒤, 벌어진 채로 함께 돎 */
    const out = m.swing.out * spread, x = off[0], z = off[2] - out;
    off[0] = x * c - z * s; off[2] = x * s + z * c + out;
  }
  return { off, c, s, px: pin?.x ?? 0, pz: pin?.z ?? 0 };
}

export function middle(m: Mesh, spread: number, open: number): V3 {
  const { off, c, s, px, pz } = pose(m, spread, open, false);
  const [x, y, z] = [0, 1, 2].map((j) => (m.box[0][j] + m.box[1][j]) / 2);
  return [px + (x - px) * c - (z - pz) * s + off[0], y + off[1], pz + (x - px) * s + (z - pz) * c + off[2]];
}

function place(m: Mesh, spread: number, open: number, solo: boolean) {
  const { off, c, s, px, pz } = pose(m, spread, open, solo);
  const pts = [0, 1].flatMap((i) => [0, 1].map((k): [number, number] => { const x = m.box[i][0] - px, z = m.box[k][2] - pz; return [px + x * c - z * s, pz + x * s + z * c]; }));
  const lo: V3 = [Math.min(...pts.map((q) => q[0])), m.box[0][1], Math.min(...pts.map((q) => q[1]))], hi: V3 = [Math.max(...pts.map((q) => q[0])), m.box[1][1], Math.max(...pts.map((q) => q[1]))];
  return { off, turn: [px, pz, c, s], lo: lo.map((v, j) => v + off[j]), hi: hi.map((v, j) => v + off[j]) };
}

export function createViewer(cv: HTMLCanvasElement): Viewer | null {
  const gl = cv.getContext('webgl', { antialias: true });
  const prog = gl?.createProgram();
  if (!gl || !prog) return null;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('3D 보기 셰이더 오류', gl.getProgramInfoLog(prog)); return null; }
  const at = (n: string) => gl.getUniformLocation(prog, n);
  const u = { mvp: at('mvp'), off: at('off'), L: at('L'), col: at('col'), G: at('G'), T: at('T'), shine: at('shine'), line: at('uLine') };
  const p = gl.getAttribLocation(prog, 'p'), n = gl.getAttribLocation(prog, 'n');
  let items: { m: Mesh; tris: WebGLBuffer; lines: WebGLBuffer }[] = [];
  const clear = () => { for (const i of items) { gl.deleteBuffer(i.tris); gl.deleteBuffer(i.lines); } items = []; };
  const buffer = (data: Float32Array) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };

  return {
    load(meshes) { clear(); items = meshes.map((m) => ({ m, tris: buffer(m.tris), lines: buffer(m.lines) })); },
    dispose() { clear(); gl.deleteProgram(prog); },
    draw(show, fit, spread, room, open, solo, cam) {
      const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return null;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0.992, 0.992, 0.984, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const all = items.map((i) => ({ ...i, at: place(i.m, spread, open, solo) })), on = all.filter((i) => show(i.m));
      if (!on.length) return null;

      /* fit 에 든 부재가 모두 들어오는 거리 — 부재를 숨겨도 화면이 움직이지 않게 보이는 것과 따로 정함 */
      const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
      /* room = 화면을 맞출 때 쓰는 벌림 — 슬라이더로 벌림을 바꿔도 크기와 자리가 그대로 */
      for (const { m } of all) if (fit(m)) for (let j = 0, a = place(m, room, open, solo); j < 3; j++) { lo[j] = Math.min(lo[j], a.lo[j]); hi[j] = Math.max(hi[j], a.hi[j]); }
      const radius = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
      const fov = Math.PI / 6, f = 1 / Math.tan(fov / 2);
      const d = ((radius / Math.sin(Math.min(fov, 2 * Math.atan((Math.tan(fov / 2) * w) / h)) / 2)) * 0.84) / cam.zoom;
      const cp = Math.cos(cam.pitch);
      const dir: V3 = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp];
      const right = unit(cross([0, 1, 0], dir)), up = cross(dir, right);
      const c = [0, 1, 2].map((j) => (lo[j] + hi[j]) / 2 + right[j] * cam.panX + up[j] * cam.panY) as V3;
      const eye = c.map((v, j) => v + dir[j] * d) as V3;
      const near = Math.max(d / 60, d - radius * 2.5), far = d + radius * 4;
      const mvp = mul([(f * h) / w, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0],
        [right[0], up[0], dir[0], 0, right[1], up[1], dir[1], 0, right[2], up[2], dir[2], 0, -dot(right, eye), -dot(up, eye), -dot(dir, eye), 1]);

      gl.useProgram(prog);
      gl.uniformMatrix4fv(u.mvp, false, mvp);
      gl.uniform3fv(u.L, unit([dir[0] - right[0] * 0.45, dir[1] + 0.55, dir[2] - right[2] * 0.45]));
      gl.enableVertexAttribArray(p);
      for (const { m, tris, lines, at: a } of on) {
        gl.uniform3fv(u.off, a.off); gl.uniform4fv(u.T, a.turn); gl.uniform1f(u.shine, m.shine ?? 0);
        gl.uniform3f(u.G, +(m.grain === 0), +(m.grain === 1), +(m.grain === 2));
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
        gl.uniform1f(u.line, 0); gl.uniform3fv(u.col, m.color);
        gl.bindBuffer(gl.ARRAY_BUFFER, tris);
        gl.enableVertexAttribArray(n);
        gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(n, 3, gl.FLOAT, false, 24, 12);
        gl.drawArrays(gl.TRIANGLES, 0, m.tris.length / 6);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.uniform1f(u.line, 1); gl.uniform3fv(u.col, m.shine ? [0.45, 0.47, 0.5] : [0.3, 0.19, 0.1]);
        gl.bindBuffer(gl.ARRAY_BUFFER, lines);
        gl.disableVertexAttribArray(n); gl.vertexAttrib3f(n, 0, 0, 0);
        gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, m.lines.length / 3);
      }
      return {
        mmPerPx: (2 * d) / (f * h),
        project: ([x, y, z]) => {
          const q = (i: number) => mvp[i] * x + mvp[i + 4] * y + mvp[i + 8] * z + mvp[i + 12];
          return q(3) > 0 ? [(q(0) / q(3) / 2 + 0.5) * w, (0.5 - q(1) / q(3) / 2) * h] : null;
        },
      };
    },
  };
}
