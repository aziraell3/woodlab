(()=>{
'use strict';
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const KEY='woodlab-material-v1';
const OFFCUT_MIN=100;
const MAX_ITEMS=1500;
const COLORS=[['#fde68a','#b45309'],['#bfdbfe','#1d4ed8'],['#bbf7d0','#15803d'],['#fecaca','#b91c1c'],['#ddd6fe','#6d28d9'],['#fed7aa','#c2410c'],['#a5f3fc','#0e7490'],['#fbcfe8','#be185d']];
const SAMPLE=[
  {name:'측판',l:720,w:560,qty:2,grain:true},
  {name:'상·하판',l:800,w:560,qty:2,grain:true},
  {name:'선반',l:764,w:540,qty:3,grain:true},
  {name:'문짝',l:715,w:397,qty:2,grain:true},
  {name:'보강목',l:764,w:80,qty:4,grain:false},
];
const INPUTS=['sheet-l','sheet-w','kerf','trim','thick','rough'];
const DEFAULTS={'sheet-l':2440,'sheet-w':1220,kerf:5,trim:0,thick:18,rough:15};
let parts=[],nextId=1,last=null,mode='material';
const MODES={material:'자재 효율',offcut:'자투리 효율'};
const num=(v,d=0)=>{const x=parseFloat(v);return Number.isFinite(x)?x:d;};
// 길이:너비 비율, 짧은 쪽을 1로 (예: 350×270 → 1.3 : 1, 40×400 → 1 : 10)
const ratio=(a,b)=>{if(!(a>0&&b>0))return '—';const r=x=>String(Math.round(x*100)/100);return a>=b?`${r(a/b)} : 1`:`1 : ${r(b/a)}`;};
const fmt=v=>Number.isInteger(v)?String(v):(Math.round(v*10)/10).toString();
const color=pi=>COLORS[pi%COLORS.length];

// src를 주면(공유 링크 · 기록) 그 설정을, 없으면 이 기기에 저장된 마지막 설정을 불러옴
function load(src){
  try{
    const s=src||JSON.parse(localStorage.getItem(KEY));
    if(s&&Array.isArray(s.parts)){INPUTS.forEach(k=>{if(s[k]==null)return;const el=$(k);if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===String(s[k])))el.add(new Option(`${s[k]}T`,s[k]));el.value=s[k];});if(!s.v&&num(s.kerf)===3)$('kerf').value=DEFAULTS.kerf;if(!(s.v>=3)&&num(s.rough)===0)$('rough').value=DEFAULTS.rough;if(s.roughSame!=null)$('rough-same').checked=!!s.roughSame;if(MODES[s.mode])mode=s.mode;$('sheet-size').value=s.sheetSize||'';if(s.sets)$('sets').value=s.sets;parts=s.parts.map(p=>({...p,id:nextId++}));return;}
  }catch{}
  parts=SAMPLE.map(p=>({...p,id:nextId++}));
}
function snapshot(){const s={v:3,parts:parts.map(({id,...p})=>p),roughSame:$('rough-same').checked,mode,sheetSize:$('sheet-size').value,sets:sets()};INPUTS.forEach(k=>{s[k]=$(k).value;});return s;}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(snapshot()));}catch{}
}
function syncRough(){
  const same=$('rough-same').checked;
  // 끄면 칸은 그대로 두고 비활성 (부재마다 따로 넣는 칸을 씀)
  $('rough').disabled=!same;$('rough-wrap').classList.toggle('is-disabled',!same);
  $('parts').classList.toggle('rough-same',same);
}

// 개수는 1~20개 중에서 고름. 예전에 저장한 값이 범위를 벗어나면 그 값도 목록에 남겨 둠
const QTY_MAX=20;
const sets=()=>Math.max(1,Math.floor(num($('sets').value,1)));
function qtyOptions(q){
  const n=Math.floor(num(q,1)),list=Array.from({length:QTY_MAX},(_,i)=>i+1);
  if(!list.includes(n))list.push(n),list.sort((a,b)=>a-b);
  return list.map(v=>`<option value="${v}">${v}</option>`).join('');
}
function renderParts(){
  const box=$('parts');box.textContent='';
  parts.forEach((p,i)=>{
    p.qty=Math.floor(num(p.qty,1));
    const el=document.createElement('div');
    el.className='part';el.dataset.id=p.id;el.style.setProperty('--swatch',color(i)[1]);
    el.innerHTML=`<div class="part-top"><span class="part-no">${i+1}</span><input type="text" data-k="name" aria-label="부재 이름" placeholder="부재 이름"><button type="button" class="part-del" aria-label="부재 삭제" title="삭제">×</button></div>`
      +`<div class="part-dims"><label>길이 (결 방향)<input type="number" data-k="l" min="1" step="1" inputmode="numeric"></label><button type="button" class="part-swap" aria-label="길이와 너비 바꾸기" title="길이 ⇄ 너비 바꾸기">⇄</button><label>너비<input type="number" data-k="w" min="1" step="1" inputmode="numeric"></label><label>수량<select data-k="qty" aria-label="수량">${qtyOptions(p.qty)}</select></label></div>`
      +`<div class="part-foot"><label class="check" title="켜면 부재를 돌리지 않고 원판 결 방향에 맞춰 배치합니다"><input type="checkbox" data-k="grain">결 방향 고정</label><label class="part-rough">가재단 여유<input type="number" data-k="rough" min="0" step="1" inputmode="numeric" aria-label="이 부재의 가재단 여유 (mm)">mm</label><span class="part-warn" hidden></span></div>`;
    el.querySelectorAll('[data-k]').forEach(inp=>{const k=inp.dataset.k;if(inp.type==='checkbox')inp.checked=!!p[k];else inp.value=p[k]??(k==='rough'?DEFAULTS.rough:'');});
    box.append(el);
  });
}

