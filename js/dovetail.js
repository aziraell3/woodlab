(()=>{
'use strict';
const $=id=>document.getElementById(id),val=id=>Number($(id).value),checked=id=>$(id).checked;
const fmt=v=>Number.isFinite(v)?Number(v.toFixed(3)).toLocaleString('ko-KR'):'—';
const svgNS='http://www.w3.org/2000/svg';
let mode='A',view='each',previewDismissed=false,showDiagonal=true,showHeight=true,showCenter=true,showJoint=true,showSlope=true,edgeVertical=false,lastResult=null;
const eduStorageKey='woodlab.dovetail.edu-mode.v5';
let eduSyncing=false;
const defaults=Object.fromEntries(Array.from(document.querySelectorAll('input')).map(el=>[el.id,el.type==='checkbox'?el.checked:el.value]));
let openInputMenu=()=>{};
function readEduPref(){try{const v=localStorage.getItem(eduStorageKey);return v===null?false:v==='1';}catch{return false;}}
function writeEduPref(on){try{localStorage.setItem(eduStorageKey,on?'1':'0');}catch{/* ignore */}}
function setDrawingToggles(on){showDiagonal=!!on;showHeight=!!on;showCenter=!!on;showJoint=!!on;showSlope=!!on;}
function drawingTogglesAllOn(){return !!(showDiagonal&&showHeight&&showCenter&&showJoint&&showSlope);}
function setEduChecked(on){eduSyncing=true;$('edu-mode').checked=!!on;eduSyncing=false;}
/* 체크 UI만 반전: 해제=토글 전부 보임, 선택=전부 숨김. 하나라도 끄면 교육용 선택 */
function syncEduFromToggles(){const checked=!drawingTogglesAllOn();if($('edu-mode').checked===checked)return;setEduChecked(checked);writeEduPref(checked);}
function applyEduMode(checked){const on=!!checked;setEduChecked(on);setDrawingToggles(!on);writeEduPref(on);}
(function initEduMode(){applyEduMode(readEduPref());})();
const widthStorageKey='woodlab.dovetail.app-width',widthOptions=[800,1024,1200];
function readAppWidth(){try{const n=Number(localStorage.getItem(widthStorageKey));if(widthOptions.includes(n))return n;}catch{/* ignore */}return 800;}
function applyAppWidth(n){const width=widthOptions.includes(n)?n:800;document.documentElement.style.setProperty('--app-max-width',`${width}px`);document.querySelectorAll('[data-app-width]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.appWidth)===width)));try{localStorage.setItem(widthStorageKey,String(width));}catch{/* ignore */}}
(function initAppWidth(){applyAppWidth(readAppWidth());document.querySelectorAll('[data-app-width]').forEach(btn=>btn.addEventListener('click',()=>applyAppWidth(Number(btn.dataset.appWidth))));})();
function inputMin(el){const min=Number(el.min);return Number.isFinite(min)?min:1;}
function isCountField(el){return el.id==='ac'||el.id==='bc'||el.id==='cc'||el.id==='dc'||el.id==='dm';}
function sanitizeNumber(el){const decimal=el.step==='any';let value=el.value.replace(decimal?/[^0-9.]/g:/\D/g,'');if(decimal){const parts=value.split('.');value=parts.shift()+(parts.length?'.'+parts.join(''):'');}if(el.value!==value)el.value=value;}
function enforceNumberMinimum(el){if(el.type!=='number'||el.value==='')return;const min=inputMin(el),n=Number(el.value);if(!Number.isFinite(n)||n<min)el.value=String(min);}
function enforceOddCount(el){
if(!isCountField(el)||el.value==='')return;
let n=Math.round(Number(el.value));
if(!Number.isFinite(n))return;
const min=inputMin(el),max=Number(el.max);const hi=Number.isFinite(max)?max:19;
if(n%2===0)n-=1;
if(n<min)n=min%2===0?min+1:min;
if(n>hi)n=hi%2===0?hi-1:hi;
if(n%2===0)n-=1;
if(el.value!==String(n))el.value=String(n);
}
function normalizeNumberInput(el){sanitizeNumber(el);enforceNumberMinimum(el);enforceOddCount(el);}
function stepCount(id,dir){
const el=$(id);if(!el)return;
normalizeNumberInput(el);
const min=inputMin(el),max=Number(el.max),hi=Number.isFinite(max)?max:19;
let n=Number(el.value);if(!Number.isFinite(n))n=min;
if(!isCountField(el)){n=Math.min(hi,Math.max(min,Number((n+(dir>0?1:-1)).toFixed(3))));el.value=String(n);previewDismissed=false;render();return;}
n+=dir>0?2:-2;
if(n%2===0)n+=dir>0?1:-1;
if(n<min)n=min%2===0?min+1:min;
if(n>hi)n=hi%2===0?hi-1:hi;
el.value=String(n);
previewDismissed=false;
render();
}
function syncCountSteppers(){
document.querySelectorAll('.count-step[data-count]').forEach(btn=>{
const el=$(btn.dataset.count);if(!el)return;
normalizeNumberInput(el);
const n=Number(el.value),min=inputMin(el),max=Number(el.max),hi=Number.isFinite(max)?max:19;
const dir=Number(btn.dataset.dir);
btn.disabled=dir>0?n>=hi:n<=min;
});
}
function slopeMode(){return $('slope-mode-offset').checked?'offset':'angle';}
/* 수치 모드: 경사에 필요한 가로 폭이 d mm (높이 h 전체에서 가로 d 이동, 기준선 좌/우로 d/2씩) → tan(경사각)=d/h */
function slopeAngle(){if(slopeMode()==='angle')return val('angle');const d=val('offset'),h=val('thick');return Number.isFinite(d)&&Number.isFinite(h)&&h>0&&d>=0?Math.atan2(d,h)*180/Math.PI:NaN;}
/* 수치(mm) 모드에서 좌/우 주먹장이 경사지면, 입력 길이는 부재 위쪽 길이 → 경사 중심(기준선)은 수치/2만큼 안쪽 */
function effectiveEdge(e){return slopeMode()==='offset'&&checked('edge-slope')&&!edgeVertical&&e>0&&val('offset')>0?e+val('offset')/2:e;}
function syncAutoInputs(){const m=val('width'),e=effectiveEdge(val('edge-len')),ends=checked('edge-ends')&&e>0;
// 좌/우 주먹장 ON이면 중앙(m-2e)을 n-2로, OFF면 m을 n으로 균등 분할 (A/B 공통)
const auto=n=>ends?(n>2&&m>e*2?(m-e*2)/(n-2):NaN):m/n;
for(const [count,out] of [['ac','aw'],['bc','bt']]){const n=val(count);if(Number.isFinite(m)&&Number.isFinite(n)&&n>0){const v=auto(n);if(Number.isFinite(v))$(out).value=String(Number(v.toFixed(3)));}}}
function setupMobilePanels(){
const container=document.querySelector('.workspace-inputs');
const workspace=container?.closest('.workspace');
if(!container||container.querySelector('.mobile-input-group-toggle'))return;
const body=document.createElement('div');body.className='mobile-input-group-body';body.id='mobile-input-group-body';
while(container.firstChild)body.append(container.firstChild);
const showPreview=document.createElement('button');showPreview.type='button';showPreview.className='show-preview';showPreview.textContent='계산하기';showPreview.hidden=true;
const toggle=document.createElement('button');toggle.type='button';toggle.className='mobile-input-group-toggle';toggle.textContent='입력값';
const closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.className='mobile-input-close';closeBtn.textContent='닫기';
const backdrop=document.createElement('button');backdrop.type='button';backdrop.className='mobile-input-backdrop';backdrop.hidden=true;backdrop.setAttribute('aria-label','입력값 메뉴 닫기');
document.body.append(backdrop);
const isMobile=()=>window.matchMedia('(max-width:767px)').matches;
function setExpanded(expanded){
container.dataset.collapsed=String(!expanded);
toggle.setAttribute('aria-expanded',String(expanded));
workspace?.classList.toggle('inputs-collapsed',!expanded);
backdrop.hidden=!isMobile()||!expanded;
}
setExpanded(false);
toggle.setAttribute('aria-controls',body.id);
openInputMenu=()=>setExpanded(true);
toggle.addEventListener('click',()=>setExpanded(toggle.getAttribute('aria-expanded')!=='true'));
closeBtn.addEventListener('click',()=>setExpanded(false));
backdrop.addEventListener('click',()=>setExpanded(false));
showPreview.addEventListener('click',()=>{if(!previewDismissed)return;previewDismissed=false;setExpanded(false);render();});
body.append(showPreview);
container.append(toggle,body,closeBtn);
window.addEventListener('resize',()=>{
if(isMobile()){backdrop.hidden=container.dataset.collapsed!=='false';return;}
backdrop.hidden=true;
});
}
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){const r=a%b;a=b;b=r}return a||1;}
/* 좌/우 주먹장은 A/B/C 공통 옵션 */
function endsSelectedFor(){return checked('edge-ends');}
function whole(v){return Math.abs(v-Math.round(v))<1e-9;}
/* D형: 좌/우 대칭 영역 + 중앙 영역에 주먹장을 몰아 넣는다.
   개수는 A/B/C와 같이 전체 구간 수(남김+제거, 좌/우 주먹장 포함) n. 구간 i는 A/C처럼 남김/제거 교대.
   앞 k개 = 좌 영역, 가운데 c개 = 중앙 영역, 뒤 k개 = 우 영역 (n = 2k + c, k 짝수, c 홀수).
   좌/우 영역의 마지막 구간(제거)이 영역 사이 간격 G(자동), 나머지 제거는 영역별 간격 gs / gc. */
function computeZones(m,n,ends,edge){
const t=val('dt'),k=val('ds'),c=val('dm'),gs=val('dsg'),gc=val('dmg');
if([t,k,c,gs,gc].some(v=>!Number.isFinite(v))||!(t>0)||!(gs>0)||!(gc>0)||!Number.isInteger(k)||!Number.isInteger(c)||k<2||k%2||c<1||c%2===0)return {error:'D형 주먹장 길이·개수(좌/우 짝수, 중앙 홀수)·간격을 확인해 주세요.'};
if(2*k+c!==n)return {error:`좌/우 ${k}×2 + 중앙 ${c} = ${2*k+c}개가 합계 ${n}개와 같아야 합니다.`};
const pieces=[];
for(let i=0;i<n;i++){
const kind=ends&&(i===0||i===n-1)?'edge':i%2===0?'keep':'cut';
const zone=i<k?'side':i>=n-k?'side':'center';
const between=kind==='cut'&&(i===k-1||i===n-k);
pieces.push({kind,between,w:kind==='edge'?edge:kind==='keep'?t:between?0:zone==='side'?gs:gc});
}
const fixed=pieces.reduce((a,p)=>a+p.w,0),G=(m-fixed)/2;
if(!(G>0))return {error:'좌/우·중앙 영역 폭의 합이 부재 가로보다 큽니다. 개수·간격·길이를 줄여 주세요.'};
pieces.forEach(p=>{if(p.between)p.w=G;});
// D형은 대각선 없이 가로 치수로만 표시
return {dSegments:pieces.map(({w,kind})=>({w,kind})),tooth:t,gap:G,total:m-2*edge,diagonalRequired:false};
}
/* D형 개수 연동 (항상 합계 = 좌/우×2 + 중앙, 좌/우 짝수 ≥2, 중앙 홀수 ≥1, 합계 ≤19)
   합계 ±4 → 좌/우 ±2 · 좌/우 ±2 → 합계 ±4 · 중앙 ±2 → 합계 ±2 */
function balanceZones(changed){
let T=Math.round(val('dc')),S=Math.round(val('ds')),C=Math.round(val('dm'));
if(![T,S,C].every(Number.isFinite))return;
S=Math.max(2,S-S%2);C=Math.max(1,C%2?C:C-1);
if(changed==='total'){T=Math.min(19,Math.max(5,T%2?T:T-1));S=Math.max(2,Math.floor((T-C)/4)*2);C=T-2*S;if(C<1){S=Math.max(2,Math.floor((T-1)/4)*2);C=T-2*S;}}
while(2*S+C>19){if(changed==='center'&&C>1)C-=2;else if(S>2)S-=2;else C-=2;}
T=2*S+C;
$('dc').value=String(T);$('ds').value=String(S);$('dm').value=String(C);
}
function stepZones(key,dir){
let S=val('ds'),C=val('dm');
if(key==='total'||key==='side')S+=2*dir;else C+=2*dir;
if(S<2||C<1||2*S+C>19)return;
$('dc').value=String(2*S+C);$('ds').value=String(S);$('dm').value=String(C);previewDismissed=false;render();
}
function syncZoneSteppers(){const S=val('ds'),C=val('dm'),T=2*S+C;
document.querySelectorAll('[data-dstep]').forEach(btn=>{const up=Number(btn.dataset.dir)>0,key=btn.dataset.dstep;
btn.disabled=key==='center'?(up?T+2>19:C-2<1):(up?T+4>19:S-2<2);});
const note=$('d-sum-note');if(note)note.textContent=`좌/우 ${S}개 × 2 + 중앙 ${C}개 = 합계 ${T}개 (숫 ${(T+1)/2} + 암 ${(T-1)/2})`;}
function compute(){
const m=val('width'),h=val('thick'),angle=slopeAngle(),n=val({A:'ac',B:'bc',C:'cc',D:'dc'}[mode]);
const endsSelected=endsSelectedFor(mode);
const edge=endsSelected?effectiveEdge(val('edge-len')):0;
// Every numeric field except angle must stay positive; unchecked optional edge fields are ignored.
const ends=endsSelected&&edge>0;
if(slopeMode()==='offset'&&Number.isFinite(angle)&&angle>=80)return {error:'기준선 좌/우 수치가 주먹장 높이에 비해 너무 큽니다 (경사 80° 미만).'};
if([m,h,angle,n,edge].some(v=>!Number.isFinite(v))||m<=0||h<=0||angle<0||angle>=80||!Number.isInteger(n)||n%2===0||n<3||n>19||edge<0||edge*2>=m)return {error:'부재 치수, 주먹장 개수(홀수) 및 좌/우 주먹장 길이를 확인해 주세요.'};
let step=0,total=0,tooth=0,gap=0,diagonalRequired=true,diagonalCount=n;
let dSegments=null;
if(mode==='D'){
const r=computeZones(m,n,ends,edge);if(r.error)return r;({dSegments,tooth,gap,total,diagonalRequired}=r);
}else if(!ends&&(mode==='A'||mode==='B')){
const aw=m/n;if(!(aw>0))return {error:'주먹장의 길이는 0보다 커야 합니다.'};
if(whole(m/n)){step=m/n;total=m;diagonalRequired=false;}else{step=Math.max(Math.floor(m/n)+1,Math.ceil(aw),Math.round(m*1.1/n));total=step*n;}
 }else if(mode==='A'||mode==='B'){
// 좌/우 주먹장이 있으면 파란 대각선은 좌/우를 제외한 중앙 구간만 계산한다.
const centerWidth=m-2*edge;
diagonalCount=n-2;
if(whole(centerWidth/diagonalCount)){step=centerWidth/diagonalCount;diagonalRequired=false;}else step=Math.max(1,Math.floor(centerWidth/diagonalCount)+1,Math.round(centerWidth*1.1/diagonalCount));
total=diagonalCount*step;
}else{
// C형도 A/B와 같이 개수 n = 전체 구간 수(남김+제거). 남김 (n+1)/2, 제거 (n-1)/2
// 좌/우 주먹장 지정 시 B형과 같이 양끝 edge + 중앙 n-2구간(제거로 시작·끝) → 남김 (n-3)/2, 제거 (n-1)/2, 대각선은 중앙만
const t=val('ct'),cw=m-2*edge,keepCount=ends?(n-3)/2:(n+1)/2,cutCount=(n-1)/2;if(n<3||!(t>0)||keepCount*t>=cw)return {error:ends?'C형은 주먹장 길이 × 남김 주먹장 수가 중앙 구간(부재 가로 − 좌/우 주먹장)보다 작아야 합니다.':'C형은 주먹장 길이 × 남김 주먹장 수가 부재 가로보다 작아야 합니다.'};
const horizontalGap=(cw-keepCount*t)/cutCount;
// 주먹장·간격이 모두 정수면 가로만으로 표시 가능 → 대각선 불필요
if((keepCount===0||whole(t))&&whole(horizontalGap)){tooth=t;gap=horizontalGap;total=cw;diagonalRequired=false;}
else{
const x=keepCount===0?0:Math.round(t*1000),y=Math.round(horizontalGap*1000),d=gcd(x,y),u=x/d,v=y/d,base=keepCount*u+cutCount*v;
if(base<=0||base>10000000)return {error:'정수 분할 범위를 초과했습니다.'};
const multiplier=Math.max(1,Math.floor(cw/base)+1);tooth=u*multiplier;gap=v*multiplier;total=base*multiplier;
}
}
const centerDiag=ends,compareWidth=centerDiag?m-2*edge:m;
if(!((diagonalRequired?total>compareWidth:total>=compareWidth)&&total<10000000))return {error:'대각선 길이 조건을 확인해 주세요.'};
const segments=[];
if(mode==='D')segments.push(...dSegments);
else if(mode==='C'){
const t=val('ct'),keepCount=ends?(n-3)/2:(n+1)/2,horizontalGap=(m-2*edge-keepCount*t)/((n-1)/2);
if(ends){segments.push({w:edge,kind:'edge'});for(let i=0;i<n-2;i++)segments.push({w:i%2===0?horizontalGap:t,kind:i%2===0?'cut':'keep'});segments.push({w:edge,kind:'edge'});}
else for(let i=0;i<n;i++)segments.push({w:i%2===0?t:horizontalGap,kind:i%2===0?'keep':'cut'});
}else{
if(ends)segments.push({w:edge,kind:'edge'});
const segmentCount=ends?n-2:n;
for(let i=0;i<segmentCount;i++)segments.push({w:(m-2*edge)/segmentCount,kind:ends?(i%2===0?'cut':'keep'):(i%2===0?'keep':'cut')});
if(ends)segments.push({w:edge,kind:'edge'});
}
const cumulative=[0];segments.forEach(s=>cumulative.push(cumulative.at(-1)+s.w));
const marks=mode==='A'||mode==='B'?Array.from({length:diagonalCount+1},(_,i)=>i*step):ends?cumulative.slice(1,-1).map(v=>(v-edge)*total/(m-2*edge)):cumulative.map(v=>v*total/m);
return {centerDiag,m,h,angle,slopeMode:slopeMode(),offset:val('offset'),n,diagonalCount,ends,edge,step,total,tooth,gap,segments,cumulative,marks,diagonalRequired};
}
/* 경계 i의 기울기 방향 (-1/0/+1). 양끝 0, 좌/우 주먹장 경계는 경사 적용 여부에 따름 */
function borderDirection(r,i,slopeEnds){const last=r.cumulative.length-1;if(i<=0||i>=last)return 0;if(r.ends&&(i===1||i===last-1))return slopeEnds?(i===1?-1:1):0;return i%2===1?-1:1;}
/* 계산된 값: 좌측 기준 누적 치수를 주먹장(숫·좌/우 주먹장 구간) 하나씩 묶어 '왼쪽 경계 ~ 오른쪽 경계'로 표시.
   수치(mm) 모드면 기울어진 경계는 기준선 ± 수치 두 값 */
function cumulativeBlock(r){
const slopeEnds=checked('edge-slope')&&!edgeVertical,offset=r.slopeMode==='offset'&&r.offset>0?r.offset:0,last=r.cumulative.length-1;
const at=b=>{const x=r.cumulative[b];if(b===0||b===last)return fmt(x);return offset&&borderDirection(r,b,slopeEnds)!==0?`${fmt(x-offset/2)}·${fmt(x+offset/2)}`:fmt(x);};
const items=[];r.segments.forEach((sg,i)=>{if(sg.kind==='keep'||sg.kind==='edge')items.push(`<span class="cum-chip${sg.kind==='edge'?' edge':''}${offset?' pair':''}">${at(i)} ~ ${at(i+1)}</span>`);});
return `<div class="cumulative"><small>누적 치수 (좌측 기준, mm · 주먹장별 왼쪽 ~ 오른쪽)${offset?` · 경사 폭 ${fmt(offset)} (기준선 ± ${fmt(offset/2)})`:''}</small><div class="cum-chips">${items.join('')}</div></div>`;
}
function shape(tag,attrs={},parent=$('drawing'),label){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(label!==undefined)el.textContent=label;parent.append(el);return el;}
function draw(r){
const svg=$('drawing');svg.replaceChildren();svg.setAttribute('stroke-width','0.7');const X=39,W=340,H=Math.min(88,W*r.h/r.m),centerWidth=r.centerDiag?r.m-2*r.edge:r.m;
const diagonalVisible=showDiagonal&&r.diagonalRequired;
// 주먹장 윗선 위 부재 높이: 대각선 유무와 관계없이 고정 (최대 대각선 높이 145 + 여백이 들어가는 높이)
const riseRaw=Math.min(145,W*Math.sqrt(Math.max(0,r.total*r.total-centerWidth*centerWidth))/r.m),Y=24+170;
const lineX=r.centerDiag?X+W*r.edge/r.m:X, lineW=r.centerDiag?W*centerWidth/r.m:W;
const rise=riseRaw,mid=Y+H/2;
const xp=v=>X+W*v/r.m,xd=v=>lineX+lineW*v/r.total;
const slopeActive=showSlope&&r.angle>0,drawingAngle=slopeActive?r.angle:0,tilt=H/2*Math.tan(drawingAngle*Math.PI/180),slopeEnds=checked('edge-slope')&&!edgeVertical;
const borders=r.cumulative.map((v,i)=>{
const direction=borderDirection(r,i,slopeEnds);
return {x:xp(v),top:xp(v)+tilt*direction,bottom:xp(v)-tilt*direction,direction};
});
// 아래쪽 치수선과 마지막 텍스트의 글리프가 SVG 경계에 걸리지 않도록 하단 40px 이상 확보
const dimensionBottom=Y+H+(r.centerDiag?54:42);
svg.setAttribute('viewBox',`0 0 420 ${dimensionBottom+28}`);
const defs=shape('defs'),pat=shape('pattern',{id:'joint-hatch',width:8,height:8,patternUnits:'userSpaceOnUse'},defs);
shape('rect',{width:8,height:8,fill:'#fee2e2'},pat);shape('path',{d:'M0 8 L8 0 M0 0 L8 8',stroke:'#dc2626','stroke-width':0.4},pat);
const clip=shape('clipPath',{id:'joint-clip'},defs);shape('rect',{x:X,y:Y,width:W,height:H},clip);
const extensionTop=24;
shape('rect',{x:X,y:extensionTop,width:W,height:Y-extensionTop,fill:'#fb923c','fill-opacity':.13});
shape('rect',{x:X,y:Y,width:W,height:H,fill:'#fb923c','fill-opacity':.13});
shape('text',{x:X+10,y:extensionTop+30,fill:'#ea580c','font-size':24,'font-weight':700},svg,'부재');
const fillGroup=shape('g',{'clip-path':'url(#joint-clip)'});
if(showJoint)r.segments.forEach((s,i)=>{if(s.kind!=='cut'&&s.kind!=='edge')return;const a=borders[i],b=borders[i+1];shape('polygon',{points:`${a.top},${Y} ${b.top},${Y} ${b.bottom},${Y+H} ${a.bottom},${Y+H}`,fill:s.kind==='edge'?'#16a34a':'url(#joint-hatch)','fill-opacity':s.kind==='edge'?.43:1},fillGroup);});
if(showJoint||showSlope)borders.slice(1,-1).forEach(p=>{const hasSlope=slopeActive&&Math.abs(p.direction)>1e-9;shape('line',{x1:hasSlope?p.top:p.x,y1:Y,x2:hasSlope?p.bottom:p.x,y2:Y+H,stroke:hasSlope?'#9333ea':'#dc2626','stroke-width':1.3},fillGroup);});
shape('path',{d:`M${X} ${extensionTop} V${Y+H} M${X+W} ${extensionTop} V${Y+H}`,fill:'none',stroke:'#ea580c','stroke-width':1.5});
r.segments.forEach((s,i)=>{const a=borders[i],b=borders[i+1];const cutTop=showJoint&&s.kind==='cut';const topDash=!cutTop&&(!showJoint||s.kind==='keep'||s.kind==='edge'),bottomDash=showJoint&&s.kind==='cut';const line=(x1,x2,y,dash)=>{const attrs={x1,y1:y,x2,y2:y,stroke:'#ea580c','stroke-width':dash?0.8:1.5};if(dash)attrs['stroke-dasharray']='5 4';shape('line',attrs);};if(showHeight||cutTop)line(a.top,b.top,Y,topDash);line(a.bottom,b.bottom,Y+H,bottomDash);});
const offsetLines=slopeActive&&r.slopeMode==='offset',segmentLabels=(showDiagonal||showJoint)&&r.segments.length<=13;
if(segmentLabels){
if(offsetLines&&r.offset>0){
// 수치(mm) 모드: 기울어진 경계는 기준선 ± 수치/2 두 점으로 나누고, 평평한 구간과 경사 폭(수치) 구간 길이를 각각 표시
const half=r.offset/2,last=r.cumulative.length-1,pts=[{x:0}];
for(let b=1;b<last;b++){const x=r.cumulative[b];if(Math.abs(borders[b].direction)>1e-9){pts.push({x:x-half});pts.push({x:x+half,band:true});}else pts.push({x});}
pts.push({x:r.m});
for(let k=1;k<pts.length;k++){const a=pts[k-1].x,b=pts[k].x,midMm=(a+b)/2,seg=r.segments[r.cumulative.findIndex((c,ci)=>ci>0&&c>=midMm)-1];
// 경사 폭 구간(수치)은 보라, 좌/우 주먹장 안은 초록, 나머지 파랑
shape('text',{x:xp(midMm),y:Y+H+14,fill:pts[k].band?'#9333ea':seg&&seg.kind==='edge'?'#16a34a':'#2563eb','font-size':8.5,'font-weight':600,'text-anchor':'middle'},svg,fmt(b-a));}
}else r.segments.forEach((s,i)=>{const a=borders[i],b=borders[i+1];shape('text',{x:(a.x+b.x)/2,y:Y+H+14,fill:s.kind==='edge'?'#16a34a':'#2563eb','font-size':8.5,'font-weight':600,'text-anchor':'middle'},svg,fmt(s.w));});
}
// 중심선은 경사각 작도용 — 수치(mm) 모드에서는 불필요
if(showCenter&&r.slopeMode!=='offset'){shape('line',{x1:X,y1:mid,x2:X+W,y2:mid,stroke:'#64748b','stroke-dasharray':'5 4'});shape('text',{x:X+W+7,y:mid+4,fill:'#64748b','font-size':10,'font-weight':700},svg,'중심선');}
if(diagonalVisible){const diagonalPad=24,diagonalBaseY=Y+H,guideTop=Math.max(extensionTop+34,diagonalBaseY-rise-40),diagonalLength=Math.hypot(lineW,rise)||1,diagonalDx=lineW/diagonalLength,diagonalDy=-rise/diagonalLength,diagonalAngle=Math.atan2(-rise,lineW)*180/Math.PI,diagonalEndX=lineX+lineW+diagonalDx*diagonalPad,diagonalEndY=diagonalBaseY-rise+diagonalDy*diagonalPad;
shape('line',{x1:lineX-diagonalDx*diagonalPad,y1:diagonalBaseY-diagonalDy*diagonalPad,x2:diagonalEndX,y2:diagonalEndY,stroke:'#2563eb','stroke-width':0.8});
r.marks.forEach((v,i)=>{const y=diagonalBaseY-rise*v/r.total;const showGuide=r.centerDiag?true:i>0&&i<r.marks.length-1;if(showGuide)shape('line',{x1:xd(v),y1:guideTop,x2:xd(v),y2:diagonalBaseY+16,stroke:'#0d9488','stroke-dasharray':'3 3'});shape('circle',{cx:xd(v),cy:y,r:2.2,fill:'#2563eb'});});
if(r.marks.length<=17){if(view==='each')r.marks.slice(0,-1).forEach((v,i)=>{const next=r.marks[i+1],z=(v+next)/2,x=xd(z),y=diagonalBaseY-rise*z/r.total-8;shape('text',{x,y,fill:'#2563eb','font-size':10,'font-weight':650,'text-anchor':'middle',transform:`rotate(${diagonalAngle} ${x} ${y})`},svg,fmt(next-v));});else (r.centerDiag?r.marks.slice(1):r.marks.slice(1,-1)).forEach(v=>{const x=xd(v),y=diagonalBaseY-rise*v/r.total-8;shape('text',{x,y,fill:'#2563eb','font-size':10,'font-weight':650,'text-anchor':'middle',transform:`rotate(${diagonalAngle} ${x} ${y})`},svg,fmt(v));});}
}
// 대각선이 불필요해도 분할 위치의 수직 점선 가이드는 표시 (대각선 있을 때와 같은 위치·색)
// 수치(mm) 모드에서 기울어진 경계는 보라 수직선(기준선 ± 수치)으로 대신하므로 가운데 청록 점선 생략
if(showDiagonal&&!r.diagonalRequired)r.cumulative.slice(1,-1).forEach((v,j)=>{if(offsetLines&&Math.abs(borders[j+1].direction)>1e-9)return;shape('line',{x1:xp(v),y1:Math.max(extensionTop+34,Y-90),x2:xp(v),y2:Y+H+16,stroke:'#0d9488','stroke-dasharray':'3 3'});});
// 수치(mm) 입력 모드: 기준선(경계)에서 좌/우로 수치만큼 떨어진 수직선 — 경사선의 위/아래 끝점을 잇는 표시선
if(offsetLines)borders.slice(1,-1).forEach(p=>{if(Math.abs(p.direction)<1e-9)return;const dx=Math.abs(p.top-p.x);for(const x of [p.x-dx,p.x+dx])shape('line',{x1:x,y1:Y-6,x2:x,y2:Y+H+6,stroke:'#9333ea','stroke-dasharray':'2 2'});});
let slopeLabelIndex=0;
// 수치(mm) 모드에서 하단에 경사 폭이 표시되면 경사선 옆 '수치mm' 라벨은 생략
if(slopeActive&&!(offsetLines&&r.offset>0&&segmentLabels))borders.slice(1,-1).forEach(p=>{if(Math.abs(p.direction)<1e-9)return;const labelDir=p.direction,x=labelDir>0?p.x+11:p.x-11,y=slopeLabelIndex%2===0?mid-14:mid+20;slopeLabelIndex++;shape('text',{x:Math.max(14,Math.min(406,x)),y,fill:'#9333ea','font-size':8.5,'font-weight':600,'text-anchor':labelDir>0?'start':'end'},svg,r.slopeMode==='offset'?`${fmt(r.offset)}mm`:`${fmt(r.angle)}°`);});
if(showHeight){
shape('line',{x1:X-12,y1:Y,x2:X-12,y2:Y+H,stroke:'#ea580c'});
shape('line',{x1:X-17,y1:Y,x2:X-7,y2:Y,stroke:'#ea580c'});
shape('line',{x1:X-17,y1:Y+H,x2:X-7,y2:Y+H,stroke:'#ea580c'});
shape('text',{x:X-17,y:mid+4,fill:'#ea580c','font-size':12,'font-weight':700,'text-anchor':'end'},svg,fmt(r.h));
}
shape('line',{x1:X,y1:Y+H+(r.centerDiag?32:20),x2:X+W,y2:Y+H+(r.centerDiag?32:20),stroke:'#ea580c'});
shape('line',{x1:X,y1:Y+H+(r.centerDiag?27:15),x2:X,y2:Y+H+(r.centerDiag?37:25),stroke:'#ea580c'});
shape('line',{x1:X+W,y1:Y+H+(r.centerDiag?27:15),x2:X+W,y2:Y+H+(r.centerDiag?37:25),stroke:'#ea580c'});
shape('text',{x:210,y:Y+H+(r.centerDiag?54:42),fill:'#ea580c','font-size':12,'font-weight':700,'text-anchor':'middle'},svg,`부재 가로 ${fmt(r.m)}`);
}
function detail(label,value,color){return `<div class="detail"><span>${label}</span><strong style="color:${color}">${fmt(value)} mm</strong></div>`;}
function render(){
syncAutoInputs();
const endsSelected=endsSelectedFor(mode);
const edge=endsSelected?val('edge-len'):0;
const ends=endsSelected&&Number.isFinite(edge)&&edge>0;
for(const t of ['A','B','C','D']){document.querySelector(`[data-mode="${t}"]`).setAttribute('aria-selected',String(mode===t));$(t.toLowerCase()+'-panel').classList.toggle('hidden',mode!==t);}
$('type-title').textContent=mode==='D'?'D형 · 3영역 몰아넣기 (좌/우 대칭)':mode==='A'?'A형 · 균등 분할':mode==='B'?'B형 · 좌/우 주먹장 구분':'C형 · 주먹장 고정 / 간격 자동';
$('edge-wrap').classList.toggle('hidden',!endsSelected);
$('angle-wrap').classList.toggle('hidden',slopeMode()!=='angle');$('offset-wrap').classList.toggle('hidden',slopeMode()!=='offset');$('slope-hint').textContent=slopeMode()==='angle'?'경사선이 수직에서 기울어진 각도':'경사에 필요한 가로 폭 (부재 상단선 기준)';
$('edge-slope').disabled=!ends;
$('edge-slope-wrap').classList.toggle('unavailable',!ends);
$('edge-slope-wrap').title=ends?'':'좌/우 주먹장 길이를 0보다 크게 입력해 주세요.';
$('drawing-status').textContent=`${mode}형`;
syncCountSteppers();syncDeltaSteppers();syncZoneSteppers();
document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
const diagonalToggle=$('diagonal-toggle');diagonalToggle.disabled=false;diagonalToggle.setAttribute('aria-pressed',String(showDiagonal));diagonalToggle.textContent=showDiagonal?'대각선 보임':'대각선 숨김';
const heightToggle=$('height-toggle');heightToggle.setAttribute('aria-pressed',String(showHeight));heightToggle.textContent=showHeight?'주먹장 높이 보임':'주먹장 높이 숨김';
const centerToggle=$('center-toggle'),centerNeeded=slopeMode()!=='offset';centerToggle.disabled=!centerNeeded;centerToggle.setAttribute('aria-pressed',String(centerNeeded&&showCenter));centerToggle.textContent=centerNeeded?(showCenter?'중심선 보임':'중심선 숨김'):'중심선 불필요';
const jointToggle=$('joint-toggle');jointToggle.setAttribute('aria-pressed',String(showJoint));jointToggle.textContent=showJoint?'주먹장 보임':'주먹장 숨김';
const slopeToggle=$('slope-toggle');slopeToggle.setAttribute('aria-pressed',String(showSlope));slopeToggle.textContent=showSlope?'경사각 보임':'경사각 숨김';
const edgeVerticalToggle=$('edge-vertical-toggle');edgeVerticalToggle.disabled=!ends;edgeVerticalToggle.setAttribute('aria-pressed',String(ends&&edgeVertical));edgeVerticalToggle.title=ends?(edgeVertical?'좌/우 주먹장을 세로 90°로 표시 중':'좌/우 주먹장을 세로 90°로 표시'):'좌/우 주먹장이 없는 유형에서는 적용되지 않습니다.';
$('drawing').closest('.workspace-preview').classList.toggle('hidden',previewDismissed);
$('drawing').closest('.workspace').classList.toggle('preview-dismissed',previewDismissed);
document.querySelector('.show-preview')?.toggleAttribute('hidden',!previewDismissed);
if(previewDismissed)return;
const r=compute();if(r.error){$('result').innerHTML=`<div class="error">${r.error}</div>`;$('drawing').replaceChildren();lastResult=null;if(cad.open)closeCad();return;}
diagonalToggle.disabled=!r.diagonalRequired;diagonalToggle.setAttribute('aria-pressed',String(!!(showDiagonal&&r.diagonalRequired)));diagonalToggle.textContent=r.diagonalRequired?(showDiagonal?'대각선 보임':'대각선 숨김'):'대각선 불필요';
let html=r.diagonalRequired?`<div class="metrics"><div class="metric"><small>대각선 총길이</small><strong>${fmt(r.total)} mm</strong></div><div class="metric"><small>${mode==='C'||mode==='D'?'대각선 주먹장 길이':'대각선 균등 분할'}</small><strong>${fmt(mode==='C'||mode==='D'?r.tooth:r.step)} mm</strong></div></div>`:mode==='C'||mode==='D'?`<div class="metrics"><div class="metric"><small>가로 주먹장 길이</small><strong>${fmt(r.tooth)} mm</strong></div><div class="metric"><small>${mode==='D'?'영역 사이 간격':'가로 간격'}</small><strong>${fmt(r.gap)} mm</strong></div></div>`:`<div class="metrics"><div class="metric"><small>가로 균등 분할</small><strong>${fmt(r.step)} mm</strong></div></div>`;
if(!r.diagonalRequired)html+=cumulativeBlock(r);
$('result').innerHTML=html;draw(r);lastResult=r;if(cad.open)cadRedraw();
}
function flipDrawingToggle(key){
if(key==='diagonal')showDiagonal=!showDiagonal;
else if(key==='height')showHeight=!showHeight;
else if(key==='center'){showCenter=!showCenter;if(showCenter)showHeight=true;}
else if(key==='joint'){showJoint=!showJoint;if(showJoint)showHeight=true;}
else if(key==='slope')showSlope=!showSlope;
else if(key==='edge-vertical'){edgeVertical=!edgeVertical;previewDismissed=false;render();return;}
syncEduFromToggles();
previewDismissed=false;
render();
}
document.querySelectorAll('input').forEach(el=>{
if(el.id==='edu-mode')return;
if(el.type==='number'){
el.addEventListener('keydown',e=>{if(e.key==='-'||e.key==='+'||e.key==='e'||e.key==='E'||(e.key==='.'&&el.step!=='any')||(e.key==='.'&&el.value.includes('.')))e.preventDefault();});
el.addEventListener('paste',()=>requestAnimationFrame(()=>normalizeNumberInput(el)));
}
el.addEventListener('input',()=>{if(el.type==='number')normalizeNumberInput(el);previewDismissed=false;render()});
el.addEventListener('change',()=>{if(el.type==='number')normalizeNumberInput(el);previewDismissed=false;render()});
});
$('edu-mode').addEventListener('change',()=>{
if(eduSyncing)return;
applyEduMode($('edu-mode').checked);
previewDismissed=false;
render();
});
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;previewDismissed=false;render()}));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;previewDismissed=false;render()}));
document.querySelectorAll('.count-step[data-count]').forEach(btn=>btn.addEventListener('click',()=>stepCount(btn.dataset.count,Number(btn.dataset.dir))));
// 부재 가로: ±1 / ±10 / ±100 증감, 최솟값(1mm) 아래로는 내려가지 않음
function stepDelta(id,delta){const el=$(id);if(!el)return;normalizeNumberInput(el);let n=Number(el.value);if(!Number.isFinite(n))n=0;n=Number((n+delta).toFixed(3));el.value=String(Math.max(1,n));previewDismissed=false;render();}
function syncDeltaSteppers(){document.querySelectorAll('.delta-step').forEach(btn=>{const n=Number($(btn.dataset.target)?.value),d=Number(btn.dataset.delta);btn.disabled=d<0&&Number.isFinite(n)&&n+d<1;});}
document.querySelectorAll('.delta-step').forEach(btn=>btn.addEventListener('click',()=>stepDelta(btn.dataset.target,Number(btn.dataset.delta))));
document.querySelectorAll('[data-dstep]').forEach(btn=>btn.addEventListener('click',()=>stepZones(btn.dataset.dstep,Number(btn.dataset.dir))));
// D형 개수를 직접 입력하면 공통 렌더보다 먼저(문서 캡처 단계) 합계 기준으로 재분배
document.addEventListener('change',e=>{const key={dc:'total',ds:'side',dm:'center'}[e.target.id];if(key){normalizeNumberInput(e.target);balanceZones(key);}},true);
$('diagonal-toggle').addEventListener('click',()=>flipDrawingToggle('diagonal'));
$('height-toggle').addEventListener('click',()=>flipDrawingToggle('height'));
$('center-toggle').addEventListener('click',()=>flipDrawingToggle('center'));
$('joint-toggle').addEventListener('click',()=>flipDrawingToggle('joint'));
$('slope-toggle').addEventListener('click',()=>flipDrawingToggle('slope'));
$('edge-vertical-toggle').addEventListener('click',()=>flipDrawingToggle('edge-vertical'));
$('figure-fullscreen-toggle').addEventListener('click',openCad);
$('reset').addEventListener('click',()=>{for(const [id,v] of Object.entries(defaults)){const el=$(id);if(el.id==='edu-mode')continue;if(el.type==='checkbox')el.checked=v;else el.value=v;}mode='A';view='each';edgeVertical=false;applyEduMode(false);previewDismissed=true;render();document.querySelector('.show-preview')?.removeAttribute('hidden');openInputMenu();});
/* ===== 작도 상세 보기 (CAD): 실제 mm 좌표로 그리고 휠·드래그·핀치로 확대/이동, 확대할수록 세부 치수 표시 =====
   미리보기 표시 토글(주먹장·높이·경사각·중심선)과 관계없이 항상 전부 그림. 기하(부재·주먹장)는 mm 단위 그대로, 선 굵기·글자·치수선 간격은 화면 px 고정 (k = mm/px 로 매 프레임 다시 그림) */
