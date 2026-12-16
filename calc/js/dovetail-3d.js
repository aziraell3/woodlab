/* 주먹장 3D 보기 — CAD 화면처럼 화면 전체를 덮는 창에서 주먹장 부재를 입체로 돌려 봄 (치수 글자 없음)
 *
 * dovetail.js 보다 먼저 읽힘. dovetail.js 는 Dovetail3D.open(형상 함수) 로 열고, 입력이 바뀌면 update() 를 부름.
 * 형상 함수는 { m, h, t, len, B:[{top,bottom}], kinds:['edge'|'keep'|'cut'] } 를 돌려줌 (len = 부재 길이, 없으면 null) (mm, CAD 평면도와 같은 경계)
 *   계산 좌표: X = 부재 가로(0~m), Y = 두께(0~t), Z = 길이(0 = 마구리, h = 기준선, 몸통은 h 위로)
 *   화면에서는 X축으로 90° 돌려 숫장부를 세우고 암장부를 눕힘 (build 끝의 rot)
 *   남김(keep·edge) = 부재, 제거(cut) = 짝 부재(핀)가 들어가는 자리
 * 외부 라이브러리 없이 WebGL 하나로 그림 (오프라인 동작) */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const st={open:false,get:null,yaw:Math.PI+0.62,pitch:0.62,dist:0,fitDist:0,panX:0,panY:0,mate:true,spread:true,spreadT:1, /* 처음부터 짝 부재를 보이고 벌려 둠 */pointers:new Map(),raf:0,gl:null,prog:null,buf:null,center:[0,0,0],radius:1,lastFocus:null};
const YAW0=Math.PI+0.62,PITCH0=0.62; // 처음 각도: 마구리(주먹장) 쪽 비스듬히 위에서