// 길로틴(일자 재단) 배치: 남은 사각형 하나에 부재를 놓고, 남는 부분을 톱날 두께만큼 띄워 두 사각형으로 나눔
function findBest(sheets,it,fit){
  let best=null;
  for(const s of sheets){
    s.free.forEach((f,fi)=>{
      const opts=[[it.l,it.w,false]];
      if(!it.grain&&it.l!==it.w)opts.push([it.w,it.l,true]);
      for(const [pw,ph,rot] of opts){
        if(pw>f.w||ph>f.h)continue;
        const dw=f.w-pw,dh=f.h-ph;
        const score=fit===0?f.w*f.h-pw*ph:fit===1?Math.min(dw,dh):fit===2?Math.max(dw,dh):((dh>0)+(dw>0))*1e12+f.w*f.h-pw*ph;
        if(!best||score<best.score)best={s,fi,pw,ph,rot,score};
      }
    });
    if(best)break;
  }
  return best;
}
function place(b,it,kerf,split){
  const f=b.s.free.splice(b.fi,1)[0],{pw,ph}=b;
  b.s.placed.push({x:f.x,y:f.y,w:pw,h:ph,rot:b.rot,pi:it.pi,l:it.fl,pw0:it.fw,a:it.a,it});
  const dw=f.w-pw,dh=f.h-ph;
  b.s.cuts+=(dw>0)+(dh>0);
  let horiz;
  if(split===0)horiz=dw<=dh;
  else if(split===1)horiz=dw>dh;
  else if(split===2)horiz=true;
  else if(split===3)horiz=false;
  else horiz=pw*dh<=ph*dw;
  const a=horiz?{x:f.x+pw+kerf,y:f.y,w:dw-kerf,h:ph}:{x:f.x+pw+kerf,y:f.y,w:dw-kerf,h:f.h};
  const c=horiz?{x:f.x,y:f.y+ph+kerf,w:f.w,h:dh-kerf}:{x:f.x,y:f.y+ph+kerf,w:pw,h:dh-kerf};
  for(const r of [a,c])if(r.w>0&&r.h>0)b.s.free.push(r);
}
function packOnce(items,S,kerf,split,fit){
  const sheets=[];
  for(const it of items){
    let b=findBest(sheets,it,fit);
    if(!b){const s={free:[{x:S.x0,y:S.y0,w:S.uw,h:S.uh}],placed:[],cuts:0};sheets.push(s);b=findBest([s],it,fit);}
    place(b,it,kerf,split);
  }
  return sheets;
}
// 띠 재단: 원판을 부재 폭만큼의 긴 띠로 먼저 켜고, 띠마다 부재 길이로 끊음. 같은 폭 부재는 한 띠에 모임
function packStrips(items,S,kerf,cross,longAlong){
  const U=cross?{w:S.uh,h:S.uw}:{w:S.uw,h:S.uh},sheets=[];
  for(const it of items){
    let l=cross?it.w:it.l,w=cross?it.l:it.w,rot=false;
    if(!it.grain&&(longAlong?w>l:l>w)&&w<=U.w&&l<=U.h){[l,w]=[w,l];rot=true;}
    if(!it.grain&&(l>U.w||w>U.h)){[l,w]=[w,l];rot=!rot;}
    let best=null;
    for(const s of sheets){
      for(const st of s.strips){
        const need=st.used?st.used+kerf+l:l;
        if(w<=st.h&&need<=U.w&&(!best||st.h-w<best.st.h-w))best={s,st};
      }
      if(best&&best.st.h===w)break;
    }
    if(!best||best.st.h!==w){
      let s=sheets.find(sh=>sh.top+(sh.strips.length?kerf:0)+w<=U.h);
      if(!s&&!best){s={strips:[],top:0};sheets.push(s);}
      if(s){const y=s.top+(s.strips.length?kerf:0);const st={y,h:w,used:0,items:[]};s.strips.push(st);s.top=y+w;best={s,st};}
    }
    const st=best.st,x=st.used?st.used+kerf:0;
    st.items.push({x,l,w,rot,it});st.used=x+l;
  }
  return sheets.map(s=>{
    const out={placed:[],free:[],cuts:0};
    const box=(x,y,w,h)=>cross?{x:S.x0+y,y:S.y0+x,w:h,h:w}:{x:S.x0+x,y:S.y0+y,w,h};
    s.strips.forEach(st=>{
      for(const p of st.items){
        const r=box(p.x,st.y,p.l,p.w);
        out.placed.push({...r,rot:p.rot,pi:p.it.pi,l:p.it.fl,pw0:p.it.fw,a:p.it.a,it:p.it});
        if(p.w<st.h){out.cuts++;if(st.h-p.w-kerf>0)out.free.push(box(p.x,st.y+p.w+kerf,p.l,st.h-p.w-kerf));}
      }
      const rest=U.w-st.used;
      out.cuts+=st.items.length-(rest>0?0:1);
      if(rest-kerf>0)out.free.push(box(st.used+kerf,st.y,rest-kerf,st.h));
    });
    const rest=U.h-s.top;
    out.cuts+=s.strips.length-(rest>0?0:1);
    if(rest-kerf>0)out.free.push(box(0,s.top+kerf,U.w,rest-kerf));
    return out;
  });
}
// 같은 부재 여러 개를 톱날 두께만 띄워 한 줄로 붙인 묶음으로 만들어, 한 덩어리로 배치함
function makeBlocks(items,S,kerf,alongL){
  const out=[];
  for(let i=0;i<items.length;){
    let j=i;while(j<items.length&&items[j].pi===items[i].pi)j++;
    const it=items[i],size=n=>alongL?[n*it.l+(n-1)*kerf,it.w]:[it.l,n*it.w+(n-1)*kerf];
    const fits=([l,w])=>(l<=S.uw&&w<=S.uh)||(!it.grain&&w<=S.uw&&l<=S.uh);
    for(let left=j-i;left>0;){
      let n=left;while(n>1&&!fits(size(n)))n--;
      if(n===1)out.push(it);
      else{
        const [l,w]=size(n),members=Array.from({length:n},(_,k)=>alongL?[k*(it.l+kerf),0]:[0,k*(it.w+kerf)]);
        out.push({...it,l,w,members,ml:it.l,mw:it.w});
      }
      left-=n;
    }
    i=j;
  }
  return out;
}
function expandBlocks(sheets){
  for(const s of sheets){
    const out=[];
    for(const p of s.placed){
      const it=p.it;
      if(!it.members){out.push(p);continue;}
      s.cuts+=it.members.length-1;
      for(const [ox,oy] of it.members)out.push(p.rot?{...p,x:p.x+oy,y:p.y+ox,w:it.mw,h:it.ml}:{...p,x:p.x+ox,y:p.y+oy,w:it.ml,h:it.mw});
    }
    s.placed=out;
  }
  return sheets;
}
// 같은 부재가 맞닿아 한 무더기를 이루면 1로 셈. 작을수록 같은 부재가 모여 있음
function clusters(sheets,kerf){
  let total=0;
  for(const s of sheets){
    const P=s.placed,root=P.map((_,i)=>i),find=i=>root[i]===i?i:(root[i]=find(root[i]));
    for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){
      const a=P[i],b=P[j];if(a.pi!==b.pi)continue;
      const gx=Math.max(b.x-(a.x+a.w),a.x-(b.x+b.w)),gy=Math.max(b.y-(a.y+a.h),a.y-(b.y+b.h));
      if((gx<=kerf+.01&&gy<0)||(gy<=kerf+.01&&gx<0))root[find(i)]=find(j);
    }
    total+=P.filter((_,i)=>find(i)===i).length;
  }
  return total;
}
function mergeFree(free){
  let merged=true;
  while(merged){
    merged=false;
    outer:for(let i=0;i<free.length;i++)for(let j=0;j<free.length;j++){
      if(i===j)continue;const a=free[i],b=free[j];
      if(a.x===b.x&&a.w===b.w&&a.y+a.h===b.y){a.h+=b.h;free.splice(j,1);merged=true;break outer;}
      if(a.y===b.y&&a.h===b.h&&a.x+a.w===b.x){a.w+=b.w;free.splice(j,1);merged=true;break outer;}
    }
  }
  return free;
}
const ORDERS=[
  (a,b)=>b.l*b.w-a.l*a.w,
  (a,b)=>Math.max(b.l,b.w)-Math.max(a.l,a.w)||Math.min(b.l,b.w)-Math.min(a.l,a.w),
  (a,b)=>b.l-a.l||b.w-a.w,
  (a,b)=>b.w-a.w||b.l-a.l,
  (a,b)=>b.l+b.w-a.l-a.w,
  (a,b)=>Math.min(b.l,b.w)-Math.min(a.l,a.w)||Math.max(b.l,b.w)-Math.max(a.l,a.w),
];
// 쓸 만한 자투리(짧은 변 OFFCUT_MIN 이상)들. 맞닿은 조각은 합쳐서 봄
function usableFree(s){return mergeFree(s.free.map(r=>({...r}))).filter(f=>Math.min(f.w,f.h)>=OFFCUT_MIN);}
// 가장 큰 자투리 한 조각의 넓이
function largestOffcut(sheets){let m=0;for(const s of sheets)for(const f of usableFree(s))m=Math.max(m,f.w*f.h);return m;}
// 쓸 만한 자투리의 넓이 제곱 합. 자투리가 크게 한 덩어리로 모일수록 큼
// 짧은 변이 가장 긴 자투리(정사각에 가까운 넓은 판)
function widestOffcut(sheets){let b=null;for(const s of sheets)for(const f of usableFree(s))if(!b||Math.min(f.w,f.h)>Math.min(b.w,b.h)||(Math.min(f.w,f.h)===Math.min(b.w,b.h)&&f.w*f.h>b.w*b.h))b=f;return b;}
function offcutScore(sheets){let t=0;for(const s of sheets)for(const f of usableFree(s))t+=(f.w*f.h/1e6)**2;return t;}
const better=(key,bestKey)=>{
  if(!bestKey)return true;
  for(let k=0;k<key.length;k++){if(key[k]<bestKey[k]-1e-9)return true;if(key[k]>bestKey[k]+1e-9)return false;}
  return false;
};
// 마지막 원판의 부재를 원판 한쪽(길이 또는 폭 방향)으로 최대한 몰아 넣고, 남은 쪽을 통째로 한 장의 자투리로 남김.
// 들어가는 가장 짧은 길이를 반씩 좁혀 가며 찾음
function compactLast(sheets,S,kerf){
  const last=sheets[sheets.length-1],raw=[];
  // 묶음은 풀어서 낱개로 되돌린 뒤, 좁힌 원판 크기에 맞춰 다시 묶음
  for(const it of new Set(last.placed.map(p=>p.it))){
    if(!it.members){raw.push(it);continue;}
    const {members,ml,mw,...one}=it;for(let k=0;k<members.length;k++)raw.push({...one,l:ml,w:mw});
  }
  raw.sort((a,b)=>a.pi-b.pi);
  const fitsAll=S2=>raw.every(it=>(it.l<=S2.uw&&it.w<=S2.uh)||(!it.grain&&it.w<=S2.uw&&it.l<=S2.uh));
  const tryIn=S2=>{
    if(!fitsAll(S2))return null;
    let b=null,bk=null;
    for(const set of [raw,makeBlocks(raw,S2,kerf,false),makeBlocks(raw,S2,kerf,true)])for(const order of ORDERS){
      const sorted=[...set].sort(order),runs=[];
      for(let split=0;split<5;split++)for(const fit of [0,3])runs.push(()=>packOnce(sorted,S2,kerf,split,fit));
      for(const cross of [false,true])for(const la of [false,true])runs.push(()=>packStrips(sorted,S2,kerf,cross,la));
      for(const run of runs){const r=run();if(r.length!==1)continue;expandBlocks(r);const k=[clusters(r,kerf),r[0].cuts];if(better(k,bk)){b=r[0];bk=k;}}
    }
    return b;
  };
  const out=[];
  for(const along of [true,false]){
    const full=along?S.uw:S.uh,lim=v=>along?{...S,uw:v}:{...S,uh:v};
    let found=tryIn(lim(full));if(!found)continue;
    let lo=0,hi=full;
    while(hi-lo>1){const mid=Math.floor((lo+hi)/2),r=tryIn(lim(mid));if(r){hi=mid;found=r;}else lo=mid;}
    const rest=full-hi-kerf;
    if(rest>0){found.free.push(along?{x:S.x0+hi+kerf,y:S.y0,w:rest,h:S.uh}:{x:S.x0,y:S.y0+hi+kerf,w:S.uw,h:rest});found.cuts++;}
    out.push([...sheets.slice(0,-1),found]);
  }
  return out;
}
// 두 가지 배치를 함께 찾음
// material = 원판 수 → 짧은 변이 가장 긴 자투리(20mm 단위, 정사각에 가깝게) → 그 자투리 넓이(2% 단위) → 자투리가 덜 쪼개진 쪽 → 같은 부재 모음 → 재단 횟수
//            (예전 「자재 효율」과 「자투리 효율 · 정사각」을 합친 것)
// offcut   = 원판 수 → 가장 큰 자투리(원판 넓이의 2% 단위) → 같은 부재 모음 → 재단 횟수
function pack(items,S,kerf){
  const area=S.L*S.W,big=items.length>400;
  const best={material:null,offcut:null},keys={material:null,offcut:null};
  const offKey=(sheets,cl,cuts)=>[sheets.length,-Math.round(largestOffcut(sheets)/(area*.02)),cl,cuts,-offcutScore(sheets)];
  const sqKey=(sheets,cl,cuts)=>{const f=widestOffcut(sheets);return [sheets.length,-Math.round((f?Math.min(f.w,f.h):0)/20),-Math.round((f?f.w*f.h:0)/(area*.02)),-Math.round(offcutScore(sheets)*100),cl,cuts];};
  const sets=big?[items]:[items,makeBlocks(items,S,kerf,false),makeBlocks(items,S,kerf,true)];
  for(const set of sets)for(const order of big?ORDERS.slice(0,2):ORDERS){
    const sorted=[...set].sort(order),runs=[];
    for(let split=0;split<5;split++)for(const fit of big?[0,3]:[0,1,2,3])runs.push(()=>packOnce(sorted,S,kerf,split,fit));
    for(const cross of [false,true])for(const longAlong of [false,true])runs.push(()=>packStrips(sorted,S,kerf,cross,longAlong));
    for(const run of runs){
      const sheets=expandBlocks(run());
      if(keys.material&&sheets.length>keys.material[0]&&sheets.length>keys.offcut[0])continue;
      const cuts=sheets.reduce((t,s)=>t+s.cuts,0);
      const cl=big?0:clusters(sheets,kerf);
      const ko=offKey(sheets,cl,cuts);
      if(better(ko,keys.offcut)){best.offcut=sheets;keys.offcut=ko;}
      const ks=sqKey(sheets,cl,cuts);
      if(better(ks,keys.material)){best.material=sheets;keys.material=ks;}
    }
  }
  if(!big)for(const src of new Set([best.offcut,best.material]))for(const sheets of compactLast(src,S,kerf)){
    const cl=clusters(sheets,kerf),cuts=sheets.reduce((t,s)=>t+s.cuts,0);
    const ko=offKey(sheets,cl,cuts);
    if(better(ko,keys.offcut)){best.offcut=sheets;keys.offcut=ko;}
    const ks=sqKey(sheets,cl,cuts);
    if(better(ks,keys.material)){best.material=sheets;keys.material=ks;}
  }
  for(const m in best)best[m].forEach(s=>mergeFree(s.free));
  return best;
}