const REAL_PX_PER_MM=96/25.4;
const cad={open:false,s:1,fitS:1,x0:0,y0:0,pointers:new Map(),raf:0};
const cadExt=r=>Math.max(r.h*1.5,Math.min(r.m*0.12,r.h*4));
const cadFmt=v=>fmt(Math.round(v*100)/100);
function cadSize(){const svg=$('cad-svg');return {w:Math.max(1,svg.clientWidth),h:Math.max(1,svg.clientHeight)};}
function cadFit(){const r=lastResult;if(!r)return;const {w,h}=cadSize(),ext=cadExt(r),left=90,right=50,top=30,bottom=175;
cad.s=Math.max(1e-4,Math.min((w-left-right)/r.m,(h-top-bottom)/(ext+r.h)));cad.fitS=cad.s;
cad.x0=-(left+Math.max(0,w-left-right-r.m*cad.s)/2)/cad.s;
cad.y0=-ext-(top+Math.max(0,h-top-bottom-(ext+r.h)*cad.s)/2)/cad.s;}
function zoomAt(px,py,f){const s2=Math.min(400,Math.max(cad.fitS*0.25,cad.s*f)),mx=cad.x0+px/cad.s,my=cad.y0+py/cad.s;cad.s=s2;cad.x0=mx-px/s2;cad.y0=my-py/s2;cadRedraw();}
function cadRedraw(){if(!cad.raf)cad.raf=requestAnimationFrame(()=>drawCad());}
// exp: 파일 저장용 (exp.svg에 실척 1:1, 모눈 없이 전체 범위를 그림)
function drawCad(exp){
if(!exp)cad.raf=0;const r=lastResult;if(!r||(!exp&&!cad.open))return;const svg=exp?exp.svg:$('cad-svg');
const s=exp?REAL_PX_PER_MM:cad.s,k=1/s,m=r.m,h=r.h,ext=cadExt(r);
const view=exp?{x0:-90*k,y0:-ext-12*k,w:(m+150*k)*s,h:(ext+12*k+h+200*k)*s}:{x0:cad.x0,y0:cad.y0,...cadSize()};
const W=view.w,HS=view.h;
svg.setAttribute('viewBox',`${view.x0} ${view.y0} ${W*k} ${HS*k}`);svg.replaceChildren();
const px=v=>v*k,S=(tag,a,label)=>shape(tag,a,svg,label);
const L=(x1,y1,x2,y2,stroke,wPx=1,dash)=>{const a={x1,y1,x2,y2,stroke,'stroke-width':px(wPx)};if(dash)a['stroke-dasharray']=dash.map(px).join(' ');return S('line',a);};
const T=(x,y,str,o={})=>S('text',{x,y,fill:o.fill||'#334155','font-size':px(o.size||10.5),'font-weight':o.weight||600,'text-anchor':o.anchor||'middle',...(o.rotate?{transform:`rotate(${o.rotate} ${x} ${y})`}:{})},str);
const textW=(str,size=10.5)=>String(str).length*size*0.6;
let hidden=0;
// 모눈: 화면에서 9px 이상 되는 가장 작은 간격 + 그 10배(2계열은 5배) 굵은 모눈. 원점 = 부재 왼쪽 아래
const vx0=view.x0,vy0=view.y0,vx1=vx0+W*k,vy1=vy0+HS*k;
const steps=[0.1,0.2,0.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000];
const minor=steps.find(st=>st*s>=9)||20000,major=minor*(String(minor)[0]==='2'?5:10);
const grid=st=>{let d='';for(let i=Math.ceil(vx0/st);i*st<=vx1;i++)d+=`M${i*st} ${vy0}V${vy1}`;for(let i=Math.ceil((vy0-h)/st);h+i*st<=vy1;i++)d+=`M${vx0} ${h+i*st}H${vx1}`;return d;};
if(exp){S('rect',{x:vx0,y:vy0,width:W*k,height:HS*k,fill:'#fff'});exp.size={w:W*k,h:HS*k};}
else{S('path',{d:grid(minor),stroke:'#eef1f5','stroke-width':px(1),fill:'none'});
S('path',{d:grid(major),stroke:'#dde3ea','stroke-width':px(1),fill:'none'});}
// 부재
S('rect',{x:0,y:-ext,width:m,height:ext+h,fill:'#fb923c','fill-opacity':.1});
S('path',{d:`M0 ${-ext}V${h}H${m}V${-ext}`,fill:'none',stroke:'#ea580c','stroke-width':px(1.5)});
L(0,-ext,m,-ext,'#ea580c',0.8,[6,4]);
T(px(8),-ext+px(20),'부재',{fill:'#ea580c',size:14,weight:700,anchor:'start'});
// 주먹장 경계 (실제 경사: 위/아래 끝점이 기준선 ± h/2·tan(각))
const slopeActive=r.angle>0,tilt=slopeActive?h/2*Math.tan(r.angle*Math.PI/180):0,slopeEnds=checked('edge-slope')&&!edgeVertical;
const B=r.cumulative.map((v,i)=>{const d=borderDirection(r,i,slopeEnds);return {x:v,top:v+tilt*d,bottom:v-tilt*d,sloped:tilt>0&&d!==0};});
const defs=S('defs',{}),pat=shape('pattern',{id:'cad-hatch',width:px(8),height:px(8),patternUnits:'userSpaceOnUse'},defs);
shape('rect',{width:px(8),height:px(8),fill:'#fee2e2'},pat);shape('path',{d:`M0 ${px(8)}L${px(8)} 0M0 0L${px(8)} ${px(8)}`,stroke:'#dc2626','stroke-width':px(0.5)},pat);
r.segments.forEach((sg,i)=>{if(sg.kind!=='cut'&&sg.kind!=='edge')return;const a=B[i],b=B[i+1];S('polygon',{points:`${a.top},0 ${b.top},0 ${b.bottom},${h} ${a.bottom},${h}`,fill:sg.kind==='edge'?'#16a34a':'url(#cad-hatch)','fill-opacity':sg.kind==='edge'?.43:1});});
r.segments.forEach((sg,i)=>{const a=B[i],b=B[i+1],cut=sg.kind==='cut';L(a.top,0,b.top,0,'#ea580c',cut?1.5:0.8,cut?null:[5,4]);L(a.bottom,h,b.bottom,h,'#ea580c',cut?0.8:1.5,cut?[5,4]:null);});
const offsetMode=r.slopeMode==='offset';
// 가이드: 경사각 모드 = 중심선 위치(청록, 치수 기준) / 수치 모드 = 수직 경계에만 청록. 경사 폭 수직선은 그리지 않음
B.slice(1,-1).forEach(p=>{if(offsetMode&&p.sloped)return;L(p.x,-ext*0.6,p.x,h+px(10),'#0d9488',0.8,[3,3]);});
// 경사각 라벨 (경사각 모드, 높이가 화면에서 36px 이상일 때)
if(slopeActive&&!offsetMode&&h*s>=36)B.slice(1,-1).forEach(p=>{if(!p.sloped)return;const dir=p.top>p.x?1:-1;T(p.x+dir*(tilt+px(5)),h*0.3,`${fmt(r.angle)}°`,{fill:'#9333ea',size:9.5,anchor:dir>0?'start':'end'});});
B.slice(1,-1).forEach(p=>L(p.sloped?p.top:p.x,0,p.sloped?p.bottom:p.x,h,p.sloped?'#9333ea':'#dc2626',1.4));
if(!offsetMode){L(-px(10),h/2,m+px(10),h/2,'#64748b',0.8,[5,4]);T(m+px(14),h/2+px(3.5),'중심선',{fill:'#64748b',size:9.5,anchor:'start'});}
// 높이 치수
const xh=-px(20);L(xh,0,xh,h,'#ea580c',1);L(xh-px(4),0,xh+px(4),0,'#ea580c',1);L(xh-px(4),h,xh+px(4),h,'#ea580c',1);
T(xh-px(5),h/2+px(4),cadFmt(h),{fill:'#ea580c',size:11,weight:700,anchor:'end'});
// 치수 체인: 글자가 구간 안에 들어가지 않으면 숨기고 개수를 셈 (확대하면 나타남)
// 구간이 화면에 일부만 보이면 글자를 보이는 부분 안으로 당김 (보이는 부분이 좁으면 생략)
const fitLabel=(a,b,twPx)=>{const lo=Math.max(a,vx0+px(4)),hi=Math.min(b,vx1-px(4)),half=px(twPx/2+2);if(hi-lo<half*2)return null;return Math.min(hi-half,Math.max(lo+half,(a+b)/2));};
const segAt=mm=>{for(let i=0;i<r.segments.length;i++)if(mm<=r.cumulative[i+1]+1e-9)return r.segments[i];return r.segments[r.segments.length-1];};
const colorOf=(a,b,band)=>band?'#9333ea':segAt((a+b)/2).kind==='edge'?'#16a34a':'#2563eb';
const chain=(pts,yPx,name)=>{const y=h+px(yPx);L(pts[0].x,y,pts[pts.length-1].x,y,'#94a3b8',0.8);
pts.forEach(p=>{L(p.x,h+px(4),p.x,y+px(3),'#d5dbe3',0.6);L(p.x-px(3),y+px(3),p.x+px(3),y-px(3),'#64748b',1);});
for(let i=1;i<pts.length;i++){const a=pts[i-1].x,b=pts[i].x,str=cadFmt(b-a);if(pts[i].band&&(b-a)*s<textW(str)+4){const mid=(a+b)/2;if(mid>=vx0&&mid<=vx1)T(mid,y-px(3.5),str,{fill:'#9333ea',size:9.5});continue;} // 수치(경사 폭)는 좁아도 항상 표시
if((b-a)*s<textW(str)+4){hidden++;continue;}const at=fitLabel(a,b,textW(str));if(at!==null)T(at,y-px(3.5),str,{fill:colorOf(a,b,pts[i].band)});}
T(-px(10),y+px(3.5),name,{fill:'#94a3b8',size:9.5,anchor:'end'});};
// 치수 기준: 수치 모드 = 부재 상단선(각 경계의 윗점) / 경사각 모드 = 가로 중심선(h/2)에서의 경계 위치
// 치수 기준: 수치 모드 = 평평한 구간 + 수치(경사 폭) 점들 (상단선 기준: 각 경사의 윗점·아랫점) / 경사각 모드 = 가로 중심선(h/2)에서의 경계 위치
const topBasis=offsetMode&&tilt>0;let detail,row=22;
if(topBasis){detail=[{x:0}];B.slice(1,-1).forEach(p=>{if(p.sloped){detail.push({x:p.x-tilt});detail.push({x:p.x+tilt,band:true});}else detail.push({x:p.x});});detail.push({x:m});chain(detail,row,'수치');}
else{detail=r.cumulative.map(x=>({x}));chain(detail,row,'중심선');}
row+=26;
// 누적 치수 (좌측 기준): 세로 글자, 앞 글자와 12px 미만이면 숨김
const y3=h+px(row);L(0,y3,m,y3,'#94a3b8',0.8);
// 수치 모드: 구간 경계마다 세로 기준 점선 (주먹장 윗선 ~ 누적 줄)
if(topBasis)detail.slice(1,-1).forEach((p,i)=>L(p.x,0,p.x,y3,p.band||detail[i+2]?.band?'#9333ea':'#64748b',0.6,[2,3]));T(-px(10),y3+px(3.5),'누적',{fill:'#94a3b8',size:9.5,anchor:'end'});
// 누적 라벨: 수치(경사 폭) 양끝 두 점은 '왼쪽·오른쪽' 한 라벨로 묶어 폭 가운데에 항상 표시 (보라). 나머지는 앞 라벨과 12px 미만이면 숨김
let lastPx=-1e9;detail.forEach((p,i)=>{L(p.x,y3-px(3),p.x,y3+px(3),p.band||detail[i+1]?.band?'#9333ea':'#64748b',1);
if(detail[i+1]?.band)return; // 경사 폭 왼쪽 점은 오른쪽 점에서 함께 표시
if(p.band){const a=detail[i-1].x,mid=(a+p.x)/2;lastPx=p.x*s;T(mid+px(3.5),y3+px(6),`${cadFmt(a)}·${cadFmt(p.x)}`,{rotate:-90,anchor:'end',size:10,fill:'#9333ea'});return;}
const at=p.x*s,isEnd=i===detail.length-1;if(at-lastPx<12&&!isEnd){hidden++;return;}lastPx=at;T(p.x+px(3.5),y3+px(6),cadFmt(p.x),{rotate:-90,anchor:'end',size:10});});
row+=56;
// 전체 치수
const y4=h+px(row);L(0,y4,m,y4,'#ea580c',1);for(const x of [0,m]){L(x,h+px(4),x,y4+px(4),'#fdba74',0.6);L(x-px(4),y4+px(4),x+px(4),y4-px(4),'#ea580c',1.2);}
{const str=`부재 가로 ${fmt(m)}`,at=fitLabel(0,m,textW(str,12)+8);if(at!==null)T(at,y4-px(5),str,{fill:'#ea580c',size:12,weight:700});}
if(exp)return;
$('cad-sub').textContent=`${mode}형 · 가로 ${fmt(m)} × 높이 ${fmt(h)} mm${tilt>0?(offsetMode?` · 경사 폭 ${fmt(r.offset)}`:` · 경사각 ${fmt(r.angle)}°`):''}`;
$('cad-zoom').textContent=`${s/REAL_PX_PER_MM>=10?Math.round(s/REAL_PX_PER_MM*100):Math.round(s/REAL_PX_PER_MM*1000)/10}%`;
$('cad-hint').textContent=hidden?`가려진 치수 ${hidden}개 · 확대하면 보입니다`:'';
}