/* ── 형상 → 삼각형 · 선 ── */
// 다각형(XZ, 반시계/시계 무관)을 Y 방향 y0~y1 로 밀어 올린 기둥. 뚜껑은 볼록 조각(quads)으로 따로 받아 삼각형으로
// gd = 나뭇결 방향 (0 = Z 부재 길이, 1 = Y 세운 짝 부재 길이)
function prism(out,lines,outline,caps,y0,y1,color,dz=0,gd=0){
  const tri=(a,b,c,n,col)=>{for(const p of [a,b,c])out.push(p[0],p[1],p[2]+dz,n[0],n[1],n[2],col[0],col[1],col[2],gd);};
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=v=>{const l=Math.hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l];};
  // 뚜껑 (위 y1 = +Y, 아래 y0 = −Y)
  for(const q of caps){
    for(let i=1;i+1<q.length;i++){
      tri([q[0][0],y1,q[0][1]],[q[i][0],y1,q[i][1]],[q[i+1][0],y1,q[i+1][1]],[0,1,0],color);
      tri([q[0][0],y0,q[0][1]],[q[i+1][0],y0,q[i+1][1]],[q[i][0],y0,q[i][1]],[0,-1,0],color);
    }
  }
  // 옆면: 다각형 바깥쪽을 향하는 법선 (넓이 부호로 방향 판정)
  let area=0;for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length];area+=a[0]*b[1]-b[0]*a[1];}
  const sgn=area>0?1:-1;
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];
    if(Math.hypot(b[0]-a[0],b[1]-a[1])<1e-6)continue;
    const n=norm([(b[1]-a[1])*sgn,0,-(b[0]-a[0])*sgn]);
    const p0=[a[0],y0,a[1]],p1=[b[0],y0,b[1]],p2=[b[0],y1,b[1]],p3=[a[0],y1,a[1]];
    const nn=norm(cross(sub(p1,p0),sub(p3,p0)));
    const flip=nn[0]*n[0]+nn[2]*n[2]<0;
    if(flip){tri(p0,p2,p1,n,color);tri(p0,p3,p2,n,color);}else{tri(p0,p1,p2,n,color);tri(p0,p2,p3,n,color);}
    lines.push(a[0],y0,a[1]+dz,b[0],y0,b[1]+dz,a[0],y1,a[1]+dz,b[0],y1,b[1]+dz,a[0],y0,a[1]+dz,a[0],y1,a[1]+dz);
  }
}
// 연귀 쐐기: 바닥 다각형(XZ)을 아래 y=lo(z) ~ 위 y=hi(z) 로 채운 볼록 입체 (45° 비스듬히 잘린 면 포함)
function slab(out,lines,poly,lo,hi,color,dz,gd){
  const P=poly.map(([x,z])=>[[x,lo(z),z],[x,hi(z),z]]),n=P.length;
  const c=[0,1,2].map(k=>P.reduce((s,v)=>s+v[0][k]+v[1][k],0)/(2*n));
  const face=pts=>{for(let i=1;i+1<pts.length;i++){let a=pts[0],b=pts[i],d=pts[i+1];
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...nn);if(l<1e-9)continue;nn=nn.map(q=>q/l);
    const m=[(a[0]+b[0]+d[0])/3-c[0],(a[1]+b[1]+d[1])/3-c[1],(a[2]+b[2]+d[2])/3-c[2]];
    if(nn[0]*m[0]+nn[1]*m[1]+nn[2]*m[2]<0){[b,d]=[d,b];nn=nn.map(q=>-q);}
    for(const p of [a,b,d])out.push(p[0],p[1],p[2]+dz,nn[0],nn[1],nn[2],color[0],color[1],color[2],gd);}};
  face(P.map(v=>v[0]));face(P.map(v=>v[1]));
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];face([a[0],b[0],b[1],a[1]]);
    for(const [p,q] of [[a[0],b[0]],[a[1],b[1]],[a[0],a[1]]])if(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>1e-6)lines.push(p[0],p[1],p[2]+dz,q[0],q[1],q[2]+dz);}
}
function build(g,show){
  const tris=[],lines=[],{m,h,t,B,kinds}=g;
  // 부재 길이(len, 마구리 ~ 부재 끝)가 있으면 그대로, 없으면 보기 좋은 길이. 짝 부재도 같은 길이로 세움
  const auto=Math.max(h*2.5,m*0.3),body=g.len?Math.max(0,g.len-h):auto,post=g.len?Math.max(0,g.len-t):auto;
  const WOOD=[0.91,0.76,0.58],MATE=[0.74,0.52,0.33];
  // 주먹장 부재: 바깥 윤곽 = 몸통 끝(0,H) → 경계를 따라 왼쪽에서 오른쪽 → (m,H)
  // 연귀(g.miter): 맨 왼쪽·맨 오른쪽 구간은 주먹장 대신 45° 연귀로 맞댐 — 바깥 모서리(Y0,Z0)에서 안쪽 모서리(Yt,Zh)로 비스듬히 자름
  const isM=i=>!!g.miter&&(i===0||i===kinds.length-1);
  const H=h+body,outline=[[0,H]],caps=[[[0,h],[m,h],[m,H],[0,H]]];
  kinds.forEach((k,i)=>{const a=B[i],b=B[i+1];
    if(k==='cut'||isM(i)){outline.push([a.top,h],[b.top,h]);}
    else{outline.push([a.bottom,0],[b.bottom,0]);caps.push([[a.bottom,0],[b.bottom,0],[b.top,h],[a.top,h]]);}
  });
  outline.push([m,H]);
  // 같은 점이 이어지면 하나로
  const ol=outline.filter((p,i)=>{const q=outline[(i+outline.length-1)%outline.length];return i===0||Math.hypot(p[0]-q[0],p[1]-q[1])>1e-6;});
  if(show.board)prism(tris,lines,ol,caps,0,t,WOOD,0,1);
  // 짝 부재: 제거 자리마다 핀 기둥(두께 0~t) + 그 위로 세운 몸통(y t~t+post). 벌려 보기면 −Z 로 뺌
  if(show.mate){
    const dz=-(h*1.2+m*0.08)*show.spread;
    kinds.forEach((k,i)=>{if(k!=='cut'||isM(i))return;const a=B[i],b=B[i+1];
      const q=[[a.bottom,0],[b.bottom,0],[b.top,h],[a.top,h]];prism(tris,lines,q,[q],0,t,MATE,dz,0);});
    const r=[[0,0],[m,0],[m,h],[0,h]];prism(tris,lines,r,[r],t,t+post,MATE,dz,0);
  }
  if(g.miter){const dzw=show.mate?-(h*1.2+m*0.08)*show.spread:0;
    for(const i of [...new Set([0,kinds.length-1])]){const a=B[i],b=B[i+1],q=[[a.bottom,0],[b.bottom,0],[b.top,h],[a.top,h]];
      if(show.board)slab(tris,lines,q,()=>0,z=>t*z/h,WOOD,0,1);   // 숫장부 쪽 쐐기
      if(show.mate)slab(tris,lines,q,z=>t*z/h,()=>t,MATE,dzw,0);} // 암장부 쪽 쐐기
  }
  // 숫장부 = 양쪽 끝(맨 왼쪽·맨 오른쪽 구간) 촉이 살아 있는 부재. 주먹장 부재의 양끝이 남김이면 주먹장 부재가 숫, 아니면 짝 부재가 숫
  const male=kinds[0]!=='cut'&&kinds[kinds.length-1]!=='cut';
  const dzm=-(h*1.2+m*0.08)*show.spread;
  // 이름표 자리: 장부(이음)에서 먼 쪽 — 숫장부는 세운 부재의 위쪽, 암장부는 눕힌 부재의 먼 끝 쪽
  const labels=show.board?[{text:male?'숫장부':'암장부',cls:male?'male':'female',pos:[m/2,t,h+body*0.8]}]:[];
  if(show.mate)labels.push({text:male?'암장부':'숫장부',cls:male?'female':'male',pos:[m/2,t+post*0.8,h+dzm]});
  // 자리 바꾸기: 위 계산은 주먹장 부재를 눕히고 짝 부재를 세운 좌표. 화면에서는 X축으로 90° 돌려
  // 숫장부(주먹장 부재)를 세우고 암장부(짝 부재)를 눕힘: (x, y, z) → (x, z, −y). 벌려 보기는 암장부가 아래로 빠짐
  const rot=(a,i)=>{const y=a[i+1],z=a[i+2];a[i+1]=z;a[i+2]=-y;};
  for(let i=0;i<tris.length;i+=10){rot(tris,i);rot(tris,i+3);}
  for(let i=0;i<lines.length;i+=3)rot(lines,i);
  labels.forEach(l=>rot(l.pos,0));
  const zmin=show.mate?-(h*1.2+m*0.08)*show.spread:0;
  // 보이는 것만으로 상자 (주먹장 부재만 · 짝 부재만 · 둘 다)
  const bmin=[Infinity,Infinity,Infinity],bmax=[-Infinity,-Infinity,-Infinity];for(let i=0;i<tris.length;i+=10)for(let j=0;j<3;j++){bmin[j]=Math.min(bmin[j],tris[i+j]);bmax[j]=Math.max(bmax[j],tris[i+j]);}
  // joint = 장부(이음) 영역 상자 (돌린 뒤 좌표). 이름표가 이 영역을 가리면 바깥으로 비켜남
  return {labels,joint:[[0,Math.min(0,zmin),-t],[m,h,0]],tris:new Float32Array(tris),lines:new Float32Array(lines),box:[bmin,bmax]};
}