function compute(){
  const L=num($('sheet-l').value),W=num($('sheet-w').value),kerf=Math.max(0,num($('kerf').value)),trim=Math.max(0,num($('trim').value));
  const S={L,W,x0:trim,y0:trim,uw:L-2*trim,uh:W-2*trim};
  const res={S,kerf,trim,sheets:[],tooBig:[],count:0,capped:false,error:''};
  if(!(L>0&&W>0)){res.error='원판 길이와 너비를 넣어 주세요.';return res;}
  if(S.uw<=0||S.uh<=0){res.error='가장자리 여유 너비가 원판보다 큽니다.';return res;}
  const items=[],same=$('rough-same').checked,rough=Math.max(0,num($('rough').value));
  parts.forEach((p,pi)=>{
    const fl=num(p.l),fw=num(p.w),q=Math.max(0,Math.floor(num(p.qty)))*sets();
    if(fl<=0||fw<=0||q<=0)return;
    const a=same?rough:Math.max(0,num(p.rough,DEFAULTS.rough)),l=fl+a,w=fw+a;
    if(a>0)res.rough=true;
    const fits=(l<=S.uw&&w<=S.uh)||(!p.grain&&w<=S.uw&&l<=S.uh);
    if(!fits){res.tooBig.push(pi);return;}
    for(let k=0;k<q;k++){if(items.length>=MAX_ITEMS){res.capped=true;break;}items.push({pi,l,w,fl,fw,a,grain:!!p.grain});}
  });
  res.count=items.length;
  if(items.length){res.alt=pack(items,S,kerf);res.sheets=res.alt[mode];}
  return res;
}

