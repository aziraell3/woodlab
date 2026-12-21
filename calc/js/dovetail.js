(()=>{
'use strict';
const $=id=>document.getElementById(id),val=id=>Number($(id).value),checked=id=>$(id).checked;
const fmt=v=>Number.isFinite(v)?Number(v.toFixed(3)).toLocaleString('ko-KR'):'—';
const svgNS='http://www.w3.org/2000/svg';
/* 화면에 보이는 유형 글자. 단독 페이지는 B형(A형과 계산이 같음)을 뺐으므로 C·D를 B·C로 보여 줌 (내부 코드는 그대로) */
const MODE_LABEL=document.querySelector('[data-mode="B"]')?{A:'A',B:'B',C:'C',D:'D'}:{A:'A',C:'B',D:'C'};
let mode='A',view='each',previewDismissed=false,showDiagonal=true,showHeight=true,showCenter=true,showJoint=true,showSlope=true,edgeVertical=false,lastResult=null;
const eduStorageKey='woodlab.dovetail.edu-mode.v5';
let eduSyncing=false;
// 부재 가로(m)를 부르는 말: 원본 계산기(calc/dovetail.html, 「부재의 폭」 칸이 있음)는 「길이」, 작업대 사본은 그대로 「가로」
const WIDTH_WORD=document.getElementById('board-len')?'길이':'가로';
const defaults=Object.fromEntries(Array.from(document.querySelectorAll('.app input')).map(el=>[el.id,el.type==='checkbox'||el.type==='radio'?el.checked:el.value]));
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
function inputMin(el){const min=Number(el.min);return Number.isFinite(min)?min:1;}
function inputMax(el){const max=Number(el.max);return el.max!==''&&Number.isFinite(max)?max:Infinity;} // max 속성이 없으면 Number('')=0이 되므로 따로 처리
function isCountField(el){return el.id==='ac'||el.id==='bc'||el.id==='cc'||el.id==='dc'||el.id==='dm';}
function sanitizeNumber(el){const decimal=el.step==='any';let value=(decimal?el.value:el.value.split('.')[0]).replace(decimal?/[^0-9.]/g:/\D/g,''); // 정수 칸: 붙여넣은 소수는 소수점 아래 버림
if(decimal){const parts=value.split('.');value=parts.shift()+(parts.length?'.'+parts.join(''):'');}if(el.value!==value)el.value=value;}
function enforceNumberMinimum(el){if(el.type!=='number'||el.value==='')return;const min=inputMin(el),n=Number(el.value);if(!Number.isFinite(n)||n<min)el.value=String(min);}
function enforceOddCount(el){
if(!isCountField(el)||el.value==='')return;
let n=Math.round(Number(el.value));
if(!Number.isFinite(n))return;
const min=inputMin(el),hi=inputMax(el);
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
const min=inputMin(el),hi=inputMax(el);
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
const n=Number(el.value),min=inputMin(el),hi=inputMax(el);
const dir=Number(btn.dataset.dir);
btn.disabled=dir>0?n>=hi:n<=min;
});
}
function slopeMode(){return $('slope-mode-offset').checked?'offset':'angle';}
/* 비율 모드: 1:N = 가로 1 : 높이 N → 수직에서 atan(1/N). 계산·작도는 경사각 모드와 동일 (중심선 기준) */
function slopeRatio(){if(!$('slope-mode-ratio').checked)return null;const el=document.querySelector('input[name="slope-ratio"]:checked');return el?Number(el.value):8;}
/* 수치 모드: 경사에 필요한 가로 폭이 d mm (높이 h 전체에서 가로 d 이동, 기준선 좌/우로 d/2씩) → tan(경사각)=d/h */
function slopeAngle(){const ratio=slopeRatio();if(ratio)return Math.atan(1/ratio)*180/Math.PI;if(slopeMode()==='angle')return val('angle');const d=val('offset'),h=val('thick');return Number.isFinite(d)&&Number.isFinite(h)&&h>0&&d>=0?Math.atan2(d,h)*180/Math.PI:NaN;}
/* 수치(mm) 모드에서 좌/우 주먹장이 경사지면, 입력 길이는 부재 위쪽 길이 → 경사 중심(기준선)은 수치/2만큼 안쪽 */
function effectiveEdge(e){return slopeMode()==='offset'&&checked('edge-slope')&&!edgeVertical&&e>0&&val('offset')>0?e+val('offset')/2:e;}
function syncAutoInputs(){const m=val('width'),e=effectiveEdge(val('edge-len')),ends=checked('edge-ends')&&e>0;
// 좌/우 주먹장 ON이면 중앙(m-2e)을 n-2로, OFF면 m을 n으로 균등 분할 (A/B 공통)
const auto=n=>ends?(n>2&&m>e*2?(m-e*2)/(n-2):NaN):m/n;
for(const [count,out] of [['ac','aw'],['bc','bt']]){if(!$(count)||!$(out))continue;const n=val(count);if(Number.isFinite(m)&&Number.isFinite(n)&&n>0){const v=auto(n);if(Number.isFinite(v))$(out).value=String(Number(v.toFixed(3)));}}}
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
setExpanded(!isMobile()&&container.dataset.start!=='collapsed'); // PC는 입력값을 펼친 채로 시작, 모바일은 접은 채로. data-start="collapsed"(원본 계산기, 입력값이 떠 있는 레이어)면 PC도 접은 채로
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
if([t,k,c,gs,gc].some(v=>!Number.isFinite(v))||!(t>0)||!(gs>0)||!(gc>0)||!Number.isInteger(k)||!Number.isInteger(c)||k<2||k%2||c<1||c%2===0)return {error:`${MODE_LABEL.D}형 주먹장 길이·개수(좌/우 짝수, 중앙 홀수)·간격을 확인해 주세요.`};
if(2*k+c!==n)return {error:`좌/우 ${k}×2 + 중앙 ${c} = ${2*k+c}개가 합계 ${n}개와 같아야 합니다.`};
const pieces=[];
for(let i=0;i<n;i++){
const kind=ends&&(i===0||i===n-1)?'edge':i%2===0?'keep':'cut';
const zone=i<k?'side':i>=n-k?'side':'center';
const between=kind==='cut'&&(i===k-1||i===n-k);
pieces.push({kind,between,w:kind==='edge'?edge:kind==='keep'?t:between?0:zone==='side'?gs:gc});
}
const fixed=pieces.reduce((a,p)=>a+p.w,0),G=(m-fixed)/2;
if(!(G>0))return {error:`좌/우·중앙 영역 폭의 합이 부재 ${WIDTH_WORD}보다 큽니다. 개수·간격·길이를 줄여 주세요.`};
pieces.forEach(p=>{if(p.between)p.w=G;});
// D형은 대각선 없이 가로 치수로만 표시
return {dSegments:pieces.map(({w,kind})=>({w,kind})),tooth:t,gap:G,total:m-2*edge,diagonalRequired:false};
}
/* D형 개수 연동 (항상 합계 = 좌/우×2 + 중앙, 좌/우 짝수 ≥2, 중앙 홀수 ≥1, 합계 상한 없음)
   합계 ±4 → 좌/우 ±2 · 좌/우 ±2 → 합계 ±4 · 중앙 ±2 → 합계 ±2 */
function balanceZones(changed){
let T=Math.round(val('dc')),S=Math.round(val('ds')),C=Math.round(val('dm'));
if(![T,S,C].every(Number.isFinite))return;
S=Math.max(2,S-S%2);C=Math.max(1,C%2?C:C-1);
if(changed==='total'){T=Math.max(5,T%2?T:T-1);S=Math.max(2,Math.floor((T-C)/4)*2);C=T-2*S;if(C<1){S=Math.max(2,Math.floor((T-1)/4)*2);C=T-2*S;}}
T=2*S+C;
$('dc').value=String(T);$('ds').value=String(S);$('dm').value=String(C);
}
function stepZones(key,dir){
let S=val('ds'),C=val('dm');
if(key==='total'||key==='side')S+=2*dir;else C+=2*dir;
if(S<2||C<1)return;
$('dc').value=String(2*S+C);$('ds').value=String(S);$('dm').value=String(C);previewDismissed=false;render();
}
function syncZoneSteppers(){const S=val('ds'),C=val('dm'),T=2*S+C;
document.querySelectorAll('[data-dstep]').forEach(btn=>{const up=Number(btn.dataset.dir)>0,key=btn.dataset.dstep;
btn.disabled=!up&&(key==='center'?C-2<1:S-2<2);});
const note=$('d-sum-note');if(note)note.textContent=`좌/우 ${S}개 × 2 + 중앙 ${C}개 = 합계 ${T}개 (숫 ${(T+1)/2} + 암 ${(T-1)/2})`;}
/* 수치(mm) 모드 정수 맞춤: 평평한 폭(구간 폭 − 기울어진 경계마다 수치/2)을 모두 정수로 내리고, 남는 mm는 가운데 구간 하나에 몰아줌
   → 부재 가로·좌/우 주먹장·수치가 정수면 치수 줄의 모든 점이 정수, 좌우 대칭 유지. 구간 수는 항상 홀수라 가운데 구간이 하나. 반환 = 가운데에 더한 mm */