/* ── WebGL ── */
const VS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float g;uniform mat4 mvp;uniform vec3 L;uniform float uFlat;varying vec3 col;varying vec3 wp;varying float gd;varying float fl;
void main(){gl_Position=mvp*vec4(p,1.0);wp=p;gd=g;fl=uFlat;float d=max(dot(normalize(n),L),0.0);col=uFlat>0.5?c:c*(0.52+0.55*d);}`;
// 연한 나뭇결: 부재 길이 방향으로 흐르는 물결 줄무늬 (uP = 줄 간격 mm). 선(uFlat)에는 안 씀
const FS=`precision mediump float;varying vec3 col;varying vec3 wp;varying float gd;varying float fl;uniform float uP;
void main(){vec3 o=col;if(fl<0.5){float al=gd<0.5?wp.z:wp.y;float ac=wp.x+(gd<0.5?wp.y:wp.z)*0.35;
float u=ac/uP+0.45*sin(al/uP*0.18+ac/uP*0.9)+0.2*sin(al/uP*0.05+1.7);
float s=pow(0.5+0.5*sin(u*6.2832),8.0);float f=0.5+0.5*sin(u*31.4+al/uP*0.6);o*=1.0-0.11*s-0.03*f;}
gl_FragColor=vec4(o,1.0);}`;
function initGl(cv){
  const gl=cv.getContext('webgl',{antialias:true});if(!gl)return null;
  const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s;};
  const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn('3D 보기 셰이더 오류',gl.getProgramInfoLog(prog));return null;}
  st.gl=gl;st.prog=prog;st.tbuf=gl.createBuffer();st.lbuf=gl.createBuffer();
  return gl;
}
const mul=(a,b)=>{const o=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o;};
function persp(fov,asp,near,far){const f=1/Math.tan(fov/2);return [f/asp,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];}
function lookAt(e,c,u){const z=norm3([e[0]-c[0],e[1]-c[1],e[2]-c[2]]),x=norm3(cr3(u,z)),y=cr3(z,x);
  return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot3(x,e),-dot3(y,e),-dot3(z,e),1];}
const cr3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm3=v=>{const l=Math.hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l];};

let mesh=null;
function rebuild(){
  const g=st.get&&st.get();if(!g){close();return;}
  // g.focus = 'mate' 이면 짝 부재(작도 미리보기에서 고른 장부)가 주인공: 「짝 부재」 버튼은 상대 부재를 켜고 끔
  const fm=g.focus==='mate';
  mesh=build(g,{board:!fm||st.mate,mate:fm||st.mate,spread:st.spreadT});
  const [a,b]=mesh.box;st.center=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
  st.radius=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2||1;
  const gl=st.gl;if(!gl)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,st.tbuf);gl.bufferData(gl.ARRAY_BUFFER,mesh.tris,gl.DYNAMIC_DRAW);
  const lv=new Float32Array(mesh.lines.length/3*10);for(let i=0;i<mesh.lines.length/3;i++){lv.set(mesh.lines.subarray(i*3,i*3+3),i*10);lv.set([0,1,0,0.36,0.22,0.1,0],i*10+3);}
  gl.bindBuffer(gl.ARRAY_BUFFER,st.lbuf);gl.bufferData(gl.ARRAY_BUFFER,lv,gl.DYNAMIC_DRAW);
  st.lcount=lv.length/10;st.tcount=mesh.tris.length/10;st.grainP=g.m/22;
}
function draw(){
  st.raf=0;const gl=st.gl,cv=$('d3-canvas');if(!gl||!st.open||!mesh)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,cv.clientWidth),h=Math.max(1,cv.clientHeight);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0.984,0.988,0.992,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
  // 맞춤 거리: 세로·가로 시야각 중 좁은 쪽에 모형 전체(구)가 들어가게
  const fovY=Math.PI/4,fovX=2*Math.atan(Math.tan(fovY/2)*w/h);st.fitDist=st.radius/Math.sin(Math.min(fovY,fovX)/2)*1.08;
  const d=st.dist||st.fitDist,cp=Math.cos(st.pitch),sp=Math.sin(st.pitch);
  const dir=[Math.sin(st.yaw)*cp,sp,Math.cos(st.yaw)*cp];
  // 화면 기준 이동(pan): 카메라 오른쪽·위 벡터 방향으로 중심을 옮김
  const right=norm3(cr3([0,1,0],dir)),up=cr3(dir,right);
  const c=[st.center[0]+right[0]*st.panX+up[0]*st.panY,st.center[1]+right[1]*st.panX+up[1]*st.panY,st.center[2]+right[2]*st.panX+up[2]*st.panY];
  const eye=[c[0]+dir[0]*d,c[1]+dir[1]*d,c[2]+dir[2]*d];
  const mvp=mul(persp(fovY,w/h,d/50,d+st.radius*4),lookAt(eye,c,[0,1,0]));
  // 이름표: 3D 점을 화면 좌표로 옮겨 글자 상자를 그 자리에 둠 (카메라 뒤면 숨김)
  const box=$('d3-labels');box.textContent='';
  const proj=([x,y,z])=>{const cx=mvp[0]*x+mvp[4]*y+mvp[8]*z+mvp[12],cy=mvp[1]*x+mvp[5]*y+mvp[9]*z+mvp[13],cw=mvp[3]*x+mvp[7]*y+mvp[11]*z+mvp[15];return cw>0?[(cx/cw*0.5+0.5)*w,(0.5-cy/cw*0.5)*h]:null;};
  // 장부 영역(상자 8꼭짓점)이 화면에서 차지하는 사각형 + 여유 10px
  const [j0,j1]=mesh.joint,jp=[];for(const X of [j0[0],j1[0]])for(const Y of [j0[1],j1[1]])for(const Z of [j0[2],j1[2]]){const q=proj([X,Y,Z]);if(q)jp.push(q);}
  const jr=jp.length?{l:Math.min(...jp.map(q=>q[0]))-10,r:Math.max(...jp.map(q=>q[0]))+10,t:Math.min(...jp.map(q=>q[1]))-10,b:Math.max(...jp.map(q=>q[1]))+10}:null;
  for(const lb of mesh.labels){
    const q=proj(lb.pos);if(!q)continue;
    const el=document.createElement('span');el.className='d3-label '+lb.cls;el.textContent=lb.text;box.append(el);
    let [px,py]=q;const hw=el.offsetWidth/2,hh=el.offsetHeight/2;
    // 이름표가 장부 영역과 겹치면, 장부 가운데에서 이름표 쪽으로 겹치지 않을 때까지 밀어냄
    if(jr){const cx=(jr.l+jr.r)/2,cy=(jr.t+jr.b)/2;let dx=px-cx,dy=py-cy;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;if(!dx&&!dy)dy=-1;
      for(let k=0;k<200&&px+hw>jr.l&&px-hw<jr.r&&py+hh>jr.t&&py-hh<jr.b;k++){px+=dx*4;py+=dy*4;}}
    el.style.left=`${px}px`;el.style.top=`${py}px`;
  }
  const L=norm3([dir[0]+right[0]*0.6+0.1,dir[1]+0.9,dir[2]+right[2]*0.6]);
  const prog=st.prog;gl.useProgram(prog);
  gl.uniformMatrix4fv(gl.getUniformLocation(prog,'mvp'),false,new Float32Array(mvp));
  gl.uniform3fv(gl.getUniformLocation(prog,'L'),L);
  gl.uniform1f(gl.getUniformLocation(prog,'uP'),st.grainP||10);
  const attr=(buf)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);[['p',0,3],['n',3,3],['c',6,3],['g',9,1]].forEach(([nm,off,sz])=>{const loc=gl.getAttribLocation(prog,nm);if(loc<0)return;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,sz,gl.FLOAT,false,40,off*4);});};
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
  gl.uniform1f(gl.getUniformLocation(prog,'uFlat'),0);attr(st.tbuf);gl.drawArrays(gl.TRIANGLES,0,st.tcount);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.uniform1f(gl.getUniformLocation(prog,'uFlat'),1);attr(st.lbuf);gl.drawArrays(gl.LINES,0,st.lcount);
}
const redraw=()=>{if(!st.raf)st.raf=requestAnimationFrame(draw);};

/* ── 열기 · 닫기 · 조작 ── */
function reset(){st.yaw=YAW0;st.pitch=PITCH0;st.dist=0;st.panX=0;st.panY=0;redraw();}
function setBtn(){$('d3-mate').setAttribute('aria-pressed',String(st.mate));const sp=$('d3-spread');sp.setAttribute('aria-pressed',String(st.spread));sp.disabled=!st.mate;}
function animateSpread(){
  const target=st.spread?1:0,step=()=>{const dlt=target-st.spreadT;if(Math.abs(dlt)<0.01){st.spreadT=target;rebuild();redraw();return;}st.spreadT+=dlt*0.22;rebuild();redraw();requestAnimationFrame(step);};step();
}
function open(get){
  st.get=get;if(!get())return;
  const v=$('d3-view');st.lastFocus=document.activeElement;v.hidden=false;document.body.classList.add('cad-open');st.open=true;
  if(!st.gl&&!initGl($('d3-canvas'))){$('d3-msg').hidden=false;}
  setBtn();reset();rebuild();redraw();$('d3-close').focus();
}
function close(){if(!st.open)return;st.open=false;window.dispatchEvent(new Event('dovetail3d:close'));$('d3-view').hidden=true;document.body.classList.remove('cad-open');st.lastFocus?.focus?.();}
function update(){if(st.open){rebuild();redraw();}}

document.addEventListener('DOMContentLoaded',()=>{
  const cv=$('d3-canvas');if(!cv)return;
  const local=e=>{const b=cv.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};};
  const zoom=f=>{st.dist=Math.min(st.fitDist*6,Math.max(st.fitDist*0.15,(st.dist||st.fitDist)*f));redraw();};
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*(e.deltaMode===1?0.05:0.0015)));},{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);st.pointers.set(e.pointerId,{...local(e),pan:e.button===2||e.shiftKey});cv.classList.add('dragging');});
  cv.addEventListener('pointermove',e=>{
    const prev=st.pointers.get(e.pointerId);if(!prev)return;const p=local(e),dx=p.x-prev.x,dy=p.y-prev.y;
    if(st.pointers.size===1){
      if(prev.pan){const k=(st.dist||st.fitDist)*0.0016;st.panX-=dx*k;st.panY+=dy*k;}
      else{st.yaw-=dx*0.008;st.pitch=Math.max(-1.5,Math.min(1.5,st.pitch+dy*0.008));}
    }else{
      const o=[...st.pointers].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(prev.x-o.x,prev.y-o.y),d1=Math.hypot(p.x-o.x,p.y-o.y);
      if(d0>0&&d1>0)zoom(d0/d1);
    }
    st.pointers.set(e.pointerId,{...p,pan:prev.pan});redraw();
  });
  const end=e=>{st.pointers.delete(e.pointerId);if(!st.pointers.size)cv.classList.remove('dragging');};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('dblclick',reset);
  $('d3-close').addEventListener('click',close);
  $('d3-reset').addEventListener('click',reset);
  $('d3-in').addEventListener('click',()=>zoom(1/1.25));
  $('d3-out').addEventListener('click',()=>zoom(1.25));
  $('d3-mate').addEventListener('click',()=>{st.mate=!st.mate;if(!st.mate){st.spread=false;st.spreadT=0;}setBtn();rebuild();redraw();});
  $('d3-spread').addEventListener('click',()=>{if(!st.mate)return;st.spread=!st.spread;setBtn();animateSpread();});
  document.addEventListener('keydown',e=>{if(!st.open)return;if(e.key!=='Escape'&&e.target.closest?.('input,select,textarea'))return; // 입력값 창에서 숫자를 칠 때는 확대·처음 각도 단축키를 쓰지 않음
    if(e.key==='Escape')close();else if(e.key==='0')reset();else if(e.key==='+'||e.key==='=')zoom(1/1.25);else if(e.key==='-')zoom(1.25);});
  window.addEventListener('resize',()=>{if(st.open)redraw();});
});

window.Dovetail3D={open,close,update,isOpen:()=>st.open};
})();