function svgEl(tag,attrs,parent,text){
  const e=document.createElementNS(NS,tag);
  for(const k in attrs)e.setAttribute(k,attrs[k]);
  if(text!=null)e.textContent=text;
  if(parent)parent.append(e);
  return e;
}
const textW=(str,size)=>[...str].reduce((t,ch)=>t+(/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(ch)?1:.6),0)*size;
function label(g,cx,cy,w,h,lines,base,fill){
  const vertical=h>w*1.6;
  const bw=vertical?h:w,bh=vertical?w:h;
  const two=Math.min(base,bh/3,...lines.map(t=>bw*.88/textW(t,1)));
  const one=lines.join(' '),single=Math.min(base,bh*.62,bw*.88/textW(one,1));
  const size=Math.max(two,single);
  if(size<base*.28)return;
  const t=svgEl('text',{x:cx,y:cy,'text-anchor':'middle','dominant-baseline':'central','font-size':size.toFixed(1),fill},g);
  if(vertical)t.setAttribute('transform',`rotate(-90 ${cx} ${cy})`);
  if(two>=single){
    svgEl('tspan',{x:cx,dy:(-size*.6).toFixed(1),'font-weight':'700'},t,lines[0]);
    svgEl('tspan',{x:cx,dy:(size*1.2).toFixed(1)},t,lines[1]);
  }else t.textContent=one;
}
function offcuts(s){return s.free.filter(f=>Math.min(f.w,f.h)>=OFFCUT_MIN).sort((a,b)=>b.w*b.h-a.w*a.h);}
function rng(seed){return()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
// 결 방향(가로)으로 흐르는 나뭇결. 부재를 반투명하게 칠해 뒤로 비치게 함
function drawGrain(svg,L,W,seed){
  const r=rng(seed*7919+13),g=svgEl('g',{fill:'none',stroke:'#7c4a1e','stroke-linecap':'round'},svg);
  const gap=W/48,step=L/60;
  for(let y0=-gap;y0<W+gap;y0+=gap*(.55+r()*.9)){
    const a1=gap*(.25+r()*.5),l1=L/(1.2+r()*2),p1=r()*6.3,a2=gap*r()*.35,l2=L/(5+r()*6),p2=r()*6.3;
    let d='';
    for(let x=0;x<=L+step/2;x+=step){const y=y0+a1*Math.sin(x/l1*6.283+p1)+a2*Math.sin(x/l2*6.283+p2);d+=(x?'L':'M')+x.toFixed(0)+' '+y.toFixed(1);}
    svgEl('path',{d,'stroke-width':(1+r()*2.4).toFixed(1),opacity:(.34+r()*.32).toFixed(2)},g);
  }
  return g;
}
function drawSheet(s,res,seed=0){
  const {L,W,trim}=res.S,fs=Math.max(L,W)/55,pad=fs*2.4;
  const svg=svgEl('svg',{viewBox:`${-pad} ${-pad} ${L+pad*1.4} ${W+pad*1.4}`,role:'img','aria-label':'원판 재단 배치도'});
  const clip=`sheet-clip-${seed}`;
  svgEl('clipPath',{id:clip},svgEl('defs',{},svg)).append(svgEl('rect',{x:0,y:0,width:L,height:W}));
  svgEl('rect',{x:0,y:0,width:L,height:W,fill:'#f3e4c8'},svg);
  drawGrain(svg,L,W,seed).setAttribute('clip-path',`url(#${clip})`);
  svgEl('rect',{x:0,y:0,width:L,height:W,fill:'none',stroke:'#92400e','stroke-width':fs*.12},svg);
  if(trim>0)svgEl('rect',{x:trim,y:trim,width:L-2*trim,height:W-2*trim,fill:'none',stroke:'#92400e','stroke-width':fs*.06,'stroke-dasharray':`${fs*.4} ${fs*.3}`},svg);
  for(const f of offcuts(s)){
    svgEl('rect',{x:f.x,y:f.y,width:f.w,height:f.h,fill:'#fffaf0','fill-opacity':.5,stroke:'#a8a29e','stroke-width':fs*.05,'stroke-dasharray':`${fs*.3} ${fs*.25}`},svg);
    label(svg,f.x+f.w/2,f.y+f.h/2,f.w,f.h,['자투리',`${fmt(f.w)}×${fmt(f.h)}`],fs*.8,'#a8a29e');
  }
  s.placed.forEach(p=>{
    const [bg,fg]=color(p.pi),name=parts[p.pi]?.name||`부재 ${p.pi+1}`;
    svgEl('rect',{x:p.x,y:p.y,width:p.w,height:p.h,fill:bg,'fill-opacity':.6,stroke:fg,'stroke-width':fs*.08},svg);
    label(svg,p.x+p.w/2,p.y+p.h/2,p.w,p.h,[`${p.pi+1}. ${name}`,`${p.a?`${fmt(p.l+p.a)}×${fmt(p.pw0+p.a)} (정재단 ${fmt(p.l)}×${fmt(p.pw0)})`:`${fmt(p.l)}×${fmt(p.pw0)}`}${p.rot?' ↻':''}`],fs,fg);
  });
  const dim='#475569';
  svgEl('line',{x1:0,y1:-pad*.45,x2:L,y2:-pad*.45,stroke:dim,'stroke-width':fs*.05},svg);
  svgEl('text',{x:L/2,y:-pad*.62,'text-anchor':'middle','font-size':fs*.85,fill:dim},svg,`${fmt(L)}`);
  svgEl('text',{x:0,y:-pad*.62,'font-size':fs*.75,fill:'#92400e'},svg,'결 방향 →');
  svgEl('line',{x1:-pad*.45,y1:0,x2:-pad*.45,y2:W,stroke:dim,'stroke-width':fs*.05},svg);
  svgEl('text',{x:-pad*.62,y:W/2,'text-anchor':'middle','font-size':fs*.85,fill:dim,transform:`rotate(-90 ${-pad*.62} ${W/2})`},svg,`${fmt(W)}`);
  return svg;
}

function render(res=compute()){
  last=res;if(res.alt)res.sheets=res.alt[mode];
  const sum=$('summary'),box=$('sheets');sum.textContent='';box.textContent='';
  const types=parts.filter(p=>num(p.qty)>0).length;
  const one=parts.reduce((t,p)=>t+Math.max(0,Math.floor(num(p.qty))),0),ns=sets();
  $('part-count').textContent=ns>1?`${types}종 · ${one}개 × ${ns}세트 = ${one*ns}개`:`${types}종 · ${one}개`;
  document.querySelectorAll('.part').forEach((el,i)=>{const w=el.querySelector('.part-warn'),bad=res.tooBig.includes(i);w.hidden=!bad;w.textContent=bad?(parts[i].grain?'원판보다 큼 (결 고정)':'원판보다 큼'):'';});
  const alerts=[];
  if(res.error)alerts.push(res.error);
  if(res.tooBig.length)alerts.push(`원판에 들어가지 않는 부재: ${res.tooBig.map(i=>`${i+1}. ${parts[i].name||'이름 없음'}`).join(', ')}`);
  if(res.capped)alerts.push(`부재가 너무 많아 앞의 ${MAX_ITEMS}개까지만 계산했습니다.`);
  const {L,W}=res.S,area=L*W,n=res.sheets.length;
  const used=res.sheets.reduce((t,s)=>t+s.placed.reduce((a,p)=>a+p.w*p.h,0),0);
  if(n){
    const m=document.createElement('div');m.className='metrics';
    const metric=(cls,t,v,u)=>`<div class="metric ${cls}"><small>${t}</small><strong>${v}<em>${u}</em></strong></div>`;
    m.innerHTML=metric('orange','필요한 원판',n,'장')+metric('','사용률',(used/(area*n)*100).toFixed(1),'%')+metric('green','재단 횟수',res.sheets.reduce((t,s)=>t+s.cuts,0),'회')+metric('purple','남는 면적',((area*n-used)/1e6).toFixed(2),'m²');
    sum.append(m);
  }else if(!alerts.length)alerts.push('부재의 길이·너비·수량를 넣으면 배치를 계산합니다.');
  if(n){
    const same=$('rough-same').checked,rough=Math.max(0,num($('rough').value)),rows=[];
    let tq=0,tq1=0;
    parts.forEach((p,pi)=>{
      const fl=num(p.l),fw=num(p.w),q=Math.max(0,Math.floor(num(p.qty)));
      if(fl<=0||fw<=0||q<=0||res.tooBig.includes(pi))return;
      const a=same?rough:Math.max(0,num(p.rough,DEFAULTS.rough)),ns=sets();tq+=q*ns;tq1+=q;
      rows.push(`<tr style="--swatch:${color(pi)[1]}"><td class="cl-name"><i></i>${pi+1}. ${(p.name||'이름 없음').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</td><td class="num">${fmt(fl)} × ${fmt(fw)} <small class="cl-ratio">(${ratio(fl,fw)})</small></td><td class="num cl-qty">${q}</td><td class="num cl-set"><small class="cl-sets">×${ns}세트 =</small> <b>${q*ns}</b></td><td class="num">${a?'+'+fmt(a):'—'}</td><td class="num cl-raw">${fmt(fl+a)} × ${fmt(fw+a)}</td></tr>`);
    });
    const t=document.createElement('div');t.className='cutlist';
    t.innerHTML=`<div class="cutlist-head"><strong>재단 목록</strong><span>원판 <span class="num">${fmt(L)} × ${fmt(W)}</span> · 두께 <span class="num">${fmt(Math.max(0,num($('thick').value)))}</span>T · 톱날 <span class="num">${fmt(res.kerf)}</span>mm${res.trim?` · 가장자리 여유 <span class="num">${fmt(res.trim)}</span>mm`:''}</span></div>`
      +`<table><thead><tr><th>부재</th><th>정재단 치수 <small class="cl-ratio">(비율)</small></th><th>수량</th><th>세트</th><th>가재단 여유</th><th>가재단 치수</th></tr></thead><tbody>${rows.join('')}</tbody><tfoot><tr><td colspan="2">합계</td><td class="num cl-qty">${tq1}</td><td class="num cl-set"><small class="cl-sets">×${sets()}세트 =</small> <b>${tq}</b></td><td colspan="2"></td></tr></tfoot></table>`;
    sum.append(t);
    if(res.rough){const nt=document.createElement('p');nt.className='note';nt.textContent='가재단 여유를 길이·너비에 더한 가재단 치수로 배치했습니다. 배치도에는 가재단 치수와 (정재단 치수)를 함께 적었습니다.';sum.append(nt);}
  }
  alerts.forEach(t=>{const a=document.createElement('div');a.className='alert';a.textContent=t;sum.append(a);});
  const sig=s=>s.placed.map(p=>[p.x,p.y,p.w,p.h,p.pi].join(',')).join(';');
  for(let i=0;i<n;){
    let j=i+1;while(j<n&&sig(res.sheets[j])===sig(res.sheets[i]))j++;
    const s=res.sheets[i],u=s.placed.reduce((a,p)=>a+p.w*p.h,0)/area*100,same=j-i;
    const card=document.createElement('div');card.className='sheet';
    const title=same>1?`원판 <span class="num">${i+1}–${j}</span> · 같은 배치 <span class="num">${same}</span>장`:`원판 <span class="num">${i+1}</span>`;
    card.innerHTML=`<div class="sheet-head"><strong>${title}</strong><span>부재 <span class="num">${s.placed.length}</span>개 · 재단 <span class="num">${s.cuts}</span>회 · 사용률 <span class="num">${u.toFixed(1)}%</span></span></div>`;
    card.append(drawSheet(s,res,i));
    const oc=offcuts(s).slice(0,4);
    if(oc.length){const o=document.createElement('div');o.className='offcuts';o.innerHTML='쓸 만한 자투리: '+oc.map(f=>`<b>${fmt(f.w)} × ${fmt(f.h)}</b>`).join(' · ');card.append(o);}
    box.append(card);i=j;
  }
  renderModes(res);
}
const sheetsSig=sh=>sh.map(s=>s.placed.map(p=>[p.x,p.y,p.w,p.h,p.pi].join(',')).join(';')+'/'+offcuts(s).map(f=>[f.x,f.y,f.w,f.h].join(',')).join(';')).join('|');
const MODE_NOTE={
  material:'자재 효율: 원판을 가장 적게 쓰고, 남는 판재는 짧은 변이 가장 길게(정사각에 가깝게) 남깁니다. 길쭉한 띠보다 다시 쓰기 좋은 넓은 판이 남습니다.',
  offcut:'자투리 효율: 원판 수는 같게 두고, 남는 판재 한 조각의 넓이가 가장 크게 남는 배치입니다. 원판 한쪽 끝을 길게 비우는 띠 모양이 되기 쉽습니다.',
};
function renderModes(res){
  const bar=$('layout-modes'),note=$('mode-note');
  bar.hidden=!res.alt;note.textContent='';if(!res.alt)return;
  const area=res.S.L*res.S.W,sig={};
  for(const m in MODES)sig[m]=sheetsSig(res.alt[m]);
  bar.querySelectorAll('[data-mode]').forEach(b=>{
    const m=b.dataset.mode,sh=res.alt[m],on=m===mode;
    const used=sh.reduce((t,s)=>t+s.placed.reduce((a,p)=>a+p.w*p.h,0),0);
    const oc=m==='material'?widestOffcut(sh):sh.flatMap(offcuts).sort((a,c)=>c.w*c.h-a.w*a.h)[0];
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
    const ocTxt=oc?`${m==='material'?'가장 넓은':'가장 큰'} 자투리 <span class="num">${fmt(oc.w)} × ${fmt(oc.h)}</span>`:'쓸 만한 자투리 없음';
    b.querySelector('small').innerHTML=m==='material'
      ?`원판 <span class="num">${sh.length}</span>장 · 사용률 <span class="num">${(used/(area*sh.length)*100).toFixed(1)}%</span> · ${ocTxt}`
      :ocTxt;
  });
  const same=Object.keys(MODES).filter(m=>m!==mode&&sig[m]===sig[mode]).map(m=>`「${MODES[m]}」`);
  note.textContent=MODE_NOTE[mode]+(same.length?` 이 부재 목록에서는 ${same.join('·')}와 배치가 같습니다.`:'');
}

/* 값이 바뀌면: 바뀐 숫자가 먼저 화면에 보이게(한 프레임 그린 뒤) 계산하고, 빠르게 연달아 바꾸면(150ms 안) 마지막 값으로 한 번만 계산.
   계산(배치 후보 여러 개)은 PC 60ms · 휴대폰 수백 ms라, 바로 돌리면 고른 값이 늦게 바뀌어 보임 */
let raf=0,timer=0,lastChange=0;
const run=()=>{timer=0;save();render();};
const update=()=>{const now=performance.now(),burst=now-lastChange<150;lastChange=now;cancelAnimationFrame(raf);clearTimeout(timer);
  raf=requestAnimationFrame(()=>{timer=setTimeout(run,burst?150:0);});};

function download(name,blob){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
const stamp=()=>{const d=new Date(),p=v=>String(v).padStart(2,'0');return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;};

function svgImage(svg,wpx){
  const vb=svg.viewBox.baseVal,hpx=Math.round(wpx*vb.height/vb.width);
  const c=svg.cloneNode(true);
  c.setAttribute('xmlns',NS);c.setAttribute('width',wpx);c.setAttribute('height',hpx);
  c.insertBefore(svgEl('style',{},null,"text{font-family:'GmarketSans','Apple SD Gothic Neo','Malgun Gothic',sans-serif}"),c.firstChild);
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)],{type:'image/svg+xml'}));
  return new Promise((ok,fail)=>{const img=new Image();img.onload=()=>{URL.revokeObjectURL(url);ok({img,hpx});};img.onerror=fail;img.src=url;});
}
async function savePng(){
  const cards=[...document.querySelectorAll('.sheet')];if(!cards.length)return;
  const wpx=1600,pad=40,head=44,gap=30,font="'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  const imgs=await Promise.all(cards.map(c=>svgImage(c.querySelector('svg'),wpx)));
  const metrics=document.querySelector('.metrics');
  const top=pad+50+(metrics?40:0);
  const cv=document.createElement('canvas');cv.width=wpx+pad*2;cv.height=top+imgs.reduce((t,i)=>t+head+i.hpx+gap,0)+pad;
  const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);
  g.fillStyle='#22242a';g.font=`700 30px ${font}`;g.fillText('자재 계산기 · 원판 재단 배치',pad,pad+30);
  if(metrics){g.font=`500 20px ${font}`;g.fillStyle='#475569';g.fillText([...metrics.querySelectorAll('.metric')].map(m=>`${m.querySelector('small').textContent} ${m.querySelector('strong').textContent}`).join('   ·   ')+`   ·   원판 ${$('sheet-l').value}×${$('sheet-w').value} · 두께 ${$('thick').value}T · 톱날 ${$('kerf').value}mm`,pad,pad+72);}
  let y=top;
  imgs.forEach(({img,hpx},i)=>{g.fillStyle='#22242a';g.font=`700 22px ${font}`;g.fillText(cards[i].querySelector('.sheet-head').innerText.replace(/\s*\n\s*/,'   '),pad,y+30);g.drawImage(img,pad,y+head,wpx,hpx);y+=head+hpx+gap;});
  cv.toBlob(b=>b&&download(`material-${stamp()}.png`,b),'image/png');
}