function integerizeOffset(segments,ends){const d=val('offset');if(!(d>0))return null;
const slopeEnds=checked('edge-slope')&&!edgeVertical,geom={cumulative:{length:segments.length+1},ends},half=i=>borderDirection(geom,i,slopeEnds)!==0?d/2:0;
const flats=segments.map((sg,i)=>sg.w-half(i)-half(i+1)),fl=flats.map(f=>Math.floor(f+1e-9)),mid=Math.floor(segments.length/2);
const R=Math.round((flats.reduce((a,b)=>a+b,0)-fl.reduce((a,b)=>a+b,0))*1000)/1000;fl[mid]+=R;
segments.forEach((sg,i)=>{sg.w=fl[i]+half(i)+half(i+1);});return R;}
function compute(){
const m=val('width'),h=val('thick'),angle=slopeAngle(),n=val({A:'ac',B:'bc',C:'cc',D:'dc'}[mode]);
const endsSelected=endsSelectedFor(mode);
const edge=endsSelected?effectiveEdge(val('edge-len')):0;
// Every numeric field except angle must stay positive; unchecked optional edge fields are ignored.
const ends=endsSelected&&edge>0;
if(slopeMode()==='offset'&&Number.isFinite(angle)&&angle>=80)return {error:'기준선 좌/우 수치가 주먹장 높이에 비해 너무 큽니다 (경사 80° 미만).'};
if([m,h,angle,n,edge].some(v=>!Number.isFinite(v))||m<=0||h<=0||angle<0||angle>=80||!Number.isInteger(n)||n%2===0||n<3||edge<0||edge*2>=m)return {error:'부재 치수, 주먹장 개수(홀수) 및 좌/우 주먹장 길이를 확인해 주세요.'};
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
const t=val('ct'),cw=m-2*edge,keepCount=ends?(n-3)/2:(n+1)/2,cutCount=(n-1)/2;if(n<3||!(t>0)||keepCount*t>=cw)return {error:ends?`${MODE_LABEL.C}형은 주먹장 길이 × 남김 주먹장 수가 중앙 구간(부재 ${WIDTH_WORD} − 좌/우 주먹장)보다 작아야 합니다.`:`${MODE_LABEL.C}형은 주먹장 길이 × 남김 주먹장 수가 부재 ${WIDTH_WORD}보다 작아야 합니다.`};
const horizontalGap=(cw-keepCount*t)/cutCount;
// 주먹장·간격이 모두 정수면 가로만으로 표시 가능 → 대각선 불필요
if((keepCount===0||whole(t))&&whole(horizontalGap)){tooth=t;gap=horizontalGap;total=cw;diagonalRequired=false;}
else{
// 비율 주먹장 : 간격 = t : (cw − k·t)/c = t·c : (cw − k·t). 간격을 0.001로 반올림하면(예: 83.333) 서로소가 되어 대각선이 수십만 mm가 되므로, 0.001mm 단위 정수로 바꾼 뒤 정확한 분수로 줄임
const t1=Math.round(t*1000),cw1=Math.round(cw*1000),x=keepCount===0?0:t1*cutCount,y=cw1-keepCount*t1,d=gcd(x,y),u=x/d,v=y/d,base=keepCount*u+cutCount*v;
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
let adjust=0;
if(slopeMode()==='offset'){const R=integerizeOffset(segments,ends);if(R!==null){adjust=R;diagonalRequired=false;total=compareWidth;
// 대표 값: 가운데가 아닌 구간 기준 (A/B 균등 분할 · C 간격 · D 영역 사이 간격)
const mid=Math.floor(segments.length/2),pick=kind=>(segments.find((sg,i)=>i!==mid&&sg.kind===kind)||segments[mid]).w;
if(mode==='A'||mode==='B')step=(segments.find((sg,i)=>i!==mid&&sg.kind!=='edge')||segments[mid]).w;
else if(mode==='C')gap=pick('cut');
else gap=segments[val('ds')-1].w;}}
const cumulative=[0];segments.forEach(s=>cumulative.push(cumulative.at(-1)+s.w));
const marks=mode==='A'||mode==='B'?Array.from({length:diagonalCount+1},(_,i)=>i*step):ends?cumulative.slice(1,-1).map(v=>(v-edge)*total/(m-2*edge)):cumulative.map(v=>v*total/m);
return {centerDiag,m,h,angle,slopeMode:slopeMode(),ratio:slopeRatio(),offset:val('offset'),n,diagonalCount,ends,edge,step,total,tooth,gap,segments,cumulative,marks,diagonalRequired,adjust};
}
/* 경계 i의 기울기 방향 (-1/0/+1). 양끝 0, 좌/우 주먹장 경계는 경사 적용 여부에 따름 */
function borderDirection(r,i,slopeEnds){const last=r.cumulative.length-1;if(i<=0||i>=last)return 0;if(r.ends&&(i===1||i===last-1))return slopeEnds?(i===1?-1:1):0;return i%2===1?-1:1;}
/* 계산된 값: 좌측 기준 누적 치수를 주먹장(숫·좌/우 주먹장 구간) 하나씩 묶어 '왼쪽 경계 ~ 오른쪽 경계'로 표시.
   수치(mm) 모드면 기울어진 경계는 기준선 ± 수치 두 값. 두 값은 점으로 잇지 않고(소수점처럼 보임) 각각 작은 칸에 나란히 */
function cumulativeBlock(r){
const slopeEnds=checked('edge-slope')&&!edgeVertical,offset=r.slopeMode==='offset'&&r.offset>0?r.offset:0,last=r.cumulative.length-1;
const at=b=>{const x=r.cumulative[b];if(b===0||b===last)return fmt(x);return offset&&borderDirection(r,b,slopeEnds)!==0?`<span class="cum-pair"><span>${fmt(x-offset/2)}</span><span>${fmt(x+offset/2)}</span></span>`:fmt(x);};
const items=[];r.segments.forEach((sg,i)=>{if(sg.kind==='keep'||sg.kind==='edge')items.push(`<span class="cum-chip${sg.kind==='edge'?' edge':''}${offset?' pair':''}">${at(i)} ~ ${at(i+1)}</span>`);});
return `<div class="cumulative"><small>누적 치수 (좌측 기준, mm · 주먹장별 왼쪽 ~ 오른쪽)${offset?` · 경사 폭 ${fmt(offset)} (기준선 ± ${fmt(offset/2)}, 칸 두 개 = 경사 폭 양 끝)`:''}</small><div class="cum-chips">${items.join('')}</div></div>`;
}
function shape(tag,attrs={},parent=$('drawing'),label){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(label!==undefined){el.textContent=label;if(tag==='text'&&!/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(String(label)))el.classList.add('num');}parent.append(el);return el;}
/* 연한 나뭇결: 부재 길이 방향(vertical=true면 작도상 세로)으로 흐르는 물결선 path. 고정 시드라 다시 그려도 같은 무늬 */
function grainPath(x0,y0,w,h,vertical,gap){let seed=7919;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const len=vertical?h:w,across=vertical?w:h,steps=28;let d='';
for(let a=gap*0.4;a<across;a+=gap*(0.55+rnd()*0.9)){const amp=gap*(0.15+rnd()*0.45),wl=len/(0.7+rnd()*1.8),ph=rnd()*6.283,amp2=gap*rnd()*0.2,wl2=len/(3+rnd()*4);
for(let k=0;k<=steps;k++){const t=len*k/steps,o=a+amp*Math.sin(t/wl*6.283+ph)+amp2*Math.sin(t/wl2*6.283);const x=vertical?x0+o:x0+t,y=vertical?y0+t:y0+o;d+=(k?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);}}
return d;}
// 작도 미리보기 「3축」: 부재를 30° 등각(3축)으로 위에서 내려다본 모습. 평면도와 같은 경계(CAD와 같음)를 쓰고, 길이 입력과 관계없이 보기 좋은 길이로 그림
let previewView='plan';
function drawIso(r){
const svg=$('drawing');svg.replaceChildren();svg.setAttribute('stroke-width','0.7');
const m=r.m,h=r.h,t=cadThick(r),{B}=cadBorders(r),L=Math.max(h*2.5,m*0.5),C=Math.cos(Math.PI/6),S=0.5;
const raw=(x,y,z)=>[(x+z)*C,(x-z)*S-y];
// 바깥 윤곽(XZ): 0 = 마구리, h = 기준선. 제거 구간은 기준선까지 파임
// 연귀: 맨 왼쪽·맨 오른쪽 구간은 윗면(바깥면)이 마구리까지, 아랫면은 기준선에서 끝남 → 옆면에 45° 빗변
const nSeg=r.segments.length,isM=i=>cadMiter()&&(i===0||i===nSeg-1),kindOf=i=>isM(i)?'keep':r.segments[i].kind;
const ol=[[0,L],[0,h],[0,0]];r.segments.forEach((sg,i)=>{const a=B[i],b=B[i+1];if(kindOf(i)==='cut')ol.push([a.top,h],[b.top,h]);else ol.push([a.bottom,0],[b.bottom,0]);});ol.push([m,0],[m,h],[m,L]);
const outline=ol.filter((p,i)=>i===0||Math.hypot(p[0]-ol[i-1][0],p[1]-ol[i-1][1])>1e-6);
// 화면 맞춤: 부재 + 아래 치수 자리
const corners=[];for(const x of [0,m])for(const z of [0,L])for(const y of [0,t])corners.push(raw(x,y,z));
const minU=Math.min(...corners.map(q=>q[0])),maxU=Math.max(...corners.map(q=>q[0])),minV=Math.min(...corners.map(q=>q[1])),maxV=Math.max(...corners.map(q=>q[1]));
const padL=46,padR=40,top=34,k=Math.min((420-padL-padR)/(maxU-minU),250/(maxV-minV));
const ox=padL-minU*k,oy=top-minV*k;
const P=(x,y,z)=>{const q=raw(x,y,z);return [ox+q[0]*k,oy+q[1]*k];};
const pts=a=>a.map(([x,y,z])=>P(x,y,z).map(v=>v.toFixed(1)).join(',')).join(' ');
const defs=shape('defs'),pat=shape('pattern',{id:'joint-hatch',width:8,height:8,patternUnits:'userSpaceOnUse'},defs);
shape('rect',{width:8,height:8,fill:'#fee2e2'},pat);shape('path',{d:'M0 8 L8 0 M0 0 L8 8',stroke:'#dc2626','stroke-width':0.4},pat);
// 제거 자리(바닥에 빗금) — 파인 곳이 어디인지 보이게
if(showJoint)r.segments.forEach((sg,i)=>{if(kindOf(i)!=='cut')return;const a=B[i],b=B[i+1];shape('polygon',{points:pts([[a.bottom,0,0],[b.bottom,0,0],[b.top,0,h],[a.top,0,h]]),fill:'url(#joint-hatch)','fill-opacity':.7});});
// 보이는 옆면 (보는 방향 쪽 = +X · −Z), 먼 것부터
let area=0;outline.forEach((a,i)=>{const b=outline[(i+1)%outline.length];area+=a[0]*b[1]-b[0]*a[1];});const sgn=area>0?1:-1,faces=[];
outline.forEach((a,i)=>{const b=outline[(i+1)%outline.length],nx=(b[1]-a[1])*sgn,nz=-(b[0]-a[0])*sgn;if(nx-nz<=1e-9)return;
  // 이 면이 붙은 재료(면 안쪽)가 연귀 구간이면 아래 끝을 y = t·(1 − z/h) 로 (마구리에서 0, 기준선에서 전체 두께)
  const nl=Math.hypot(nx,nz)||1,sx=(a[0]+b[0])/2-nx/nl*0.01,sz=(a[1]+b[1])/2-nz/nl*0.01;
  let seg=0;for(let j=1;j<nSeg;j++){if(B[j].bottom+(B[j].top-B[j].bottom)*Math.min(Math.max(sz,0),h)/h<sx)seg=j;}
  const mi=sz<h&&isM(seg),lo=z=>mi?t*(1-Math.min(z,h)/h):0;
  const q=[[a[0],lo(a[1]),a[1]],[b[0],lo(b[1]),b[1]],[b[0],t,b[1]],[a[0],t,a[1]]];faces.push({d:q.reduce((s,p)=>s+p[0]+p[1]-p[2],0)/4,q,end:Math.abs(nz)>Math.abs(nx)});});
faces.sort((a,b)=>a.d-b.d).forEach(f=>shape('polygon',{points:pts(f.q),fill:f.end?'#f3c9a0':'#f7d9bb',stroke:'#ea580c','stroke-width':1,'stroke-linejoin':'round'}));
// 윗면 + 나뭇결(부재 길이 방향 = Z)
const topPts=pts(outline.map(([x,z])=>[x,t,z]));
shape('polygon',{points:topPts,fill:'#fdf1e6'});
{const gc=shape('clipPath',{id:'iso-top-clip'},defs);shape('polygon',{points:topPts},gc);const gap=m/26;let d='';
for(let gx=gap/2;gx<m;gx+=gap){for(let zz=0;zz<=L;zz+=L/24){const [u,v]=P(gx+gap*0.18*Math.sin(zz/(L/7)+gx),t,zz);d+=(zz===0?'M':'L')+u.toFixed(1)+' '+v.toFixed(1);}}
shape('path',{d,fill:'none',stroke:'#92400e','stroke-width':0.7,'stroke-opacity':.18,'clip-path':'url(#iso-top-clip)'});
// 좌/우 주먹장(초록) · 기준선(점선)
if(showJoint)r.segments.forEach((sg,i)=>{const mi=isM(i);if(!mi&&sg.kind!=='edge')return;const a=B[i],b=B[i+1];shape('polygon',{points:pts([[a.bottom,t,0],[b.bottom,t,0],[b.top,t,h],[a.top,t,h]]),fill:mi?'#0891b2':'#16a34a','fill-opacity':mi?.3:.4});});
const [b0x,b0y]=P(0,t,h),[b1x,b1y]=P(m,t,h);shape('line',{x1:b0x,y1:b0y,x2:b1x,y2:b1y,stroke:'#64748b','stroke-dasharray':'4 3','stroke-width':0.8,'clip-path':'url(#iso-top-clip)'});
const [lx,ly]=P(m,t,h);shape('text',{x:lx+8,y:ly+4,fill:'#64748b','font-size':10,'font-weight':700},svg,'기준선');}
shape('polygon',{points:topPts,fill:'none',stroke:'#ea580c','stroke-width':1.5,'stroke-linejoin':'round'});
// 글자: 가로 방향(X축)은 30° 기울여 씀. 치수 줄은 마구리에서 −Z(왼쪽 아래)로 px만큼 떨어뜨림
const off=(x,dist)=>{const [u,v]=P(x,0,0);return [u-dist*C,v+dist*S];};
const rotT=(x,y,str,o)=>shape('text',{x,y,fill:o.fill,'font-size':o.size,'font-weight':o.weight||600,'text-anchor':'middle',transform:`rotate(30 ${x.toFixed(1)} ${y.toFixed(1)})`},svg,str);
{const [u,v]=P(m*0.06,t,L*0.62);shape('text',{x:u,y:v,fill:'#ea580c','font-size':20,'font-weight':700,transform:`rotate(30 ${u.toFixed(1)} ${v.toFixed(1)})`},svg,roleName(r));
const [u2,v2]=P(m*0.06+70/(k*C),t,L*0.62);shape('text',{x:u2,y:v2,fill:'#ea580c','font-size':12,'font-weight':600,transform:`rotate(30 ${u2.toFixed(1)} ${v2.toFixed(1)})`},svg,`주먹장 개수 : ${r.n}개`);}
if((showDiagonal||showJoint)&&r.segments.length<=13){const [a0,a1]=[off(0,14),off(m,14)];shape('line',{x1:a0[0],y1:a0[1],x2:a1[0],y2:a1[1],stroke:'#94a3b8','stroke-width':0.8});
  r.cumulative.forEach(x=>{const p0=off(x,3),p1=off(x,17);shape('line',{x1:p0[0],y1:p0[1],x2:p1[0],y2:p1[1],stroke:'#cbd5e1','stroke-width':0.6});});
  r.segments.forEach((sg,i)=>{const a=r.cumulative[i],b=r.cumulative[i+1];if((b-a)*k*C<10)return;const [u,v]=off((a+b)/2,14);rotT(u+3,v-3,fmt(sg.w),{fill:sg.kind==='edge'?'#16a34a':'#2563eb',size:9.5});});}
{const d=36,[a0,a1]=[off(0,d),off(m,d)];shape('line',{x1:a0[0],y1:a0[1],x2:a1[0],y2:a1[1],stroke:'#ea580c'});
  for(const q of [a0,a1])shape('line',{x1:q[0]-3,y1:q[1]-5,x2:q[0]+3,y2:q[1]+5,stroke:'#ea580c','stroke-width':1.2});
  const [u,v]=off(m/2,d);rotT(u-7,v+12,`부재 ${WIDTH_WORD} ${fmt(m)}`,{fill:'#ea580c',size:12,weight:700});}
if(showHeight){const [u0,v0]=P(0,0,0),[,v1]=P(0,t,0),x=u0-12;shape('line',{x1:x,y1:v0,x2:x,y2:v1,stroke:'#ea580c'});for(const y of [v0,v1])shape('line',{x1:x-4,y1:y,x2:x+4,y2:y,stroke:'#ea580c'});shape('text',{x:x-5,y:(v0+v1)/2+4,fill:'#ea580c','font-size':12,'font-weight':700,'text-anchor':'end'},svg,fmt(t));}
const bb=svg.getBBox();svg.setAttribute('viewBox',`0 ${Math.floor(bb.y-14)} 420 ${Math.ceil(bb.height+28)}`); // 그린 것에 맞춰 위아래 여백만
}
// 숫장부 / 암장부 보기: 숫장부 = 양쪽 끝 구간이 남는 부재(3D 이름표와 같은 기준). 계산한 부재(주먹장을 깎는 쪽)가 숫이면 암장부는 짝 부재, 아니면 그 반대
let previewRole='male';
const mainIsMale=r=>r.segments[0]?.kind!=='cut'&&r.segments[r.segments.length-1]?.kind!=='cut';
const roleName=r=>(previewRole==='male')===mainIsMale(r)?(mainIsMale(r)?'숫장부':'암장부'):(mainIsMale(r)?'암장부':'숫장부');
const showMate=r=>(previewRole==='male')!==mainIsMale(r);
// 짝 부재 구간: 부재에서 깎는 자리(cut) = 짝 부재의 핀(남김), 부재가 남기는 자리 = 짝 부재에서 깎는 자리. 연귀 구간은 따로
function mateKinds(r){const n=r.segments.length;return r.segments.map((sg,i)=>cadMiter()&&(i===0||i===n-1)?'miter':sg.kind==='cut'?'keep':'cut');}
// 짝 부재 평면도: 바깥면에서 본 모습. 핀 경계는 곧은 선(바깥면 위치), 안쪽면 위치는 점선. 핀 길이 = 부재 두께
function drawMatePlan(r){
const svg=$('drawing');svg.replaceChildren();svg.setAttribute('stroke-width','0.7');
const X=39,W=340,H=Math.min(88,W*cadThick(r)/r.m),Y=24+170,top=24,{B}=cadBorders(r),mk=mateKinds(r),xp=v=>X+W*v/r.m;
svg.setAttribute('viewBox',`0 0 420 ${Y+H+70}`);
const defs=shape('defs'),pat=shape('pattern',{id:'joint-hatch',width:8,height:8,patternUnits:'userSpaceOnUse'},defs);
shape('rect',{width:8,height:8,fill:'#fee2e2'},pat);shape('path',{d:'M0 8 L8 0 M0 0 L8 8',stroke:'#dc2626','stroke-width':0.4},pat);
shape('rect',{x:X,y:top,width:W,height:Y+H-top,fill:'#fb923c','fill-opacity':.13});
{const gc=shape('clipPath',{id:'grain-clip'},defs);shape('rect',{x:X,y:top,width:W,height:Y+H-top},gc);
shape('path',{d:grainPath(X,top,W,Y+H-top,true,W/26),fill:'none',stroke:'#92400e','stroke-width':0.7,'stroke-opacity':.16,'clip-path':'url(#grain-clip)'});}
shape('text',{x:X+10,y:top+30,fill:'#ea580c','font-size':24,'font-weight':700},svg,roleName(r));
shape('text',{x:X+92,y:top+30,fill:'#ea580c','font-size':13,'font-weight':600},svg,`주먹장 개수 : ${r.n}개`);
// 구간 칠: 깎는 자리 빗금, 연귀 하늘색 (바깥면 경계 = bottom)
mk.forEach((k,i)=>{const a=xp(B[i].bottom),b=xp(B[i+1].bottom);if(k==='cut'&&showJoint)shape('rect',{x:a,y:Y,width:b-a,height:H,fill:'url(#joint-hatch)'});else if(k==='miter')shape('rect',{x:a,y:Y,width:b-a,height:H,fill:'#0891b2','fill-opacity':.3});});
// 안쪽면 경계(숨은 선) · 바깥면 경계(실선)
// 톱질 선은 깎는 자리(cut)에 닿은 경계만. 연귀와 핀 사이처럼 양쪽이 다 남는 경계는 점선(톱질 금지)
const sawn=j=>mk[j]==='cut'||mk[j+1]==='cut';
B.slice(1,-1).forEach((p,j)=>{if(Math.abs(p.top-p.bottom)>1e-6)shape('line',{x1:xp(p.top),y1:Y,x2:xp(p.top),y2:Y+H,stroke:'#9333ea','stroke-dasharray':'3 3','stroke-width':0.9});shape('line',{x1:xp(p.bottom),y1:Y,x2:xp(p.bottom),y2:Y+H,...(sawn(j)?{}:{'stroke-dasharray':'4 3'}),stroke:'#dc2626','stroke-width':1.3});});
// 기준선(깎는 자리 바닥) · 마구리(핀 끝)
mk.forEach((k,i)=>{const a=xp(B[i].bottom),b=xp(B[i+1].bottom);if(k==='cut')shape('line',{x1:a,y1:Y,x2:b,y2:Y,stroke:'#ea580c','stroke-width':1.5});else{shape('line',{x1:a,y1:Y,x2:b,y2:Y,stroke:'#ea580c','stroke-dasharray':'5 4'});shape('line',{x1:a,y1:Y+H,x2:b,y2:Y+H,stroke:'#ea580c','stroke-width':1.5});}});
shape('path',{d:`M${X} ${top} V${mk[0]==='cut'?Y:Y+H} M${X+W} ${top} V${mk[mk.length-1]==='cut'?Y:Y+H}`,fill:'none',stroke:'#ea580c','stroke-width':1.5});
if(showCenter)shape('text',{x:X+W+7,y:Y+4,fill:'#64748b','font-size':10,'font-weight':700},svg,'기준선');
if(r.segments.length<=13)mk.forEach((k,i)=>{const a=B[i].bottom,b=B[i+1].bottom;shape('text',{x:xp((a+b)/2),y:Y+H+14,fill:k==='keep'?'#2563eb':k==='miter'?'#0e7490':'#94a3b8','font-size':8.5,'font-weight':600,'text-anchor':'middle'},svg,fmt(Math.round((b-a)*100)/100));});
if(showHeight){shape('line',{x1:X-12,y1:Y,x2:X-12,y2:Y+H,stroke:'#ea580c'});shape('line',{x1:X-17,y1:Y,x2:X-7,y2:Y,stroke:'#ea580c'});shape('line',{x1:X-17,y1:Y+H,x2:X-7,y2:Y+H,stroke:'#ea580c'});shape('text',{x:X-17,y:Y+H/2+4,fill:'#ea580c','font-size':12,'font-weight':700,'text-anchor':'end'},svg,fmt(cadThick(r)));}
shape('line',{x1:X,y1:Y+H+20,x2:X+W,y2:Y+H+20,stroke:'#ea580c'});shape('line',{x1:X,y1:Y+H+15,x2:X,y2:Y+H+25,stroke:'#ea580c'});shape('line',{x1:X+W,y1:Y+H+15,x2:X+W,y2:Y+H+25,stroke:'#ea580c'});
shape('text',{x:210,y:Y+H+42,fill:'#ea580c','font-size':12,'font-weight':700,'text-anchor':'middle'},svg,`부재 ${WIDTH_WORD} ${fmt(r.m)}`);
shape('text',{x:X+W,y:Y+H+60,fill:'#64748b','font-size':9.5,'text-anchor':'end'},svg,'실선 = 바깥면 경계 · 보라 점선 = 안쪽면 경계');
}
// 짝 부재 3축: 뒤집어 눕힌 짝 부재(윗면 = 안쪽면, 아랫면 = 바깥면). 핀은 위가 넓고 아래가 좁은 사다리꼴 기둥, 길이 = 부재 두께. 연귀는 45° 쐐기로 뾰족한 모서리가 아래
function drawMateIso(r){
const svg=$('drawing');svg.replaceChildren();svg.setAttribute('stroke-width','0.7');
const m=r.m,T=r.h,PL=cadThick(r),{B}=cadBorders(r),mk=mateKinds(r),n=mk.length,L=Math.max(PL*3,m*0.5),C=Math.cos(Math.PI/6),S=0.5;
// 짝 부재는 뒤집어 놓음: 바깥면이 아래(y = 0), 안쪽면이 위(y = T) → 연귀의 뾰족한 모서리가 아래 앞쪽
const raw=(x,y,z)=>[(x+z)*C,(x-z)*S-y];
const cs=[];for(const x of [0,m])for(const z of [0,L])for(const y of [0,T])cs.push(raw(x,y,z));
const minU=Math.min(...cs.map(q=>q[0])),maxU=Math.max(...cs.map(q=>q[0])),minV=Math.min(...cs.map(q=>q[1])),maxV=Math.max(...cs.map(q=>q[1]));
const k=Math.min((420-86)/(maxU-minU),250/(maxV-minV)),ox=46-minU*k,oy=34-minV*k;
const P=(x,y,z)=>{const q=raw(x,y,z);return [ox+q[0]*k,oy+q[1]*k];};
const pts=a=>a.map(([x,y,z])=>P(x,y,z).map(v=>v.toFixed(1)).join(',')).join(' ');
// 경계 x: 두께 y(0 = 안쪽면, T = 바깥면)에서의 위치
const bx=(j,y)=>B[j].bottom+(B[j].top-B[j].bottom)*y/T; // y = 0 바깥면(아래), y = T 안쪽면(위)
const solids=[];
solids.push([[0,0,PL],[m,0,PL],[m,T,PL],[0,T,PL],[0,0,L],[m,0,L],[m,T,L],[0,T,L]].length&&{faces:(()=>{const v=(x,y,z)=>[x,y,z];return [[v(0,T,PL),v(m,T,PL),v(m,T,L),v(0,T,L)],[v(0,0,PL),v(m,0,PL),v(m,T,PL),v(0,T,PL)],[v(m,0,PL),v(m,0,L),v(m,T,L),v(m,T,PL)],[v(0,0,PL),v(0,T,PL),v(0,T,L),v(0,0,L)],[v(0,0,L),v(0,T,L),v(m,T,L),v(m,0,L)],[v(0,0,PL),v(0,0,L),v(m,0,L),v(m,0,PL)]];})(),top:[[0,T,PL],[m,T,PL],[m,T,L],[0,T,L]]});
mk.forEach((kd,i)=>{
  if(kd==='keep'){const a0=bx(i,0),a1=bx(i,T),b0=bx(i+1,0),b1=bx(i+1,T),f=(x,y,z)=>[x,y,z];
    const q0=[f(a0,0,0),f(b0,0,0),f(b1,T,0),f(a1,T,0)],q1=q0.map(p=>[p[0],p[1],PL]);
    solids.push({faces:[q0,q1,[q0[0],q0[1],q1[1],q1[0]],[q0[1],q0[2],q1[2],q1[1]],[q0[2],q0[3],q1[3],q1[2]],[q0[3],q0[0],q1[0],q1[3]]],top:[q0[3],q0[2],q1[2],q1[3]],seam:[q1[3],q1[2]]});}
  else if(kd==='miter'){const xa=i===0?()=>0:y=>bx(i,y),xb=i===n-1?()=>m:y=>bx(i+1,y);
    const A=[xa(0),0,0],Bq=[xb(0),0,0],Cq=[xa(0),0,PL],D=[xb(0),0,PL],E=[xa(T),T,PL],F=[xb(T),T,PL];
    solids.push({faces:[[A,Bq,D,Cq],[A,Bq,F,E],[A,Cq,E],[Bq,D,F],[Cq,D,F,E]],top:null,miter:true});}
});
// 빗금: 깎는 자리 바닥(안쪽면 높이 0)
const defs=shape('defs'),pat=shape('pattern',{id:'joint-hatch',width:8,height:8,patternUnits:'userSpaceOnUse'},defs);
shape('rect',{width:8,height:8,fill:'#fee2e2'},pat);shape('path',{d:'M0 8 L8 0 M0 0 L8 8',stroke:'#dc2626','stroke-width':0.4},pat);
if(showJoint)mk.forEach((kd,i)=>{if(kd!=='cut')return;shape('polygon',{points:pts([[bx(i,0),0,0],[bx(i+1,0),0,0],[bx(i+1,0),0,PL],[bx(i,0),0,PL]]),fill:'url(#joint-hatch)','fill-opacity':.7});});
// 그리기 순서: 덩어리(몸통 → 핀·연귀를 x 작은 것부터 = 먼 것부터)마다 보이는 옆면, 그다음 그 윗면.
// 면 하나하나를 한꺼번에 깊이로 정렬하면 넓은 몸통 앞면이 핀 옆면을 덮는 일이 생겨, 덩어리 단위로 그림 (보는 방향 (1,1,−1))
const gc=shape('clipPath',{id:'iso-top-clip'},defs);
const cen=sd=>{const all=sd.faces.flat();return [0,1,2].map(j=>all.reduce((s,p)=>s+p[j],0)/all.length);};
[solids[0],...solids.slice(1).sort((a,b)=>cen(a)[0]-cen(b)[0])].forEach(sd=>{const c=cen(sd),faces=[];
  sd.faces.forEach(f=>{const u=f[1].map((v,j)=>v-f[0][j]),w=f[2].map((v,j)=>v-f[0][j]);let nn=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    const fc=[0,1,2].map(j=>f.reduce((s,p)=>s+p[j],0)/f.length);if(nn[0]*(fc[0]-c[0])+nn[1]*(fc[1]-c[1])+nn[2]*(fc[2]-c[2])<0)nn=nn.map(v=>-v);
    if(nn[0]+nn[1]-nn[2]<=1e-9||Math.abs(nn[1])>Math.abs(nn[0])+Math.abs(nn[2])&&nn[1]>0)return; // 안 보이는 면 · 윗면(따로)
    faces.push({d:fc[0]+fc[1]-fc[2],f,end:Math.abs(nn[2])>Math.abs(nn[0]),slope:sd.miter&&nn[1]>1e-9});});
  faces.sort((a,b)=>a.d-b.d).forEach(o=>{shape('polygon',{points:pts(o.f),fill:o.end?'#f3c9a0':'#f7d9bb',stroke:'#ea580c','stroke-width':1,'stroke-linejoin':'round'});if(o.slope)shape('polygon',{points:pts(o.f),fill:'#0891b2','fill-opacity':.3});}); // 연귀 빗면 = 하늘색
  if(sd.top){const tp=pts(sd.top);shape('polygon',{points:tp},gc);shape('polygon',{points:tp,fill:'#fdf1e6',stroke:'#ea580c','stroke-width':1.3,'stroke-linejoin':'round'});}
  // 핀 윗면과 몸통 윗면은 한 덩어리 나무라 실제 모서리가 없음 → 이음선(기준선)은 점선
  if(sd.seam){const [p0,p1]=sd.seam.map(q=>P(...q));shape('line',{x1:p0[0],y1:p0[1],x2:p1[0],y2:p1[1],stroke:'#fdf1e6','stroke-width':2.6});shape('line',{x1:p0[0],y1:p0[1],x2:p1[0],y2:p1[1],stroke:'#ea580c','stroke-width':1,'stroke-dasharray':'4 3'});}
});
// 윗면(안쪽면) 나뭇결
{let d='';const gap=m/26;for(let gx=gap/2;gx<m;gx+=gap){for(let zz=0;zz<=L;zz+=L/24){const [u,v]=P(gx+gap*0.18*Math.sin(zz/(L/7)+gx),T,zz);d+=(zz===0?'M':'L')+u.toFixed(1)+' '+v.toFixed(1);}}
shape('path',{d,fill:'none',stroke:'#92400e','stroke-width':0.7,'stroke-opacity':.18,'clip-path':'url(#iso-top-clip)'});}
// 글자 · 치수
const off=(x,dist)=>{const [u,v]=P(x,0,0);return [u-dist*C,v+dist*S];}; // 치수는 핀 끝(앞쪽 아래 모서리 = 바깥면) 바깥으로
const rotT=(x,y,str,o)=>shape('text',{x,y,fill:o.fill,'font-size':o.size,'font-weight':o.weight||600,'text-anchor':'middle',transform:`rotate(30 ${x.toFixed(1)} ${y.toFixed(1)})`},svg,str);
{const [u,v]=P(m*0.06,T,L*0.62);shape('text',{x:u,y:v,fill:'#ea580c','font-size':20,'font-weight':700,transform:`rotate(30 ${u.toFixed(1)} ${v.toFixed(1)})`},svg,roleName(r));
const [u2,v2]=P(m*0.06+70/(k*C),T,L*0.62);shape('text',{x:u2,y:v2,fill:'#ea580c','font-size':12,'font-weight':600,transform:`rotate(30 ${u2.toFixed(1)} ${v2.toFixed(1)})`},svg,`주먹장 개수 : ${r.n}개`);}
if(n<=13){const [a0,a1]=[off(0,14),off(m,14)];shape('line',{x1:a0[0],y1:a0[1],x2:a1[0],y2:a1[1],stroke:'#94a3b8','stroke-width':0.8});
  B.forEach(b=>{const p0=off(b.bottom,3),p1=off(b.bottom,17);shape('line',{x1:p0[0],y1:p0[1],x2:p1[0],y2:p1[1],stroke:'#cbd5e1','stroke-width':0.6});});
  mk.forEach((kd,i)=>{const a=B[i].bottom,b=B[i+1].bottom;if((b-a)*k*C<10)return;const [u,v]=off((a+b)/2,14);rotT(u+3,v-3,fmt(Math.round((b-a)*100)/100),{fill:kd==='keep'?'#2563eb':kd==='miter'?'#0e7490':'#94a3b8',size:9.5});});}
{const d=36,[a0,a1]=[off(0,d),off(m,d)];shape('line',{x1:a0[0],y1:a0[1],x2:a1[0],y2:a1[1],stroke:'#ea580c'});for(const q of [a0,a1])shape('line',{x1:q[0]-3,y1:q[1]-5,x2:q[0]+3,y2:q[1]+5,stroke:'#ea580c','stroke-width':1.2});
  const [u,v]=off(m/2,d);rotT(u-7,v+12,`부재 ${WIDTH_WORD} ${fmt(m)}`,{fill:'#ea580c',size:12,weight:700});}
if(showHeight){const [u0,v0]=P(0,0,PL),[,v1]=P(0,T,PL),x=u0-12;shape('line',{x1:x,y1:v0,x2:x,y2:v1,stroke:'#ea580c'});for(const y of [v0,v1])shape('line',{x1:x-4,y1:y,x2:x+4,y2:y,stroke:'#ea580c'});shape('text',{x:x-5,y:(v0+v1)/2+4,fill:'#ea580c','font-size':12,'font-weight':700,'text-anchor':'end'},svg,fmt(T));}
const bb=svg.getBBox();svg.setAttribute('viewBox',`0 ${Math.floor(bb.y-14)} 420 ${Math.ceil(bb.height+28)}`);
}
function draw(r){if(showMate(r))return previewView==='iso'?drawMateIso(r):drawMatePlan(r);if(previewView==='iso')return drawIso(r);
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
// 연한 나뭇결 (작도상 세로 = 부재 길이 방향)
{const gc=shape('clipPath',{id:'grain-clip'},defs);shape('rect',{x:X,y:extensionTop,width:W,height:Y+H-extensionTop},gc);
shape('path',{d:grainPath(X,extensionTop,W,Y+H-extensionTop,true,W/26),fill:'none',stroke:'#92400e','stroke-width':0.7,'stroke-opacity':.16,'clip-path':'url(#grain-clip)'});}
shape('text',{x:X+10,y:extensionTop+30,fill:'#ea580c','font-size':24,'font-weight':700},svg,roleName(r));
shape('text',{x:X+92,y:extensionTop+30,fill:'#ea580c','font-size':13,'font-weight':600},svg,`주먹장 개수 : ${r.n}개`);
const fillGroup=shape('g',{'clip-path':'url(#joint-clip)'});
if(showJoint)r.segments.forEach((s,i)=>{if(s.kind!=='cut'&&s.kind!=='edge')return;const a=borders[i],b=borders[i+1];shape('polygon',{points:`${a.top},${Y} ${b.top},${Y} ${b.bottom},${Y+H} ${a.bottom},${Y+H}`,fill:s.kind==='edge'?'#16a34a':'url(#joint-hatch)','fill-opacity':s.kind==='edge'?.43:1},fillGroup);});
// 연귀: 양 끝 구간을 하늘색으로 덮고 「연귀」 (연귀 체크 = 작도 미리보기의 「연귀」 버튼)
if(cadMiter())[0,r.segments.length-1].forEach(i=>{const a=borders[i],b=borders[i+1];shape('polygon',{points:`${a.top},${Y} ${b.top},${Y} ${b.bottom},${Y+H} ${a.bottom},${Y+H}`,fill:'#0891b2','fill-opacity':.35},fillGroup);const cx=(a.top+b.top+a.bottom+b.bottom)/4;if(Math.abs(b.bottom-a.bottom)>=14)shape('text',{x:cx,y:Y+H/2+3,fill:'#0e7490','font-size':8,'font-weight':700,'text-anchor':'middle'},svg,'연귀');});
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
shape('text',{x:210,y:Y+H+(r.centerDiag?54:42),fill:'#ea580c','font-size':12,'font-weight':700,'text-anchor':'middle'},svg,`부재 ${WIDTH_WORD} ${fmt(r.m)}`);
}
function detail(label,value,color){return `<div class="detail"><span>${label}</span><strong style="color:${color}">${fmt(value)} mm</strong></div>`;}
function render(){
syncAutoInputs();
const endsSelected=endsSelectedFor(mode);
const edge=endsSelected?val('edge-len'):0;
const ends=endsSelected&&Number.isFinite(edge)&&edge>0;
for(const t of ['A','B','C','D']){document.querySelector(`[data-mode="${t}"]`)?.setAttribute('aria-selected',String(mode===t));$(t.toLowerCase()+'-panel')?.classList.toggle('hidden',mode!==t);}
$('type-title').textContent=`${MODE_LABEL[mode]}형 · `+(mode==='D'?'3영역 몰아넣기 (좌/우 대칭)':mode==='A'?'균등 분할':mode==='B'?'좌/우 주먹장 구분':'주먹장 고정 / 간격 자동');
$('edge-wrap').classList.toggle('hidden',!endsSelected);
const ratioNow=slopeRatio();$('angle-wrap').classList.toggle('hidden',slopeMode()!=='angle'||!!ratioNow);$('ratio-wrap').classList.toggle('hidden',!ratioNow);$('offset-wrap').classList.toggle('hidden',slopeMode()!=='offset');$('slope-hint').textContent=ratioNow?`가로 1 : 높이 ${ratioNow} · 경사각 약 ${fmt(Math.round(Math.atan(1/ratioNow)*1800/Math.PI)/10)}°`:slopeMode()==='angle'?'경사선이 수직에서 기울어진 각도':'경사에 필요한 가로 폭 (부재 상단선 기준)';
$('edge-slope').disabled=!ends;
$('edge-slope-wrap').classList.toggle('unavailable',!ends);
$('edge-slope-wrap').title=ends?'':'좌/우 주먹장 길이를 0보다 크게 입력해 주세요.';
$('drawing-status').textContent=`${MODE_LABEL[mode]}형`;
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
const r=compute();if(r.error){$('result').innerHTML=`<div class="error">${r.error}</div>`;$('drawing').replaceChildren();lastResult=null;if(cad.open)closeCad();window.Dovetail3D?.close();return;}
diagonalToggle.disabled=!r.diagonalRequired;diagonalToggle.setAttribute('aria-pressed',String(!!(showDiagonal&&r.diagonalRequired)));diagonalToggle.textContent=r.diagonalRequired?(showDiagonal?'대각선 보임':'대각선 숨김'):'대각선 불필요';
let html=r.diagonalRequired?`<div class="metrics"><div class="metric"><small>대각선 총길이</small><strong>${fmt(r.total)} mm</strong></div><div class="metric"><small>${mode==='C'||mode==='D'?'대각선 주먹장 길이':'대각선 균등 분할'}</small><strong>${fmt(mode==='C'||mode==='D'?r.tooth:r.step)} mm</strong></div></div>`:mode==='C'||mode==='D'?`<div class="metrics"><div class="metric"><small>${WIDTH_WORD==='길이'?'':'가로 '}주먹장 길이</small><strong>${fmt(r.tooth)} mm</strong></div><div class="metric"><small>${mode==='D'?'영역 사이 간격':(WIDTH_WORD==='길이'?'간격':'가로 간격')}</small><strong>${fmt(r.gap)} mm</strong></div></div>`:`<div class="metrics"><div class="metric"><small>${WIDTH_WORD==='길이'?'':'가로 '}균등 분할</small><strong>${fmt(r.step)} mm</strong></div></div>`;
// 수치(mm) 모드: 수치·높이로 정해지는 경사각을 계산된 값 칸에 함께 표시 (atan(수치 ÷ 높이))
if(r.slopeMode==='offset'&&r.offset>0)html=html.replace('</div></div>',`</div><div class="metric"><small>경사각 (수치 ${fmt(r.offset)} ÷ 높이 ${fmt(r.h)})</small><strong>${fmt(Math.round(r.angle*100)/100)}°</strong></div></div>`);
// 경사각 모드: 반대로 경사각·높이로 정해지는 수치(경사 가로 폭 전체 = 높이 × tan(경사각))와, 중심선 기준이므로 좌/우 각각(= 절반)도 표시
// 비율 모드: 비율과 환산 각도 표시
else if(r.ratio)html=html.replace('</div></div>',`</div><div class="metric"><small>비율 (가로 1 : 높이 ${r.ratio})</small><strong>1:${r.ratio}</strong><span class="metric-sub">환산 각도 약 ${fmt(Math.round(r.angle*10)/10)}°</span></div></div>`);
else if(r.slopeMode!=='offset'&&r.angle>0)html=html.replace('</div></div>',`</div><div class="metric"><small>수치 (높이 ${fmt(r.h)} × tan ${fmt(r.angle)}°)</small><strong>${fmt(Math.round(r.h*Math.tan(r.angle*Math.PI/180)*100)/100)} mm</strong><span class="metric-sub">중심선에서 좌/우 각 ${fmt(Math.round(r.h/2*Math.tan(r.angle*Math.PI/180)*100)/100)} mm</span></div></div>`);
if(r.adjust>0)html+=`<p class="note">정수 맞춤: 가운데 구간 +${fmt(r.adjust)} mm</p>`;
if(!r.diagonalRequired)html+=cumulativeBlock(r);
$('result').innerHTML=html;draw(r);lastResult=r;window.__jointSloped=r.angle>0;jointWord?.set(r.angle>0);if(cad.open)cadRedraw();window.Dovetail3D?.update();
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
document.querySelectorAll('.app input').forEach(el=>{
if(el.id==='edu-mode'||el.closest('[data-no-state]'))return; // 저장 · 공유 칸은 계산과 무관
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
// 「연귀」 버튼 = 입력값의 연귀 체크와 한 몸: 누르면 체크를 바꾸고 다시 그림(미리보기 · CAD · 3D 모두), 체크가 바뀌면 버튼 표시도 따라감
{const mb=$('miter-toggle'),mc=$('miter');if(mb&&mc){const sync=()=>mb.setAttribute('aria-pressed',String(mc.checked));
mb.addEventListener('click',()=>{mc.checked=!mc.checked;mc.dispatchEvent(new Event('change',{bubbles:true}));mc.dispatchEvent(new Event('input',{bubbles:true}));sync();});
mc.addEventListener('change',sync);$('reset')?.addEventListener('click',()=>setTimeout(sync));sync();}}
$('figure-fullscreen-toggle').addEventListener('click',openCad);
// 3D 보기: CAD 평면도와 같은 경계(cadBorders)로 부재를 입체로 (calc/js/dovetail-3d.js)
const geom3d=()=>{const r=lastResult;if(!r)return null;return {m:r.m,h:r.h,t:cadThick(r),len:boardLen(),miter:!!$('miter')?.checked,focus:showMate(r)?'mate':'main',B:cadBorders(r).B,kinds:r.segments.map(sg=>sg.kind)};};
$('figure-3d-toggle')?.addEventListener('click',()=>window.Dovetail3D?.open(geom3d));
// 작도 미리보기 숫장부 ↔ 암장부
// 작도 미리보기 · CAD · 3D 화면의 숫장부/암장부 버튼은 한 상태를 같이 씀 → 바꾸면 세 화면 모두 그 장부로
document.querySelectorAll('[data-previewrole]').forEach(b=>b.addEventListener('click',()=>{previewRole=b.dataset.previewrole;document.querySelectorAll('[data-previewrole]').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.previewrole===previewRole)));if(lastResult){draw(lastResult);if(cad.open)cadRedraw();window.Dovetail3D?.update();}}));
// 작도 미리보기 평면도 ↔ 3축 전환
document.querySelectorAll('[data-previewview]').forEach(b=>b.addEventListener('click',()=>{previewView=b.dataset.previewview;document.querySelectorAll('[data-previewview]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));if(lastResult)draw(lastResult);})); // 작업대 사본(workbench/calc-dovetail.html)에는 버튼이 없음
$('reset').addEventListener('click',()=>{for(const [id,v] of Object.entries(defaults)){const el=$(id);if(el.id==='edu-mode')continue;if(el.type==='checkbox'||el.type==='radio')el.checked=v;else el.value=v;}mode='A';view='each';edgeVertical=false;applyEduMode(false);previewDismissed=true;render();document.querySelector('.show-preview')?.removeAttribute('hidden');openInputMenu();});
/* ===== 작도 상세 보기 (CAD): 실제 mm 좌표로 그리고 휠·드래그·핀치로 확대/이동, 확대할수록 세부 치수 표시 =====
   미리보기 표시 토글(주먹장·높이·경사각·중심선)과 관계없이 항상 전부 그림. 기하(부재·주먹장)는 mm 단위 그대로, 선 굵기·글자·치수선 간격은 화면 px 고정 (k = mm/px 로 매 프레임 다시 그림) */
const REAL_PX_PER_MM=96/25.4;
// vis: 보이는 도면 (기본 평면도만). 정면도·측면도는 버튼으로 보기/숨기기, 하나 이상은 항상 보임
const cad={open:false,s:1,fitS:1,x0:0,y0:0,pointers:new Map(),raf:0,vis:{top:true,front:false,side:false}};
// 대각선 작도(미리보기와 같은 조건): 마구리 왼쪽(좌/우 주먹장이 있으면 그 안쪽)에서 대각선 총길이만큼 비스듬히 올라감. rise = 실제 높이(mm)
const cadDiag=r=>{if(!(showDiagonal&&r.diagonalRequired))return null;const x0=r.centerDiag?r.edge:0,cw=r.centerDiag?r.m-2*r.edge:r.m;return {x0,cw,rise:Math.sqrt(Math.max(0,r.total*r.total-cw*cw))};};
// 주먹장 윗선 위로 그리는 부재 높이: 대각선이 있으면 대각선 끝까지 들어가게 늘림
// 부재 길이(마구리 ~ 부재 끝, 「부재의 폭」 칸): CAD · 3D에만 씀. 작도 미리보기는 쓰지 않음(길면 미리보기가 너무 커짐). 칸이 없는 사본(작업대)은 null
const boardLen=()=>{const el=$('board-len');if(!el)return null;const v=Number(el.value);return Number.isFinite(v)&&v>0?v:null;};
const cadExt=r=>{const L=boardLen();if(L!==null)return Math.max(0,L-r.h);const base=Math.max(r.h*1.5,Math.min(r.m*0.12,r.h*4)),d=cadDiag(r);return d?Math.max(base,d.rise-r.h+Math.max(r.h*0.5,d.rise*0.1)):base;};
const cadFmt=v=>fmt(Math.round(v*100)/100);
/* 3면도 (3각법 배치, 한 화면). 부재를 눕혀 마구리가 몸쪽을 향하게 놓은 작업 자세 기준
   평면도(위) = 위에서 내려다본 면: 주먹장 사다리꼴(가로 × 길이), 마구리가 아래(몸쪽)
   정면도(평면도 아래) = 몸쪽에서 본 마구리면(가로 × 두께)
   측면도(정면도 오른쪽) = 오른쪽에서 본 옆면(길이 × 두께), 마구리가 왼쪽(정면도 쪽)
   평면도·정면도는 가로 위치(X)가, 정면도·측면도는 두께 위치(Y)가 맞음. 도면 사이 간격·치수 줄 간격은 화면 px 고정 */
// 부재 두께 = 주먹장 높이 (두 부재 두께가 같은 통주먹장 기준)
const cadThick=r=>r.h;
const CAD_PAD={l:90,r:60,t:30,gapSide:100,gapFront:200};
// 정면도 아래 치수 줄(px, 정면도 아랫선 기준 아래로): 마구리 각 구간 · 기준선 각 구간(경사 있을 때) · 누적 · 제목
function cadFrontRows(r){const slope=r.angle>0,cum=slope?74:48;return {end:22,base:48,cum,title:cum+70};}
// 축척 s(px/mm)에서의 배치(mm, 화면 좌표: y 아래 +). 평면도 원점 = 부재 왼쪽 · 주먹장 윗선(기준선), 마구리 = y h
// 숨긴 도면은 자리를 차지하지 않음: 평면도가 없으면 정면도 줄이 맨 위, 정면도·평면도가 없으면 측면도가 왼쪽 끝
// (측면도만 켜고 정면도를 숨겨도 측면도는 정면도 줄 높이에 그대로 둠 → 평면도·측면도 위치 관계 유지)
function cadLayout(r,s){const k=1/s,m=r.m,h=r.h,t=cadThick(r),ext=cadExt(r),rows=cadFrontRows(r),v=cad.vis,row2=v.front||v.side;
const frontY=v.top?h+CAD_PAD.gapFront*k:0,sideX=(v.top||v.front)?m+CAD_PAD.gapSide*k:0;
// 암장부 평면도는 바깥면 · 안쪽면 두 장을 나란히: 두 번째는 planDX 만큼 오른쪽
const planDX=showMate(r)&&v.top?m+CAD_PAD.gapSide*1.2*k:0;
return {frontY,sideX,planDX,x0:-CAD_PAD.l*k,x1:Math.max(v.side?sideX+h+ext+CAD_PAD.r*k:m+CAD_PAD.r*k,planDX?planDX+m+CAD_PAD.r*k:0),
y0:v.top?-ext-CAD_PAD.t*k:-(CAD_PAD.t+20)*k,y1:row2?frontY+t+((v.front?rows.title:84)+22)*k:h+170*k};}
// 주먹장 경계 (실제 경사: 위/아래 끝점이 기준선 ± h/2·tan(각)). top = 기준선(주먹장 윗선), bottom = 마구리(부재 끝)
function cadBorders(r){const tilt=r.angle>0?r.h/2*Math.tan(r.angle*Math.PI/180):0,slopeEnds=checked('edge-slope')&&!edgeVertical;
return {tilt,B:r.cumulative.map((v,i)=>{const d=borderDirection(r,i,slopeEnds);return {x:v,top:v+tilt*d,bottom:v-tilt*d,sloped:tilt>0&&d!==0};})};}
function cadSize(){const svg=$('cad-svg');return {w:Math.max(1,svg.clientWidth),h:Math.max(1,svg.clientHeight)};}
// 맞춤: 전체 폭/높이 = mm × s + 고정 px 이므로 s를 바로 풀 수 있음
// 맞춤: 배치 폭/높이 = mm + px/s 꼴이므로 s=1, s=2 두 번 재서 mm·px 부분을 나눈 뒤 s를 바로 풂
function cadFit(){const r=lastResult;if(!r)return;const {w,h}=cadSize(),a=cadLayout(r,1),b=cadLayout(r,2);
const lin=(e1,e2)=>{const p=2*(e1-e2);return {mm:e1-p,px:p};},X=lin(a.x1-a.x0,b.x1-b.x0),Y=lin(a.y1-a.y0,b.y1-b.y0);
cad.s=Math.max(1e-4,Math.min((w-X.px)/X.mm,(h-Y.px)/Y.mm));cad.fitS=cad.s;
const lay=cadLayout(r,cad.s),bw=(lay.x1-lay.x0)*cad.s,bh=(lay.y1-lay.y0)*cad.s;
cad.x0=lay.x0-Math.max(0,w-bw)/2/cad.s;cad.y0=lay.y0-Math.max(0,h-bh)/2/cad.s;}
function toggleCadView(v){const next={...cad.vis,[v]:!cad.vis[v]};if(!next.top&&!next.front&&!next.side)return;cad.vis=next;
document.querySelectorAll('[data-cadview]').forEach(b=>b.setAttribute('aria-pressed',String(!!cad.vis[b.dataset.cadview])));if(cad.open){cadFit();cadRedraw();}}
function zoomAt(px,py,f){const s2=Math.min(400,Math.max(cad.fitS*0.25,cad.s*f)),mx=cad.x0+px/cad.s,my=cad.y0+py/cad.s;cad.s=s2;cad.x0=mx-px/s2;cad.y0=my-py/s2;cadRedraw();}
function cadRedraw(){if(!cad.raf)cad.raf=requestAnimationFrame(()=>drawCad());}
// exp: 파일 저장용 (exp.svg에 실척 1:1, 모눈 없이 전체 범위를 그림)
function cadMiter(){return !!$('miter')?.checked;} // 연귀 체크
function drawCad(exp){
if(!exp)cad.raf=0;const r=lastResult;if(!r||(!exp&&!cad.open))return;const svg=exp?exp.svg:$('cad-svg');
const s=exp?REAL_PX_PER_MM:cad.s,k=1/s,m=r.m,h=r.h,t=cadThick(r),ext=cadExt(r),lay=cadLayout(r,s),rows=cadFrontRows(r);
const view=exp?{x0:lay.x0,y0:lay.y0,w:(lay.x1-lay.x0)*s,h:(lay.y1-lay.y0)*s}:{x0:cad.x0,y0:cad.y0,...cadSize()};
const W=view.w,HS=view.h;
svg.setAttribute('viewBox',`${view.x0} ${view.y0} ${W*k} ${HS*k}`);svg.replaceChildren();
// cur = 지금 그리는 도면 그룹, (gx, gy) = 그 그룹의 원점 (화면 밖 판정·글자 당김에 씀)
let cur=svg,gx=0,gy=0,base=h;
const px=v=>v*k,S=(tag,a,label)=>shape(tag,a,cur,label);
const group=(x,y)=>{cur=shape('g',{transform:`translate(${x} ${y})`},svg);gx=x;gy=y;};
const L=(x1,y1,x2,y2,stroke,wPx=1,dash)=>{const a={x1,y1,x2,y2,stroke,'stroke-width':px(wPx)};if(dash)a['stroke-dasharray']=dash.map(px).join(' ');return S('line',a);};
const T=(x,y,str,o={})=>S('text',{x,y,fill:o.fill||'#334155','font-size':px(o.size||10.5),'font-weight':o.weight||600,'text-anchor':o.anchor||'middle',...(o.rotate?{transform:`rotate(${o.rotate} ${x} ${y})`}:{})},str);
const textW=(str,size=10.5)=>String(str).length*size*0.6;
let hidden=0;
// 모눈: 화면에서 9px 이상 되는 가장 작은 간격 + 그 10배(2계열은 5배) 굵은 모눈. 원점 = 평면도 부재 왼쪽 · 마구리
const vx0=view.x0,vy0=view.y0,vx1=vx0+W*k,vy1=vy0+HS*k;
const steps=[0.1,0.2,0.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000];
const minor=steps.find(st=>st*s>=9)||20000,major=minor*(String(minor)[0]==='2'?5:10);
const grid=st=>{let d='';for(let i=Math.ceil(vx0/st);i*st<=vx1;i++)d+=`M${i*st} ${vy0}V${vy1}`;for(let i=Math.ceil((vy0-h)/st);h+i*st<=vy1;i++)d+=`M${vx0} ${h+i*st}H${vx1}`;return d;};
if(exp){S('rect',{x:vx0,y:vy0,width:W*k,height:HS*k,fill:'#fff'});exp.size={w:W*k,h:HS*k};}
else{S('path',{d:grid(minor),stroke:'#eef1f5','stroke-width':px(1),fill:'none'});
S('path',{d:grid(major),stroke:'#dde3ea','stroke-width':px(1),fill:'none'});}
const {tilt,B}=cadBorders(r),slopeActive=tilt>0,offsetMode=r.slopeMode==='offset';
// 연귀: 맨 왼쪽·맨 오른쪽 구간을 45° 연귀로 맞댐. 평면도에서 보이는 면 = 바깥면(마구리까지 이어짐), 안쪽면은 기준선에서 끝남
const miter=cadMiter(),isM=i=>miter&&(i===0||i===r.segments.length-1);
const defs=S('defs',{}),pat=shape('pattern',{id:'cad-hatch',width:px(8),height:px(8),patternUnits:'userSpaceOnUse'},defs);
shape('rect',{width:px(8),height:px(8),fill:'#fee2e2'},pat);shape('path',{d:`M0 ${px(8)}L${px(8)} 0M0 0L${px(8)} ${px(8)}`,stroke:'#dc2626','stroke-width':px(0.5)},pat);
// 치수 체인: 글자가 구간 안에 들어가지 않으면 숨기고 개수를 셈 (확대하면 나타남)
// 구간이 화면에 일부만 보이면 글자를 보이는 부분 안으로 당김 (보이는 부분이 좁으면 생략)
const fitLabel=(a,b,twPx)=>{const lo=Math.max(a,vx0-gx+px(4)),hi=Math.min(b,vx1-gx-px(4)),half=px(twPx/2+2);if(hi-lo<half*2)return null;return Math.min(hi-half,Math.max(lo+half,(a+b)/2));};
const segAt=mm=>{for(let i=0;i<r.segments.length;i++)if(mm<=r.cumulative[i+1]+1e-9)return r.segments[i];return r.segments[r.segments.length-1];};
const colorOf=(a,b,band)=>band?'#9333ea':segAt((a+b)/2).kind==='edge'?'#16a34a':'#2563eb';
// yPx < 0 이면 from 선 위쪽에 그림 (기본 from = 도면 바닥선)
const chain=(pts,yPx,name,from=base)=>{const e=yPx<0?-1:1,y=from+px(yPx);L(pts[0].x,y,pts[pts.length-1].x,y,'#94a3b8',0.8);
pts.forEach(p=>{L(p.x,from+px(4*e),p.x,y+px(3*e),'#d5dbe3',0.6);L(p.x-px(3),y+px(3),p.x+px(3),y-px(3),'#64748b',1);});
for(let i=1;i<pts.length;i++){const a=pts[i-1].x,b=pts[i].x,str=cadFmt(b-a);if(pts[i].band&&(b-a)*s<textW(str)+4){const mid=(a+b)/2;if(mid>=vx0-gx&&mid<=vx1-gx)T(mid,y-px(3.5),str,{fill:'#9333ea',size:9.5});continue;} // 수치(경사 폭)는 좁아도 항상 표시
if((b-a)*s<textW(str)+4){hidden++;continue;}const at=fitLabel(a,b,textW(str));if(at!==null)T(at,y-px(3.5),str,{fill:colorOf(a,b,pts[i].band)});}
T(-px(10),y+px(3.5),name,{fill:'#94a3b8',size:9.5,anchor:'end'});};
// 세로 치수 (x 위치에 y0~y1, 글자는 왼쪽)
const vdim=(x,y0,y1,str,color='#ea580c')=>{L(x,y0,x,y1,color,1);L(x-px(4),y0,x+px(4),y0,color,1);L(x-px(4),y1,x+px(4),y1,color,1);T(x-px(5),(y0+y1)/2+px(4),str,{fill:color,size:11,weight:700,anchor:'end'});};
// 전체 치수 (도면 바닥에서 row px 아래)
const totalDim=(x0,x1,row,str)=>{const y=base+px(row);L(x0,y,x1,y,'#ea580c',1);for(const x of [x0,x1]){L(x,base+px(4),x,y+px(4),'#fdba74',0.6);L(x-px(4),y+px(4),x+px(4),y-px(4),'#ea580c',1.2);}
const at=fitLabel(x0,x1,textW(str,12)+8);if(at!==null)T(at,y-px(5),str,{fill:'#ea580c',size:12,weight:700});else T((x0+x1)/2,y+px(16),str,{fill:'#ea580c',size:12,weight:700});}; // 좁으면 치수선 아래에
// 도면 이름 (가운데 아래 밑줄)
const title=(x,y,str)=>{T(x,y,str,{fill:'#0f172a',size:13,weight:800});L(x-px(textW(str,13)/2+6),y+px(5),x+px(textW(str,13)/2+6),y+px(5),'#0f172a',1);};
// 이음 투영선 (도면 사이 정렬 표시, 연한 점선)
const proj=(x1,y1,x2,y2)=>L(x1,y1,x2,y2,'#cbd5e1',0.6,[2,4]);

/* ── 암장부(짝 부재) 보기: 평면도 = 바깥면(핀은 곧은 선, 안쪽면 경계는 보라 점선), 정면도 = 마구리면(핀이 사다리꼴), 측면도는 아래 공통 ── */
const mateView=showMate(r),mk=mateView?mateKinds(r):null;
// 바깥면(왼쪽)과 안쪽면(오른쪽, 같은 방향으로 본 모습). 바깥면 = 핀 경계 B.bottom, 안쪽면 = B.top. 다른 면의 경계는 보라 점선
if(mateView&&cad.vis.top)[['outer',0],['inner',lay.planDX]].forEach(([face,dx])=>{const outer=face==='outer',fb=p=>outer?p.bottom:p.top,ob=p=>outer?p.top:p.bottom;group(dx,0);base=h;
S('rect',{x:0,y:-ext,width:m,height:ext+h,fill:'#fb923c','fill-opacity':.1});
if(!exp){const gc=shape('clipPath',{id:'cad-grain-top-'+face},defs);shape('rect',{x:0,y:-ext,width:m,height:ext+h},gc);S('path',{d:grainPath(0,-ext,m,ext+h,true,m/26),fill:'none',stroke:'#92400e','stroke-width':px(0.8),'stroke-opacity':.16,'clip-path':`url(#cad-grain-top-${face})`});}
mk.forEach((k,i)=>{const a=fb(B[i]),b=fb(B[i+1]);if(k==='cut')S('rect',{x:a,y:0,width:b-a,height:h,fill:'url(#cad-hatch)'});else if(k==='miter'){S('rect',{x:a,y:0,width:b-a,height:h,fill:'#0891b2','fill-opacity':.3});if((b-a)*s>=textW('연귀',10)+4)T((a+b)/2,h*0.5+px(3.5),'연귀',{fill:'#0e7490',size:10,weight:700});}});
B.slice(1,-1).forEach((p,j)=>{if(p.sloped)L(ob(p),0,ob(p),h,'#9333ea',0.8,[4,3]);const cutHere=mk[j]==='cut'||mk[j+1]==='cut'||!outer&&(mk[j]==='miter'||mk[j+1]==='miter');L(fb(p),0,fb(p),h,'#dc2626',cutHere?1.4:1,cutHere?undefined:[5,4]);}); // 톱질 안 하는 경계는 점선. 연귀 옆 경계는 바깥면에선 점선, 안쪽면에선 45° 톱질 선이라 실선
mk.forEach((k,i)=>{const a=fb(B[i]),b=fb(B[i+1]);if(k==='cut'||k==='miter'&&!outer)L(a,0,b,0,'#ea580c',1.5);if(k==='miter'&&!outer){L(a,h,b,h,'#ea580c',1.5);return;}if(k==='cut');else{L(a,0,b,0,'#ea580c',0.8,[5,4]);L(a,h,b,h,'#ea580c',1.5);}});
S('path',{d:`M0 ${mk[0]==='cut'?0:h}V${-ext}M${m} ${mk[mk.length-1]==='cut'?0:h}V${-ext}`,fill:'none',stroke:'#ea580c','stroke-width':px(1.5)});
if(boardLen()!==null)L(0,-ext,m,-ext,'#ea580c',1.5);else L(0,-ext,m,-ext,'#ea580c',0.8,[6,4]);
T(px(8),-ext+px(20),roleName(r),{fill:'#ea580c',size:14,weight:700,anchor:'start'});T(px(62),-ext+px(20),`주먹장 개수 : ${r.n}개`,{fill:'#ea580c',size:11,weight:600,anchor:'start'});
if(!outer||!lay.planDX)T(m+px(14),px(3.5),'기준선',{fill:'#64748b',size:9.5,anchor:'start'});
if(outer)vdim(-px(20),0,h,cadFmt(h));
if(outer&&boardLen()!==null){const x=-px(58),c='#ea580c';L(x,-ext,x,h,c,1);L(x-px(4),-ext,x+px(4),-ext,c,1);L(x-px(4),h,x+px(4),h,c,1);L(-px(4),-ext,x-px(4),-ext,'#fdba74',0.6);T(x-px(6),(h-ext)/2,`폭 ${cadFmt(h+ext)}`,{fill:c,size:11,weight:700,rotate:-90});}
chain([{x:0},...B.slice(1,-1).map(p=>({x:fb(p)})),{x:m}],22,outer?'바깥면':'안쪽면');
if(slopeActive)chain([{x:0},...B.slice(1,-1).map(p=>({x:ob(p)})),{x:m}],48,outer?'안쪽면':'바깥면');
totalDim(0,m,slopeActive?100:74,`부재 ${WIDTH_WORD} ${fmt(m)}`);
title(m/2,h+px(slopeActive?142:116),outer?'평면도 (바깥면)':'평면도 (안쪽면)');});
if(mateView&&cad.vis.front){if(cad.vis.top){group(0,0);[0,m].forEach(x=>proj(x,h+px(4),x,lay.frontY-px(4)));}
group(0,lay.frontY);base=t;
S('rect',{x:0,y:0,width:m,height:t,fill:'#fb923c','fill-opacity':.1});
// 마구리면: 위 = 바깥면(경계 bottom), 아래 = 안쪽면(경계 top) → 핀은 사다리꼴
mk.forEach((k,i)=>{const a=B[i],b=B[i+1];if(k==='cut'||k==='miter')S('polygon',{points:`${a.bottom},0 ${b.bottom},0 ${b.top},${t} ${a.top},${t}`,fill:k==='cut'?'url(#cad-hatch)':'#0891b2','fill-opacity':k==='cut'?1:.3});});
B.slice(1,-1).forEach((p,j)=>{const cutHere=mk[j]!=='keep'||mk[j+1]!=='keep';/* 마구리면: 연귀 옆 경계는 끝에서 두께 전체로 톱질 → 실선 */L(p.bottom,0,p.top,t,p.sloped?'#9333ea':'#dc2626',cutHere?1.4:1,cutHere?undefined:[5,4]);});
S('rect',{x:0,y:0,width:m,height:t,fill:'none',stroke:'#ea580c','stroke-width':px(1.5)});
vdim(-px(20),0,t,cadFmt(t));
chain([{x:0},...B.slice(1,-1).map(p=>({x:p.bottom})),{x:m}],rows.end,'바깥면');
if(slopeActive)chain([{x:0},...B.slice(1,-1).map(p=>({x:p.top})),{x:m}],rows.base,'안쪽면');
title(m/2,t+px(rows.title),'정면도');}

/* ── 평면도: 위에서 내려다본 면. 주먹장 사다리꼴, 마구리(몸쪽)가 아래 ── */
if(cad.vis.top&&!mateView){group(0,0);base=h;
// 부재
S('rect',{x:0,y:-ext,width:m,height:ext+h,fill:'#fb923c','fill-opacity':.1});
// 연한 나뭇결 (평면도: 세로 = 부재 길이 방향). 파일 저장에는 넣지 않음
if(!exp){const gc=shape('clipPath',{id:'cad-grain-top'},defs);shape('rect',{x:0,y:-ext,width:m,height:ext+h},gc);S('path',{d:grainPath(0,-ext,m,ext+h,true,m/26),fill:'none',stroke:'#92400e','stroke-width':px(0.8),'stroke-opacity':.16,'clip-path':'url(#cad-grain-top)'});}
S('path',{d:`M0 ${-ext}V${h}H${m}V${-ext}`,fill:'none',stroke:'#ea580c','stroke-width':px(1.5)});
if(boardLen()!==null)L(0,-ext,m,-ext,'#ea580c',1.5);else L(0,-ext,m,-ext,'#ea580c',0.8,[6,4]);
T(px(8),-ext+px(20),roleName(r),{fill:'#ea580c',size:14,weight:700,anchor:'start'});T(px(62),-ext+px(20),`주먹장 개수 : ${r.n}개`,{fill:'#ea580c',size:11,weight:600,anchor:'start'});
r.segments.forEach((sg,i)=>{const mi=isM(i);if(!mi&&sg.kind!=='cut'&&sg.kind!=='edge')return;const a=B[i],b=B[i+1];S('polygon',{points:`${a.top},0 ${b.top},0 ${b.bottom},${h} ${a.bottom},${h}`,fill:mi?'#0891b2':sg.kind==='edge'?'#16a34a':'url(#cad-hatch)','fill-opacity':mi?.3:sg.kind==='edge'?.43:1});
  if(mi&&(b.bottom-a.bottom)*s>=textW('연귀',10)+4)T((a.top+b.top+a.bottom+b.bottom)/4,h*0.5+px(3.5),'연귀',{fill:'#0e7490',size:10,weight:700});});
r.segments.forEach((sg,i)=>{const a=B[i],b=B[i+1],cut=sg.kind==='cut'&&!isM(i);L(a.top,0,b.top,0,'#ea580c',cut?1.5:0.8,cut?null:[5,4]);L(a.bottom,h,b.bottom,h,'#ea580c',cut?0.8:1.5,cut?[5,4]:null);});
// 가이드: 경사각 모드 = 중심선 위치(청록, 치수 기준) / 수치 모드 = 수직 경계에만 청록. 경사 폭 수직선은 그리지 않음
B.slice(1,-1).forEach(p=>{if(offsetMode&&p.sloped)return;L(p.x,-ext*0.6,p.x,h+px(10),'#0d9488',0.8,[3,3]);});
// 경사각 라벨 (경사각 모드, 높이가 화면에서 36px 이상일 때)
if(slopeActive&&!offsetMode&&h*s>=36)B.slice(1,-1).forEach(p=>{if(!p.sloped)return;const dir=p.top>p.x?1:-1;T(p.x+dir*(tilt+px(5)),h*0.3,`${fmt(r.angle)}°`,{fill:'#9333ea',size:9.5,anchor:dir>0?'start':'end'});});
B.slice(1,-1).forEach(p=>L(p.sloped?p.top:p.x,0,p.sloped?p.bottom:p.x,h,p.sloped?'#9333ea':'#dc2626',1.4));
// 대각선 작도: 분할점에서 내려오는 청록 가이드 · 대각선 · 분할점 · 대각선 위 구간 치수(자리가 모자라면 숨김). 누적값은 아래 '대각 누적' 줄에
{const dg=cadDiag(r);if(dg){const {x0,cw,rise}=dg,len=r.total,dx=cw/len,dy=-rise/len,at=v=>({x:x0+cw*v/len,y:h-rise*v/len}),ang=Math.atan2(-rise,cw)*180/Math.PI,pad=px(16),topY=h-rise;
r.marks.forEach((v,i)=>{if(r.centerDiag||(i>0&&i<r.marks.length-1))L(at(v).x,topY-px(10),at(v).x,h+px(10),'#0d9488',0.8,[3,3]);});
L(x0-dx*pad,h-dy*pad,x0+cw+dx*pad,topY+dy*pad,'#2563eb',1);
r.marks.forEach(v=>{const p=at(v);S('circle',{cx:p.x,cy:p.y,r:px(2.6),fill:'#2563eb'});});
r.marks.slice(0,-1).forEach((v,i)=>{const d=r.marks[i+1]-v,str=cadFmt(d),p=at(v+d/2);if(d*s<textW(str,10)+6){hidden++;return;}T(p.x,p.y-px(8),str,{fill:'#2563eb',size:10,weight:650,rotate:ang});});}}
if(!offsetMode){L(-px(10),h/2,m+px(10),h/2,'#64748b',0.8,[5,4]);T(m+px(14),h/2+px(3.5),'중심선',{fill:'#64748b',size:9.5,anchor:'start'});}
// 높이 치수
vdim(-px(20),0,h,cadFmt(h));
// 부재 길이 치수 (마구리 ~ 부재 끝, 높이 치수 바깥쪽 · 세로 글자)
if(boardLen()!==null){const x=-px(58),c='#ea580c';L(x,-ext,x,h,c,1);L(x-px(4),-ext,x+px(4),-ext,c,1);L(x-px(4),h,x+px(4),h,c,1);L(-px(4),-ext,x-px(4),-ext,'#fdba74',0.6);T(x-px(6),(h-ext)/2,`폭 ${cadFmt(h+ext)}`,{fill:c,size:11,weight:700,rotate:-90});}
// 치수 기준: 수치 모드 = 평평한 구간 + 수치(경사 폭) 점들 (상단선 기준: 각 경사의 윗점·아랫점) / 경사각 모드 = 가로 중심선(h/2)에서의 경계 위치
{const topBasis=offsetMode&&tilt>0;let detail,row=22;
if(topBasis){detail=[{x:0}];B.slice(1,-1).forEach(p=>{if(p.sloped){detail.push({x:p.x-tilt});detail.push({x:p.x+tilt,band:true});}else detail.push({x:p.x});});detail.push({x:m});chain(detail,row,'수치');}
else{detail=r.cumulative.map(x=>({x}));chain(detail,row,'중심선');}
row+=26;
// 누적 치수 (좌측 기준): 세로 글자, 앞 글자와 12px 미만이면 숨김
const y3=h+px(row);L(0,y3,m,y3,'#94a3b8',0.8);
// 수치 모드: 구간 경계마다 세로 기준 점선 (주먹장 윗선 ~ 누적 줄)
if(topBasis)detail.slice(1,-1).forEach((p,i)=>L(p.x,0,p.x,y3,p.band||detail[i+2]?.band?'#9333ea':'#64748b',0.6,[2,3]));const dg=cadDiag(r);T(-px(10),y3+px(3.5),dg?'대각 누적':'누적',{fill:dg?'#2563eb':'#94a3b8',size:9.5,anchor:'end'});
// 대각선 작도: 분할점(가이드) 위치마다 대각선을 따라 잰 누적값 (시작 0 ~ 끝 총길이)
if(dg){L(0,y3-px(3),0,y3+px(3),'#64748b',1);L(m,y3-px(3),m,y3+px(3),'#64748b',1);let lastPx=-1e9;r.marks.forEach((v,i)=>{const x=dg.x0+dg.cw*v/r.total;L(x,y3-px(3),x,y3+px(3),'#2563eb',1);const at=x*s,isEnd=i===r.marks.length-1;if(at-lastPx<12&&!isEnd){hidden++;return;}lastPx=at;T(x+px(3.5),y3+px(6),cadFmt(v),{rotate:-90,anchor:'end',size:10,fill:'#2563eb'});});}
else{// 누적 라벨: 수치(경사 폭) 양끝 두 점은 각 치수선에 따로 항상 표시 (보라). 둘이 가까우면 가운데를 기준으로 좌우로 벌려 겹치지 않게. 나머지는 앞 라벨과 12px 미만이면 숨김
let lastPx=-1e9;detail.forEach((p,i)=>{L(p.x,y3-px(3),p.x,y3+px(3),p.band||detail[i+1]?.band?'#9333ea':'#64748b',1);
if(detail[i+1]?.band)return; // 경사 폭 왼쪽 점은 오른쪽 점에서 함께 표시
if(p.band){const a=detail[i-1].x,mid=(a+p.x)/2,xa=Math.min(a+px(3.5),mid-px(1.5)),xb=Math.max(p.x+px(3.5),mid+px(9.5));lastPx=p.x*s;
for(const [tx,x] of [[xa,a],[xb,p.x]]){if(Math.abs(tx-px(3.5)-x)>px(1))L(x,y3+px(3),tx-px(3.5),y3+px(6),'#9333ea',0.6);T(tx,y3+px(6),cadFmt(x),{rotate:-90,anchor:'end',size:10,fill:'#9333ea'});}return;}
const at=p.x*s,isEnd=i===detail.length-1;if(at-lastPx<12&&!isEnd){hidden++;return;}lastPx=at;T(p.x+px(3.5),y3+px(6),cadFmt(p.x),{rotate:-90,anchor:'end',size:10});});}
row+=56;
// 전체 치수
totalDim(0,m,row,`부재 ${WIDTH_WORD} ${fmt(m)}`);
title(m/2,h+px(row+42),'평면도');}}

/* ── 정면도 (평면도 아래): 몸쪽에서 본 마구리면. 가로 m × 두께 t. 경계(실선) = 마구리에서의 경계, 보라 점선 = 기준선(주먹장 윗선)에서의 경계 ── */
// 평면도와 가로 위치 맞춤 투영선
if(cad.vis.front&&!mateView){if(cad.vis.top){group(0,0);[0,m].forEach(x=>proj(x,h+px(4),x,lay.frontY-px(4)));}
group(0,lay.frontY);base=t;
S('rect',{x:0,y:0,width:m,height:t,fill:'#fb923c','fill-opacity':.1});
r.segments.forEach((sg,i)=>{const mi=isM(i);if(!mi&&sg.kind!=='cut'&&sg.kind!=='edge')return;const a=B[i].bottom,b=B[i+1].bottom;S('rect',{x:a,y:0,width:b-a,height:t,fill:mi?'#0891b2':sg.kind==='edge'?'#16a34a':'url(#cad-hatch)','fill-opacity':mi?.3:sg.kind==='edge'?.43:1});});
B.slice(1,-1).forEach(p=>{if(p.sloped)L(p.top,0,p.top,t,'#9333ea',0.8,[4,3]);L(p.bottom,0,p.bottom,t,p.sloped?'#9333ea':'#dc2626',1.4);});
S('rect',{x:0,y:0,width:m,height:t,fill:'none',stroke:'#ea580c','stroke-width':px(1.5)});
vdim(-px(20),0,t,cadFmt(t));
{const ends=[{x:0},...B.slice(1,-1).map(p=>({x:p.bottom})),{x:m}];
chain(ends,rows.end,'마구리');
if(slopeActive)chain([{x:0},...B.slice(1,-1).map(p=>({x:p.top})),{x:m}],rows.base,'기준선');
// 누적 (마구리 기준, 좌측에서): 세로 글자 아래로
const y3=t+px(rows.cum);L(0,y3,m,y3,'#94a3b8',0.8);T(-px(10),y3+px(3.5),'누적',{fill:'#94a3b8',size:9.5,anchor:'end'});
let lastPx=-1e9;ends.forEach((p,i)=>{L(p.x,y3-px(3),p.x,y3+px(3),'#64748b',1);const at=p.x*s,isEnd=i===ends.length-1;if(at-lastPx<12&&!isEnd){hidden++;return;}lastPx=at;T(p.x+px(3.5),y3+px(6),cadFmt(p.x),{rotate:-90,anchor:'end',size:10});});
title(m/2,t+px(rows.title),'정면도');}}

/* ── 측면도 (정면도 오른쪽): 오른쪽에서 본 옆면. 가로 = 길이 방향 (0 = 마구리, h = 기준선, H = 부재 쪽), 세로 = 두께 t
   맨 오른쪽 구간이 제거 구간이면 기준선이 바깥 모서리(실선)·마구리~기준선이 빗금, 아니면 안쪽에 숨은 선(점선) ── */
if(cad.vis.side){if(cad.vis.front){group(0,0);[0,t].forEach(y=>proj(m+px(6),lay.frontY+y,lay.sideX-px(4),lay.frontY+y));}
group(lay.sideX,lay.frontY);base=t;
{const H=h+ext,mR=isM(r.segments.length-1),lastCut=!mR&&(mateView?mk[mk.length-1]==='cut':r.segments[r.segments.length-1]?.kind==='cut'); // 암장부면 짝 부재 기준
S('rect',{x:0,y:0,width:H,height:t,fill:'#fb923c','fill-opacity':.1});
// 연한 나뭇결 (측면도: 가로 = 부재 길이 방향)
if(!exp){const gc=shape('clipPath',{id:'cad-grain-side'},defs);shape('rect',{x:0,y:0,width:H,height:t},gc);S('path',{d:grainPath(0,0,H,t,false,Math.max(t/5,m/40)),fill:'none',stroke:'#92400e','stroke-width':px(0.8),'stroke-opacity':.16,'clip-path':'url(#cad-grain-side)'});}
if(lastCut)S('rect',{x:0,y:0,width:h,height:t,fill:'url(#cad-hatch)'});
// 연귀: 바깥면(위, y=0)은 마구리까지, 안쪽면(아래)은 기준선에서 끝남 → 마구리 모서리에서 기준선 안쪽 모서리로 45° 빗변. 잘려 나가는 삼각형은 빗금
if(mR)S('polygon',{points:`0,0 0,${t} ${h},${t}`,fill:'url(#cad-hatch)'});
S('path',{d:mR?`M${H} 0H0L${h} ${t}H${H}`:`M${H} 0H0V${t}H${H}`,fill:'none',stroke:'#ea580c','stroke-width':px(1.5)});
if(mR&&h*s>=40)T(h*0.62,t*0.42+px(3.5),'연귀',{fill:'#0e7490',size:10,weight:700,anchor:'start'});
if(boardLen()!==null)L(H,0,H,t,'#ea580c',1.5);else L(H,0,H,t,'#ea580c',0.8,[6,4]);
L(h,0,h,t,'#ea580c',lastCut?1.5:0.8,lastCut?null:[5,4]);
T(0,-px(6),'마구리',{fill:'#ea580c',size:9.5});T(h,-px(6),'기준선',{fill:'#ea580c',size:9.5});
if(slopeActive&&!offsetMode)L(h/2,-px(4),h/2,t+px(4),'#64748b',0.8,[5,4]);
totalDim(0,h,22,`높이 ${fmt(h)}`);
if(boardLen()!==null)totalDim(0,H,50,`폭 ${cadFmt(H)}`);
title(H/2,t+px(84),'측면도');}}
if(exp)return;
$('cad-sub').textContent=`${roleName(r)} · ${MODE_LABEL[mode]}형 · ${WIDTH_WORD} ${fmt(m)}${boardLen()!==null?` × 폭 ${fmt(h+ext)}`:''} × 높이 ${fmt(h)} × 두께 ${fmt(t)} mm${miter?' · 연귀':''}${tilt>0?(offsetMode?` · 경사 폭 ${fmt(r.offset)}`:r.ratio?` · 경사 1:${r.ratio} (${fmt(Math.round(r.angle*100)/100)}°)`:` · 경사각 ${fmt(r.angle)}°`):''}`;
$('cad-zoom').textContent=`${s/REAL_PX_PER_MM>=10?Math.round(s/REAL_PX_PER_MM*100):Math.round(s/REAL_PX_PER_MM*1000)/10}%`;
$('cad-hint').textContent=hidden?`가려진 치수 ${hidden}개 · 확대하면 보입니다`:'';
}

/* ===== 작도 저장: SVG (실척 1:1, 단위 mm) / DXF (R12, mm, 원점 = 부재 왼쪽 아래, Y 위쪽 +) ===== */
function cadFileName(ext){const r=lastResult;return `dovetail-${MODE_LABEL[mode]}-${roleName(r)==='숫장부'?'male':'female'}-${['top','front','side'].filter(v=>cad.vis[v]).join('-')}-${fmt(r.m).replace(/,/g,'')}x${fmt(r.h).replace(/,/g,'')}.${ext}`;}
function downloadText(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function exportSvg(){if(!lastResult)return;const svg=document.createElementNS(svgNS,'svg');const exp={svg};drawCad(exp);
svg.setAttribute('xmlns',svgNS);svg.setAttribute('width',`${exp.size.w.toFixed(2)}mm`);svg.setAttribute('height',`${exp.size.h.toFixed(2)}mm`);
svg.setAttribute('font-family','Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif');
downloadText(cadFileName('svg'),'<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(svg),'image/svg+xml');}
function exportDxf(){const r=lastResult;if(!r)return;const m=r.m,h=r.h,t=cadThick(r),ext=cadExt(r),n=v=>String(Math.round(v*1000)/1000),out=[];
const {tilt,B}=cadBorders(r);
const Y=y=>h-y; // 화면 좌표(y 아래 +, 0 = 주먹장 윗선) → DXF (0 = 부재 아래면, 위 +)
// 3면도를 한 파일에 (ox, oy 만큼 옮겨 그림)
let ox=0,oy=0;
const line=(layer,x1,y1,x2,y2)=>out.push(0,'LINE',8,layer,10,n(x1+ox),20,n(y1+oy),30,0,11,n(x2+ox),21,n(y2+oy),31,0);
const text=(layer,x,y,str,th,rot=0)=>out.push(0,'TEXT',8,layer,10,n(x+ox),20,n(y+oy),30,0,40,n(th),1,str,50,rot,72,1,11,n(x+ox),21,n(y+oy),31,0);
const th=Math.max(1.5,Math.min(h*0.12,m*0.012)),gap=th*3.2,tick=th*0.5;
const chain=(pts,yy,from=0)=>{line('DIM',pts[0],yy,pts[pts.length-1],yy);pts.forEach(x=>{line('DIM',x,from,x,yy+(yy<from?-tick:tick));line('DIM',x-tick,yy-tick,x+tick,yy+tick);});for(let i=1;i<pts.length;i++)text('DIMTEXT',(pts[i-1]+pts[i])/2,yy+th*0.4,n(pts[i]-pts[i-1]),th);};
const total=(x0,x1,yy,str)=>{line('DIM',x0,yy,x1,yy);for(const x of [x0,x1]){line('DIM',x,0,x,yy-tick);line('DIM',x-tick,yy-tick,x+tick,yy+tick);}text('DIMTEXT',(x0+x1)/2,yy+th*0.4,str,th*1.2);};
const vdim=(x0,x1,label)=>{const xh=-gap;line('DIM',xh,x0,xh,x1);line('DIM',xh-tick,x0,xh+tick,x0);line('DIM',xh-tick,x1,xh+tick,x1);text('DIMTEXT',xh-th*0.5,(x0+x1)/2,label,th,90);};
// 3면도 (3각법): 정면도(마구리면) 원점 (0,0), 평면도(사다리꼴)는 정면도 위, 측면도는 정면도 오른쪽
const H=h+ext,sideOx=m+gap*6,planOy=t+(tilt>0?gap*2.5:gap)+gap*7.5;let yy=-gap,ymin=-gap*6;
// 보이는 도면만 저장 (자리는 3면도 배치 그대로)
// 암장부(짝 부재): 정면도 = 마구리면 사다리꼴 핀, 평면도 = 바깥면(곧은 핀 경계 + 안쪽면 경계 GUIDE). 측면도는 아래 공통
const mateView=showMate(r),mk=mateView?mateKinds(r):null;
if(mateView){
if(cad.vis.front){
line('BOARD',0,0,m,0);line('BOARD',m,0,m,t);line('BOARD',m,t,0,t);line('BOARD',0,t,0,0);
B.slice(1,-1).forEach((p,j)=>line(mk[j]!=='keep'||mk[j+1]!=='keep'?(p.sloped?'SLOPE':'JOINT'):'GUIDE',p.bottom,t,p.top,0)); // 위(y=t) = 바깥면. 톱질 안 하는 경계는 GUIDE
mk.forEach((k,i)=>{if(k==='miter')text('DIMTEXT',(B[i].bottom+B[i+1].bottom)/2,t/2,'MITER',th*0.8,90);});
chain([0,...B.slice(1,-1).map(p=>p.bottom),m],yy);yy-=gap*1.6;
total(0,m,yy,`L ${n(m)}`);vdim(0,t,`T ${n(t)}`);text('TITLE',m/2,yy-gap,`FRONT (${roleName(r)==='숫장부'?'MALE':'FEMALE'})`,th*1.5);ymin=yy-gap*1.5;}
if(cad.vis.top)[['outer',0],['inner',sideOx]].forEach(([face,dx])=>{const fb=p=>face==='outer'?p.bottom:p.top,ob=p=>face==='outer'?p.top:p.bottom;ox=dx;oy=planOy;yy=-gap; // 암장부 평면도: 바깥면(왼쪽) · 안쪽면(오른쪽, 측면도 위)
line('BOARD',0,Y(-ext),m,Y(-ext));line('BOARD',0,Y(-ext),0,mk[0]==='cut'?h:0);line('BOARD',m,Y(-ext),m,mk[mk.length-1]==='cut'?h:0);
mk.forEach((k,i)=>{const a=fb(B[i]),b=fb(B[i+1]);if(k==='cut')line('JOINT',a,h,b,h);else{line('BOARD',a,0,b,0);line(k==='miter'&&face==='inner'?'JOINT':'GUIDE',a,h,b,h);} /* 안쪽면 연귀 기준선 = 45° 톱질 선 */if(k==='miter'){line('EDGE',a,0,b,0);text('DIMTEXT',(a+b)/2,h/2,'MITER',th*0.8,90);}});
B.slice(1,-1).forEach((p,j)=>{line(mk[j]==='cut'||mk[j+1]==='cut'||face==='inner'&&(mk[j]==='miter'||mk[j+1]==='miter')?'JOINT':'GUIDE',fb(p),0,fb(p),h);if(p.sloped)line('GUIDE',ob(p),0,ob(p),h);});
chain([0,...B.slice(1,-1).map(p=>fb(p)),m],yy);yy-=gap*1.6;
total(0,m,yy,`L ${n(m)}`);vdim(0,h,`H ${n(h)}`);text('TITLE',m/2,yy-gap,`TOP ${face==='outer'?'OUTER':'INNER'} (${roleName(r)==='숫장부'?'MALE':'FEMALE'})`,th*1.5);});
}else{
if(cad.vis.front){
// 정면도 (몸쪽에서 본 마구리면): 가로 m × 두께 t. 경계 = 마구리 위치, GUIDE = 기준선 위치
line('BOARD',0,0,m,0);line('BOARD',m,0,m,t);line('BOARD',m,t,0,t);line('BOARD',0,t,0,0);
B.slice(1,-1).forEach(p=>{line(p.sloped?'SLOPE':'JOINT',p.bottom,0,p.bottom,t);if(p.sloped)line('GUIDE',p.top,0,p.top,t);});
const ends=[0,...B.slice(1,-1).map(p=>p.bottom),m];
if(tilt>0)chain([0,...B.slice(1,-1).map(p=>p.top),m],t+gap,t);
chain(ends,yy);yy-=gap;
line('DIM',0,yy,m,yy);ends.forEach(x=>{line('DIM',x,yy-tick,x,yy+tick);text('DIMTEXT',x+th*0.35,yy-tick-th*2.2,n(x),th*0.9,90);});yy-=gap*2.6;
total(0,m,yy,`${WIDTH_WORD==='길이'?'L':'W'} ${n(m)}`);vdim(0,t,`T ${n(t)}`);text('TITLE',m/2,yy-gap,'FRONT',th*1.5);ymin=yy-gap*1.5;
}
if(cad.vis.top){ox=0;oy=planOy;yy=-gap;
// 평면도 (위에서 본 면, 주먹장 사다리꼴): 0 = 마구리(몸쪽), h = 기준선, h+ext = 부재 쪽
// 부재 외곽
line('BOARD',0,Y(-ext),0,0);line('BOARD',0,0,m,0);line('BOARD',m,0,m,Y(-ext));line('BOARD',0,Y(-ext),m,Y(-ext));
// 주먹장 윗선(구간별) · 경계선 · 경사 폭 보조선
r.segments.forEach((sg,i)=>{const a=B[i],b=B[i+1],mi=cadMiter()&&(i===0||i===r.segments.length-1);line(sg.kind==='cut'&&!mi?'JOINT':'BOARD',a.top,h,b.top,h);if(sg.kind==='edge'||mi)line('EDGE',a.top,h,b.top,h);if(mi)text('DIMTEXT',(a.top+b.top)/2,h/2,'MITER',th*0.8,90);});
const offsetMode=r.slopeMode==='offset'&&tilt>0;
B.slice(1,-1).forEach(p=>{line(p.sloped?'SLOPE':'JOINT',p.top,h,p.bottom,0);if(!p.sloped||!offsetMode)line('GUIDE',p.x,h+tick,p.x,-tick);});
if(!offsetMode&&tilt>0)line('GUIDE',0,h/2,m,h/2); // 경사각 모드: 가로 중심선 (치수 기준)
// 대각선 작도 (CAD 화면과 같음): 마구리 왼쪽(좌/우 주먹장이 있으면 그 안쪽)에서 대각선 총길이만큼 비스듬히 올라감. 분할점 = 작은 원, 대각선 위 = 구간 치수
const dg=cadDiag(r);
if(dg){const {x0,cw,rise}=dg,len=r.total,at=v=>[x0+cw*v/len,rise*v/len],ux=cw/len,uy=rise/len,ang=n(Math.atan2(rise,cw)*180/Math.PI);
r.marks.forEach((v,i)=>{const [x,y]=at(v);if(r.centerDiag||(i>0&&i<r.marks.length-1))line('GUIDE',x,rise+tick*2,x,-tick);out.push(0,'CIRCLE',8,'DIAG',10,n(x+ox),20,n(y+oy),30,0,40,n(tick*0.6));});
line('DIAG',x0-ux*tick*2,-uy*tick*2,x0+cw+ux*tick*2,rise+uy*tick*2);
r.marks.slice(0,-1).forEach((v,i)=>{const d=r.marks[i+1]-v,[x,y]=at(v+d/2);text('DIMTEXT',x-uy*th*0.6,y+ux*th*0.6,n(d),th,ang);});}
// 치수 체인
let detail; // 수치 = 평평한 구간 + 수치 점들, 경사각 = 가로 중심선 기준
if(offsetMode){detail=[0];B.slice(1,-1).forEach(p=>{if(p.sloped)detail.push(p.x-tilt,p.x+tilt);else detail.push(p.x);});detail.push(m);}else detail=r.cumulative.slice();
chain(detail,yy);yy-=gap;
if(offsetMode)detail.slice(1,-1).forEach(x=>line('GUIDE',x,h,x,yy)); // 구간 경계 세로 기준선
// 누적 (좌측 기준, 세로 글자)
// 대각선 작도: 누적 줄 = 분할점 위치마다 대각선을 따라 잰 누적값 (시작 0 ~ 끝 총길이)
if(dg){line('DIM',0,yy,m,yy);for(const x of [0,m])line('DIM',x,yy-tick,x,yy+tick);text('DIMTEXT',-gap*0.9,yy-th*0.4,'DIAG',th*0.8);r.marks.forEach(v=>{const x=dg.x0+dg.cw*v/r.total;line('DIM',x,yy-tick,x,yy+tick);text('DIMTEXT',x+th*0.35,yy-tick-th*2.2,n(v),th*0.9,90);});yy-=gap*2.6;}else{line('DIM',0,yy,m,yy);const pairEnd=new Set();if(offsetMode)B.slice(1,-1).forEach(p=>{if(p.sloped)pairEnd.add(n(p.x+tilt));});
detail.forEach((x,i)=>{line('DIM',x,yy-tick,x,yy+tick);if(pairEnd.has(n(detail[i+1]??NaN)))return;if(pairEnd.has(n(x))){const a=detail[i-1],mid=(a+x)/2;text('DIMTEXT',Math.min(a+th*0.35,mid-th*0.15),yy-tick-th*2.2,n(a),th*0.9,90);text('DIMTEXT',Math.max(x+th*0.35,mid+th*1.05),yy-tick-th*2.2,n(x),th*0.9,90);return;}text('DIMTEXT',x+th*0.35,yy-tick-th*2.2,n(x),th*0.9,90);});yy-=gap*2.6;}
// 전체 · 높이
total(0,m,yy,`${WIDTH_WORD==='길이'?'L':'W'} ${n(m)}`);vdim(0,h,`H ${n(h)}`);text('TITLE',m/2,yy-gap,'TOP',th*1.5);
if(boardLen()!==null){const xl=-gap*3;line('DIM',xl,0,xl,H);line('DIM',xl-tick,0,xl+tick,0);line('DIM',xl-tick,H,xl+tick,H);text('DIMTEXT',xl-th*0.5,H/2,`W ${n(H)}`,th,90);}
}
} // 숫장부(주먹장 부재) 정면도·평면도 끝
if(cad.vis.side){ox=sideOx;oy=0;yy=-gap;
// 측면도 (오른쪽 옆면): 가로 = 길이 방향 (0 = 마구리, h = 기준선, H = 부재 쪽), 세로 = 두께 t
// 연귀(오른쪽 끝): 바깥면(위, y=t)은 마구리까지, 안쪽면(아래)은 기준선(h)에서 끝남 → (0,t)~(h,0) 45° 빗변
const mR=cadMiter();
if(mR){line('BOARD',h,0,H,0);line('BOARD',H,0,H,t);line('BOARD',H,t,0,t);line('JOINT',0,t,h,0);line('GUIDE',h,0,h,t);}
else{line('BOARD',0,0,H,0);line('BOARD',H,0,H,t);line('BOARD',H,t,0,t);line('BOARD',0,t,0,0);
line((mateView?mk[mk.length-1]==='cut':r.segments[r.segments.length-1]?.kind==='cut')?'JOINT':'GUIDE',h,0,h,t);}
if(tilt>0&&r.slopeMode!=='offset')line('GUIDE',h/2,0,h/2,t);
total(0,h,yy,`H ${n(h)}`);if(boardLen()!==null){total(0,H,yy-gap*1.6,`W ${n(H)}`);yy-=gap*1.6;}text('TITLE',H/2,yy-gap,'SIDE',th*1.5);
}
const xmax=Math.max(cad.vis.side?sideOx+H+gap*2:m+gap*2,showMate(r)&&cad.vis.top?sideOx+m+gap*2:0),ymax=cad.vis.top?planOy+H+gap*2:t+gap*4;
const layers=[['BOARD',30],['JOINT',1],['SLOPE',6],['EDGE',3],['GUIDE',4],['DIAG',5],['DIM',8],['DIMTEXT',5],['TITLE',7]];
const head=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,9,'$EXTMIN',10,n(-gap*2),20,n(ymin-gap),30,0,9,'$EXTMAX',10,n(xmax),20,n(ymax),30,0,0,'ENDSEC',
0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,layers.length,...layers.flatMap(([nm,c])=>[0,'LAYER',2,nm,70,0,62,c,6,'CONTINUOUS']),0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES'];
downloadText(cadFileName('dxf'),[...head,...out,0,'ENDSEC',0,'EOF'].join('\r\n')+'\r\n','application/dxf');}
function openCad(){if(!lastResult)return;cad.open=true;$('cad-view').hidden=false;document.body.classList.add('cad-open');cadFit();drawCad();$('cad-close').focus();}
// CAD 화면 오른쪽 입력값 창: 열면 입력값 묶음을 창으로 옮기고, 닫으면 원래 자리로 돌려놓음
const cadInputs={where:null,home:null,next:null};
// where = 'cad' | '3d' | null. 입력값 묶음을 그 화면의 입력값 창으로 옮기거나(같은 묶음 하나를 CAD · 3D가 같이 씀) 원래 자리로 돌려놓음
const INPUT_DRAWERS={cad:['cad-inputs','cad-inputs-toggle'],'3d':['d3-inputs','d3-inputs-toggle']};
function setInputs(where){const body=$('mobile-input-group-body');if(!body||where===cadInputs.where)return;if(where&&!$(INPUT_DRAWERS[where][0]))return;
if(cadInputs.where){const [d,t]=INPUT_DRAWERS[cadInputs.where];cadInputs.home.insertBefore(body,cadInputs.next);$(d).hidden=true;$(t)?.setAttribute('aria-pressed','false');}
if(where){const [d,t]=INPUT_DRAWERS[where];cadInputs.home=body.parentNode;cadInputs.next=body.nextSibling;$(d).append(body);$(d).hidden=false;$(t)?.setAttribute('aria-pressed','true');}
cadInputs.where=where;}
function setCadInputs(open){setInputs(open?'cad':null);}
function closeCad(){if(cadInputs.where==='cad')setInputs(null);cad.open=false;$('cad-view').hidden=true;document.body.classList.remove('cad-open');$('figure-fullscreen-toggle').focus();}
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
$('cad-inputs-toggle').addEventListener('click',()=>setInputs(cadInputs.where==='cad'?null:'cad'));
// 3D 화면 입력값 창 · CAD ↔ 3D 전환 탭 (입력값 창을 열어 둔 채 바꾸면 새 화면에서도 열어 둠)
$('d3-inputs-toggle')?.addEventListener('click',()=>setInputs(cadInputs.where==='3d'?null:'3d'));
window.addEventListener('dovetail3d:close',()=>{if(cadInputs.where==='3d')setInputs(null);});
document.querySelectorAll('[data-viewtab]').forEach(b=>b.addEventListener('click',()=>{const to=b.dataset.viewtab,keep=!!cadInputs.where;
if(to==='3d'&&cad.open){closeCad();window.Dovetail3D?.open(geom3d);if(keep)setInputs('3d');}
else if(to==='cad'&&window.Dovetail3D?.isOpen()){window.Dovetail3D.close();openCad();if(keep)setInputs('cad');}}));
document.querySelectorAll('[data-cadview]').forEach(b=>b.addEventListener('click',()=>toggleCadView(b.dataset.cadview)));
document.addEventListener('keydown',e=>{if(!cad.open)return;if(e.key!=='Escape'&&e.target.closest?.('input,select,textarea'))return;const {w,h}=cadSize();if(e.key==='Escape')closeCad();else if(e.key==='+'||e.key==='=')zoomAt(w/2,h/2,1.5);else if(e.key==='-')zoomAt(w/2,h/2,1/1.5);else if(e.key==='0'){cadFit();cadRedraw();}});
window.addEventListener('resize',()=>{if(cad.open)cadRedraw();});})();
setupMobilePanels();
render();
/* ===== 저장 · 공유 (단독 페이지에만 있는 #share-panel) =====
   설정 = 기본값과 다른 입력값 + 유형 + 작도 토글. 주소 파라미터로 담아 링크로 공유하고,
   이름(선택)을 붙여 이 기기 localStorage에 최근 10개까지 기록 */
(()=>{const panel=$('share-panel');if(!panel)return;
const KEY='woodlab.dovetail.history.v1',TOG=['showDiagonal','showHeight','showCenter','showJoint','showSlope','edgeVertical'];
const fields=()=>[...document.querySelectorAll('.app input')].filter(el=>el.id&&el.id!=='edu-mode'&&!el.disabled&&!el.closest('[data-no-state]')&&el.type!=='radio');
const radioGroups=()=>[...new Set([...document.querySelectorAll('.app input[type=radio]')].filter(r=>r.name&&!r.closest('[data-no-state]')).map(r=>r.name))];
const togs=()=>[showDiagonal,showHeight,showCenter,showJoint,showSlope,edgeVertical].map(v=>v?1:0).join('');
const TOG_DEFAULT='111110';
function capture(){const q=new URLSearchParams();if(mode!=='A')q.set('type',mode);
 fields().forEach(el=>{const v=el.type==='checkbox'?(el.checked?'1':'0'):el.value,d=el.type==='checkbox'?(defaults[el.id]?'1':'0'):String(defaults[el.id]);if(v!==d)q.set(el.id,v);});
 radioGroups().forEach(n=>{const c=document.querySelector(`input[name="${n}"]:checked`),d=document.querySelector(`input[name="${n}"][data-default]`)||[...document.querySelectorAll(`input[name="${n}"]`)].find(r=>r.defaultChecked);if(c&&c!==d)q.set(n,c.value);});
 const tg=togs();if(tg!==TOG_DEFAULT)q.set('view',tg);return q;}
function apply(q){const known=new Set(['type','view','name',...radioGroups()]);
 fields().forEach(el=>{const d=defaults[el.id];if(el.type==='checkbox')el.checked=q.has(el.id)?q.get(el.id)==='1':!!d;else el.value=q.has(el.id)?q.get(el.id):d;known.add(el.id);});
 radioGroups().forEach(n=>{const v=q.get(n);document.querySelectorAll(`input[name="${n}"]`).forEach(r=>r.checked=v!==null?r.value===v:r.defaultChecked);});
 const ty=q.get('type');mode=ty&&document.querySelector(`[data-mode="${ty}"]`)?ty:'A';
 const tg=/^[01]{6}$/.test(q.get('view')||'')?q.get('view'):TOG_DEFAULT;[showDiagonal,showHeight,showCenter,showJoint,showSlope,edgeVertical]=[...tg].map(c=>c==='1');
 previewDismissed=false;$('miter')?.dispatchEvent(new Event('change',{bubbles:true}));
 radioGroups().forEach(n=>document.querySelector(`input[name="${n}"]:checked`)?.dispatchEvent(new Event('change',{bubbles:true})));
 render();return [...q.keys()].some(k=>!known.has(k));}
const autoName=()=>{const n=val({A:'ac',B:'bc',C:'cc',D:'dc'}[mode]);return `${MODE_LABEL[mode]}형 · ${WIDTH_WORD} ${fmt(val('width'))} · ${n}개${lastResult?.angle>0?` · ${fmt(Math.round(lastResult.angle*100)/100)}°`:''}`;};
window.ShareHistory?.init({key:KEY,capture,apply,autoName});})();
})();
// PC · 모바일 공통: 떠 있는 「입력값」 버튼을 제목 줄(.app-title-row, 위에 붙는 sticky) 오른쪽에 맞춤. 스크롤하면 제목 줄과 함께 화면 위에 붙음
(()=>{const row=document.querySelector('.app-title-row'),box=document.querySelector('.workspace-inputs');if(!row||!box)return;
const place=()=>{const b=row.getBoundingClientRect(),bh=box.querySelector('.mobile-input-group-toggle')?.offsetHeight||30;box.style.setProperty('--inputs-top',`${Math.max(0,b.top+(b.height-bh)/2)}px`);box.style.setProperty('--inputs-right',`${Math.max(0,document.documentElement.clientWidth-b.right)}px`);};
addEventListener('scroll',place,{passive:true});addEventListener('resize',place);place();})();

// 이름 바꾸기: 경사각이 있으면 「주먹장」, 경사각 0(곧은 촉)이면 「장부」. <body data-joint-word> 인 페이지(원본 계산기)에서만.
// 글자·aria-label·title을 원래 글을 기억해 두고 바꿈. 제목(h1)·상단 탭은 「주먹장/장부」 그대로. 새로 그린 작도·CAD 글자도 따라 바뀜
var jointWord; // var: 처음 render()가 이 정의보다 먼저 돌 수 있음
jointWord=(()=>{const on=document.body.hasAttribute('data-joint-word');let sloped=true;const orig=new WeakMap(),attrs=['aria-label','title','placeholder'];
const skip=n=>{const el=n.nodeType===1?n:n.parentElement;return !el||el.closest('h1,.calc-nav,script,style,[data-keep-word]');};
const conv=t=>sloped?t:t.replaceAll('주먹장','장부');
const text=n=>{if(skip(n))return;let o=orig.get(n);if(o===undefined){if(!n.nodeValue.includes('주먹장'))return;o=n.nodeValue;orig.set(n,o);}const v=conv(o);if(n.nodeValue!==v)n.nodeValue=v;};
const elAttrs=el=>{if(skip(el))return;let o=orig.get(el);if(!o){o={};attrs.forEach(a=>{const v=el.getAttribute(a);if(v&&v.includes('주먹장'))o[a]=v;});if(!Object.keys(o).length)return;orig.set(el,o);}for(const a in o){const v=conv(o[a]);if(el.getAttribute(a)!==v)el.setAttribute(a,v);}};
const walk=root=>{if(root.nodeType===3){text(root);return;}if(root.nodeType!==1)return;elAttrs(root);const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;while((n=w.nextNode()))n.nodeType===3?text(n):elAttrs(n);};
if(on)new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList'){if(!sloped)m.addedNodes.forEach(walk);}else if(m.type==='characterData'){const o=orig.get(m.target);if(o!==undefined&&m.target.nodeValue===conv(o))continue;orig.delete(m.target);text(m.target);}}}).observe(document.body,{childList:true,subtree:true,characterData:true});
return {set(v){if(!on||v===sloped)return;sloped=v;walk(document.body);}};})();
if(window.__jointSloped!==undefined)jointWord.set(window.__jointSloped); // 처음 render()가 먼저 돌았을 때

// 작도 미리보기 머리줄: 탭과 3D · CAD 버튼이 한 줄에 안 들어가면(버튼이 아래 줄로 떨어지면) 버튼 글자를 「3D」 「CAD」로 줄임
(()=>{const bar=document.querySelector('.figure-actions'),tabs=bar?.querySelector('.figure-tabs'),btn=bar?.querySelector('.figure-fullscreen-toggle');if(!bar||!tabs||!btn)return;
const wrapped=()=>[...bar.querySelectorAll('.figure-fullscreen-toggle')].some(b=>b.offsetTop>tabs.offsetTop+4);
const fit=()=>{bar.classList.remove('is-compact','is-tight');if(wrapped()){bar.classList.add('is-compact');if(wrapped())bar.classList.add('is-tight');}}; // 버튼 하나라도 아래 줄로 떨어지면
new ResizeObserver(fit).observe(bar);fit();})();
// CAD · 3D 화면 상단 바도 같은 기준: 「숫장부 | 암장부」 탭이 「CAD 화면 | 3D 화면」 탭 아래 줄로 떨어지면 「CAD」 「3D」로 줄임
document.querySelectorAll('.cad-bar').forEach(bar=>{const a=bar.querySelector('.view-tabs:not(.role-tabs)'),b=bar.querySelector('.role-tabs');if(!a||!b)return;
const fit=()=>{bar.classList.remove('is-compact');if(b.offsetTop>a.offsetTop+4)bar.classList.add('is-compact');};new ResizeObserver(fit).observe(bar);fit();});
(()=>{
// 입력칸을 누르면 안의 값을 모두 선택해, 지우지 않고 바로 새 값을 칠 수 있게 함
let justFocused=null;
document.addEventListener('focusin',e=>{
  const t=e.target;if(!(t instanceof HTMLInputElement)||!/^(number|text)$/.test(t.type))return;
  justFocused=t;t.select();setTimeout(()=>{if(document.activeElement===t)t.select();},0);
});
document.addEventListener('mouseup',e=>{if(justFocused&&e.target===justFocused)e.preventDefault();justFocused=null;});
document.addEventListener('focusout',()=>{justFocused=null;});
})();