/* ===== 작도 저장: SVG (실척 1:1, 단위 mm) / DXF (R12, mm, 원점 = 부재 왼쪽 아래, Y 위쪽 +) ===== */
function cadFileName(ext){const r=lastResult;return `dovetail-${mode}-${fmt(r.m).replace(/,/g,'')}x${fmt(r.h).replace(/,/g,'')}.${ext}`;}
function downloadText(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function exportSvg(){if(!lastResult)return;const svg=document.createElementNS(svgNS,'svg');const exp={svg};drawCad(exp);
svg.setAttribute('xmlns',svgNS);svg.setAttribute('width',`${exp.size.w.toFixed(2)}mm`);svg.setAttribute('height',`${exp.size.h.toFixed(2)}mm`);
svg.setAttribute('font-family','Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif');
downloadText(cadFileName('svg'),'<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(svg),'image/svg+xml');}
function exportDxf(){const r=lastResult;if(!r)return;const m=r.m,h=r.h,ext=cadExt(r),n=v=>String(Math.round(v*1000)/1000),out=[];
const slopeActive=r.angle>0,tilt=slopeActive?h/2*Math.tan(r.angle*Math.PI/180):0,slopeEnds=checked('edge-slope')&&!edgeVertical;
const B=r.cumulative.map((v,i)=>{const d=borderDirection(r,i,slopeEnds);return {x:v,top:v+tilt*d,bottom:v-tilt*d,sloped:tilt>0&&d!==0};});
const Y=y=>h-y; // 화면 좌표(y 아래 +, 0 = 주먹장 윗선) → DXF (0 = 부재 아래면, 위 +)
const line=(layer,x1,y1,x2,y2)=>out.push(0,'LINE',8,layer,10,n(x1),20,n(y1),30,0,11,n(x2),21,n(y2),31,0);
const text=(layer,x,y,str,th,rot=0)=>out.push(0,'TEXT',8,layer,10,n(x),20,n(y),30,0,40,n(th),1,str,50,rot,72,1,11,n(x),21,n(y),31,0);
const th=Math.max(1.5,Math.min(h*0.12,m*0.012)),gap=th*3.2,tick=th*0.5;
// 부재 외곽
line('BOARD',0,Y(-ext),0,0);line('BOARD',0,0,m,0);line('BOARD',m,0,m,Y(-ext));line('BOARD',0,Y(-ext),m,Y(-ext));
// 주먹장 윗선(구간별) · 경계선 · 경사 폭 보조선
r.segments.forEach((sg,i)=>{const a=B[i],b=B[i+1];line(sg.kind==='cut'?'JOINT':'BOARD',a.top,h,b.top,h);if(sg.kind==='edge')line('EDGE',a.top,h,b.top,h);});
const offsetMode=r.slopeMode==='offset'&&tilt>0;
B.slice(1,-1).forEach(p=>{line(p.sloped?'SLOPE':'JOINT',p.top,h,p.bottom,0);if(!p.sloped||!offsetMode)line('GUIDE',p.x,h+tick,p.x,-tick);});
if(!offsetMode&&tilt>0)line('GUIDE',0,h/2,m,h/2); // 경사각 모드: 가로 중심선 (치수 기준)
// 치수 체인
let detail; // 수치 = 평평한 구간 + 수치 점들, 경사각 = 가로 중심선 기준
if(offsetMode){detail=[0];B.slice(1,-1).forEach(p=>{if(p.sloped)detail.push(p.x-tilt,p.x+tilt);else detail.push(p.x);});detail.push(m);}else detail=r.cumulative.slice();
const chain=(pts,yy)=>{line('DIM',pts[0],yy,pts[pts.length-1],yy);pts.forEach(x=>{line('DIM',x,0,x,yy-tick);line('DIM',x-tick,yy-tick,x+tick,yy+tick);});for(let i=1;i<pts.length;i++)text('DIMTEXT',(pts[i-1]+pts[i])/2,yy+th*0.4,n(pts[i]-pts[i-1]),th);};
let yy=-gap;chain(detail,yy);yy-=gap;
if(offsetMode)detail.slice(1,-1).forEach(x=>line('GUIDE',x,h,x,yy)); // 구간 경계 세로 기준선
// 누적 (좌측 기준, 세로 글자)
line('DIM',0,yy,m,yy);const pairEnd=new Set();if(offsetMode)B.slice(1,-1).forEach(p=>{if(p.sloped)pairEnd.add(n(p.x+tilt));});
detail.forEach((x,i)=>{line('DIM',x,yy-tick,x,yy+tick);if(pairEnd.has(n(detail[i+1]??NaN)))return;if(pairEnd.has(n(x))){const a=detail[i-1];text('DIMTEXT',(a+x)/2+th*0.35,yy-tick-th*2.2,`${n(a)}-${n(x)}`,th*0.9,90);return;}text('DIMTEXT',x+th*0.35,yy-tick-th*2.2,n(x),th*0.9,90);});yy-=gap*2.6;
// 전체 · 높이
line('DIM',0,yy,m,yy);for(const x of [0,m]){line('DIM',x,0,x,yy-tick);line('DIM',x-tick,yy-tick,x+tick,yy+tick);}text('DIMTEXT',m/2,yy+th*0.4,`W ${n(m)}`,th*1.2);
const xh=-gap;line('DIM',xh,0,xh,h);line('DIM',xh-tick,0,xh+tick,0);line('DIM',xh-tick,h,xh+tick,h);text('DIMTEXT',xh-th*0.5,h/2,`H ${n(h)}`,th,90);
const layers=[['BOARD',30],['JOINT',1],['SLOPE',6],['EDGE',3],['GUIDE',4],['DIM',8],['DIMTEXT',5]];
const head=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,9,'$EXTMIN',10,n(-gap*2),20,n(yy-gap),30,0,9,'$EXTMAX',10,n(m+gap),20,n(h+ext),30,0,0,'ENDSEC',
0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,layers.length,...layers.flatMap(([nm,c])=>[0,'LAYER',2,nm,70,0,62,c,6,'CONTINUOUS']),0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES'];
downloadText(cadFileName('dxf'),[...head,...out,0,'ENDSEC',0,'EOF'].join('\r\n')+'\r\n','application/dxf');}
function openCad(){if(!lastResult)return;cad.open=true;$('cad-view').hidden=false;document.body.classList.add('cad-open');cadFit();drawCad();$('cad-close').focus();}
function closeCad(){cad.open=false;$('cad-view').hidden=true;document.body.classList.remove('cad-open');$('figure-fullscreen-toggle').focus();}
(()=>{const svg=$('cad-svg'),local=e=>{const b=svg.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};};
svg.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);zoomAt(p.x,p.y,Math.exp(-e.deltaY*(e.deltaMode===1?0.05:0.0015)));},{passive:false});
svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);cad.pointers.set(e.pointerId,local(e));svg.classList.add('dragging');});
svg.addEventListener('pointermove',e=>{const p=local(e);
if(lastResult){const xm=cad.x0+p.x/cad.s,ym=cad.y0+p.y/cad.s;$('cad-coord').textContent=`X ${xm.toFixed(1)} · Y ${(lastResult.h-ym).toFixed(1)} mm`;}
const prev=cad.pointers.get(e.pointerId);if(!prev)return;
if(cad.pointers.size===1){cad.x0-=(p.x-prev.x)/cad.s;cad.y0-=(p.y-prev.y)/cad.s;}
else{const o=[...cad.pointers].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(prev.x-o.x,prev.y-o.y),d1=Math.hypot(p.x-o.x,p.y-o.y);
cad.x0-=((p.x-prev.x)/2)/cad.s;cad.y0-=((p.y-prev.y)/2)/cad.s;if(d0>0)zoomAt((p.x+o.x)/2,(p.y+o.y)/2,d1/d0);}
cad.pointers.set(e.pointerId,p);cadRedraw();});
const end=e=>{cad.pointers.delete(e.pointerId);if(!cad.pointers.size)svg.classList.remove('dragging');};
svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
svg.addEventListener('dblclick',()=>{cadFit();cadRedraw();});
document.querySelectorAll('[data-cad]').forEach(b=>b.addEventListener('click',()=>{const {w,h}=cadSize(),a=b.dataset.cad;if(a==='fit'){cadFit();cadRedraw();}else if(a==='in')zoomAt(w/2,h/2,1.5);else if(a==='out')zoomAt(w/2,h/2,1/1.5);else if(a==='real')zoomAt(w/2,h/2,REAL_PX_PER_MM/cad.s);else if(a==='svg')exportSvg();else if(a==='dxf')exportDxf();}));
$('cad-close').addEventListener('click',closeCad);
document.addEventListener('keydown',e=>{if(!cad.open)return;const {w,h}=cadSize();if(e.key==='Escape')closeCad();else if(e.key==='+'||e.key==='=')zoomAt(w/2,h/2,1.5);else if(e.key==='-')zoomAt(w/2,h/2,1/1.5);else if(e.key==='0'){cadFit();cadRedraw();}});
window.addEventListener('resize',()=>{if(cad.open)cadRedraw();});})();
setupMobilePanels();
render();
})();