function saveDxf(){
  const res=last;if(!res||!res.sheets.length)return;
  const {L,W,trim}=res.S,fs=Math.max(L,W)/55,step=W+fs*6,n=v=>Math.round(v*1000)/1000,out=[];
  const line=(ly,x1,y1,x2,y2)=>out.push(0,'LINE',8,ly,10,n(x1),20,n(y1),30,0,11,n(x2),21,n(y2),31,0);
  const rect=(ly,x,y,w,h)=>{line(ly,x,y,x+w,y);line(ly,x+w,y,x+w,y+h);line(ly,x+w,y+h,x,y+h);line(ly,x,y+h,x,y);};
  const text=(ly,x,y,str,h,center=true)=>out.push(0,'TEXT',8,ly,10,n(x),20,n(y),30,0,40,n(h),1,str,...(center?[72,1,73,2,11,n(x),21,n(y),31,0]:[]));
  res.sheets.forEach((s,i)=>{
    const oy=-i*step,Y=(y,h=0)=>oy+W-y-h;
    rect('SHEET',0,Y(0,W),L,W);
    if(trim>0)rect('TRIM',trim,Y(trim,W-2*trim),L-2*trim,W-2*trim);
    const u=s.placed.reduce((a,p)=>a+p.w*p.h,0)/(L*W)*100;
    text('TITLE',0,Y(0)+fs*.8,`SHEET ${i+1}/${res.sheets.length}  ${fmt(L)}x${fmt(W)}  ${u.toFixed(1)}%`,fs,false);
    s.placed.forEach(p=>{
      rect('PART',p.x,Y(p.y,p.h),p.w,p.h);
      const str=`${p.pi+1}: ${p.a?`${fmt(p.l+p.a)}x${fmt(p.pw0+p.a)} (${fmt(p.l)}x${fmt(p.pw0)})`:`${fmt(p.l)}x${fmt(p.pw0)}`}${p.rot?' R':''}`,h=Math.min(fs,p.h*.4,p.w*.9/(str.length*.62));
      if(h>=fs*.25)text('LABEL',p.x+p.w/2,Y(p.y,p.h/2),str,h);
    });
    for(const f of offcuts(s)){
      rect('OFFCUT',f.x,Y(f.y,f.h),f.w,f.h);
      const str=`${fmt(f.w)}x${fmt(f.h)}`,h=Math.min(fs*.8,f.h*.4,f.w*.9/(str.length*.62));
      if(h>=fs*.25)text('OFFCUT',f.x+f.w/2,Y(f.y,f.h/2),str,h);
    }
  });
  const layers=[['SHEET',30],['TRIM',8],['PART',5],['LABEL',7],['OFFCUT',9],['TITLE',7]];
  const ymin=-(res.sheets.length-1)*step,ymax=W+fs*2;
  const head=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,9,'$EXTMIN',10,0,20,n(ymin),30,0,9,'$EXTMAX',10,n(L),20,n(ymax),30,0,0,'ENDSEC',
    0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,layers.length,...layers.flatMap(([nm,c])=>[0,'LAYER',2,nm,70,0,62,c,6,'CONTINUOUS']),0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES'];
  download(`material-${stamp()}.dxf`,new Blob([[...head,...out,0,'ENDSEC',0,'EOF'].join('\r\n')+'\r\n'],{type:'application/dxf'}));
}

// 원판 크기: 규격을 고르면 길이·폭 칸에 넣고, 「직접 입력」일 때만 칸을 보여 줌
function syncSheetSize(){
  const sel=$('sheet-size');
  if(!sel.value){sel.value=[...sel.options].some(o=>o.value===`${num($('sheet-l').value)}x${num($('sheet-w').value)}`)?`${num($('sheet-l').value)}x${num($('sheet-w').value)}`:'custom';}
  const custom=sel.value==='custom';
  $('sheet-custom').classList.toggle('hidden',!custom);
  if(!custom){const [l,w]=sel.value.split('x');$('sheet-l').value=l;$('sheet-w').value=w;}
}
load();syncSheetSize();renderParts();
$('sets').addEventListener('change',update);syncRough();render();
$('sheet-size').addEventListener('change',()=>{syncSheetSize();update();if($('sheet-size').value==='custom')$('sheet-l').focus();});
// 입력칸을 누르면 안의 값을 모두 선택해, 지우지 않고 바로 새 값을 칠 수 있게 함
let justFocused=null;
document.addEventListener('focusin',e=>{
  const t=e.target;if(!(t instanceof HTMLInputElement)||!/^(number|text)$/.test(t.type))return;
  justFocused=t;t.select();setTimeout(()=>{if(document.activeElement===t)t.select();},0);
});
document.addEventListener('mouseup',e=>{if(justFocused&&e.target===justFocused)e.preventDefault();justFocused=null;});
document.addEventListener('focusout',()=>{justFocused=null;});
INPUTS.forEach(k=>$(k).addEventListener('input',update));
$('rough-same').addEventListener('change',()=>{syncRough();update();});
$('parts').addEventListener('input',e=>{
  const inp=e.target.closest('[data-k]'),row=e.target.closest('.part');if(!inp||!row)return;
  const p=parts.find(x=>x.id===+row.dataset.id);if(!p)return;
  const k=inp.dataset.k;p[k]=inp.type==='checkbox'?inp.checked:inp.value;
  update();
});
$('parts').addEventListener('click',e=>{
  const sw=e.target.closest('.part-swap');
  if(sw){
    const row=sw.closest('.part'),p=parts.find(x=>x.id===+row.dataset.id);if(!p)return;
    [p.l,p.w]=[p.w,p.l];
    row.querySelector('[data-k=l]').value=p.l??'';row.querySelector('[data-k=w]').value=p.w??'';
    update();return;
  }
  const del=e.target.closest('.part-del');if(!del)return;
  const id=+del.closest('.part').dataset.id;parts=parts.filter(p=>p.id!==id);renderParts();update();
});
$('reset-parts').addEventListener('click',()=>{
  if(!confirm('부재 목록을 샘플 2개로 되돌릴까요? 지금 입력한 부재는 지워집니다.'))return;
  parts=SAMPLE.slice(0,2).map(p=>({...p,id:nextId++}));$('sets').value='1';renderParts();update();
});
$('add-part').addEventListener('click',()=>{
  parts.push({id:nextId++,name:`부재 ${parts.length+1}`,l:600,w:400,qty:1,grain:true,rough:DEFAULTS.rough});renderParts();update();
  const rows=$('parts').querySelectorAll('.part');rows[rows.length-1]?.querySelector('[data-k=l]')?.focus();
});
// 떠 있는 입력값 레이어: 「입력값」 버튼으로 열고 닫음. 버튼은 제목 줄 오른쪽 끝에 맞춤(스크롤하면 제목 줄과 함께 위에 붙음)
(()=>{
  const box=$('inputs'),btn=$('inputs-toggle'),bd=$('inputs-backdrop'),row=document.querySelector('.app-title-row');
  const mobile=()=>matchMedia('(max-width:767px)').matches;
  const set=open=>{box.dataset.collapsed=String(!open);btn.setAttribute('aria-expanded',String(open));bd.hidden=!(open&&mobile());};
  btn.addEventListener('click',()=>set(btn.getAttribute('aria-expanded')!=='true'));
  bd.addEventListener('click',()=>set(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.dataset.collapsed==='false')set(false);});
  const place=()=>{const b=row.getBoundingClientRect();box.style.setProperty('--inputs-top',`${Math.max(0,b.top+(b.height-btn.offsetHeight)/2)}px`);box.style.setProperty('--inputs-right',`${Math.max(0,document.documentElement.clientWidth-b.right)}px`);};
  addEventListener('scroll',place,{passive:true});addEventListener('resize',()=>{place();bd.hidden=!(box.dataset.collapsed==='false'&&mobile());});
  place();set(false);
})();
$('save-png').addEventListener('click',()=>savePng().catch(()=>alert('PNG 저장에 실패했습니다.')));
$('save-dxf').addEventListener('click',saveDxf);
$('save-print').addEventListener('click',()=>window.print());
/* 저장 · 공유: 링크를 짧게 — 설정을 짧은 배열 꼴로 줄이고(기본값은 빼고) deflate 압축 → base64url 로 ?d= 한 칸에.
   d 앞 글자: z = 압축, j = 압축 없음(브라우저가 CompressionStream을 못 쓸 때). 예전 ?s=(JSON 그대로) 링크도 계속 엶 */
(()=>{
  const toB64=bytes=>{let b='';for(let i=0;i<bytes.length;i+=8192)b+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
  const fromB64=str=>Uint8Array.from(atob(str.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const pipe=async(bytes,stream)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const canZip=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
  const n=v=>{const x=Number(v);return v!==''&&v!=null&&Number.isFinite(x)?x:v;};
  // 짧은 꼴: [부재들, 전역] — 부재 = [이름, 길이, 너비, 수량, 결고정(1/0), 가재단 여유] (끝의 기본값 1 · 15는 생략)
  const G={L:'sheet-l',W:'sheet-w',k:'kerf',t:'trim',T:'thick',r:'rough'};
  function pack(s){
    const P=s.parts.map(p=>{const a=[p.name??'',n(p.l),n(p.w),n(p.qty),p.grain===false?0:1,n(p.rough??DEFAULTS.rough)];
      if(a[5]===DEFAULTS.rough){a.pop();if(a[4]===1)a.pop();}return a;});
    const g={};const preset=/^\d+x\d+$/.test(s.sheetSize||'');
    for(const [k,id] of Object.entries(G)){if(preset&&(k==='L'||k==='W'))continue;if(n(s[id])!==DEFAULTS[id])g[k]=n(s[id]);}
    if(s.sheetSize&&s.sheetSize!=='2440x1220')g.s=s.sheetSize;
    if(s.sets>1)g.n=s.sets;if(s.mode&&s.mode!=='material')g.m=s.mode;if(s.roughSame===false)g.R=0;
    return Object.keys(g).length?[P,g]:[P];}
  function unpack([P,g={}]){
    const s={v:3,parts:(P||[]).map(a=>({name:String(a[0]??''),l:a[1],w:a[2],qty:a[3],grain:a[4]!==0,rough:a[5]??DEFAULTS.rough})),
      roughSame:g.R!==0,mode:g.m||'material',sheetSize:g.s||'2440x1220',sets:g.n||1};
    for(const [k,id] of Object.entries(G))s[id]=g[k]??DEFAULTS[id];
    if(/^\d+x\d+$/.test(s.sheetSize)){const [l,w]=s.sheetSize.split('x');s['sheet-l']=+l;s['sheet-w']=+w;}
    return s;}
  const capture=async()=>{const bytes=new TextEncoder().encode(JSON.stringify(pack(snapshot())));
    return new URLSearchParams({d:canZip?'z'+toB64(await pipe(bytes,new CompressionStream('deflate-raw'))):'j'+toB64(bytes)});};
  const apply=async q=>{let s;
    try{const d=q.get('d');
      if(d){const raw=fromB64(d.slice(1));const bytes=d[0]==='z'?await pipe(raw,new DecompressionStream('deflate-raw')):raw;s=unpack(JSON.parse(new TextDecoder().decode(bytes)));}
      else s=JSON.parse(new TextDecoder().decode(fromB64(q.get('s')||'')));// 예전 링크
    }catch{return true;}
    if(!s||!Array.isArray(s.parts))return true;
    nextId=1;$('sheet-size').value='';load(s);syncSheetSize();syncRough();renderParts();update();return false;};
    window.ShareHistory?.init({key:'woodlab.material.history.v1',capture,apply});
})();
$('layout-modes').addEventListener('click',e=>{
  const b=e.target.closest('[data-mode]');if(!b||b.dataset.mode===mode)return;
  mode=b.dataset.mode;save();if(last)render(last);
});
})();
