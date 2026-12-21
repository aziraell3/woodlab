/* 저장 · 공유 (주먹장 · 자재계산 공통)
   ShareHistory.init({key, capture, apply, autoName})
   - capture(): 지금 설정을 URLSearchParams로 (Promise도 됨 — 압축할 때)
   - apply(q): URLSearchParams를 화면에 적용. 모르는 값이 있었으면 true (Promise도 됨)
   - autoName(): 이름을 비워 두었을 때 기록에 쓸 이름
   화면: #share-name · #share-copy · #share-save · #share-url · #share-status · #share-history
   기록은 이 기기 localStorage에 최근 15개(목록은 접어 두고 「최근 기록」을 눌러 펼침)(같은 설정은 맨 위로 올리고 하나만) */
window.ShareHistory={init(o){
const $=id=>document.getElementById(id),MAX=15;
const nameEl=$('share-name'),urlEl=$('share-url'),status=$('share-status'),list=$('share-history');if(!nameEl||!list)return;
const read=()=>{try{const a=JSON.parse(localStorage.getItem(o.key)||'[]');return Array.isArray(a)?a:[];}catch{return [];}};
const write=a=>{try{localStorage.setItem(o.key,JSON.stringify(a.slice(0,MAX)));return true;}catch{return false;}};
const say=msg=>{status.textContent=msg;clearTimeout(say.t);say.t=setTimeout(()=>status.textContent='',5000);};
const link=q=>{const u=new URL(location.href);u.search=q.toString();u.hash='';return u.toString();};
const when=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};
async function remember(){const q=await o.capture();q.delete('name');const s=q.toString(),name=nameEl.value.trim()||o.autoName();
 const a=read().filter(x=>x.q!==s);a.unshift({name,q:s,at:Date.now()});const ok=write(a);draw();return {q,name,ok};}
function draw(){const a=read();list.replaceChildren();const c=$('share-count');if(c)c.textContent=a.length?`${a.length}`:'';
 if(!a.length){const li=document.createElement('li');li.className='share-empty';li.textContent='아직 저장한 설정이 없습니다.';list.append(li);return;}
 a.forEach((x,i)=>{const li=document.createElement('li'),b=document.createElement('button'),del=document.createElement('button'),nm=document.createElement('strong'),tm=document.createElement('small');
  b.type='button';b.className='share-load';nm.textContent=x.name;tm.textContent=when(x.at);b.append(nm,tm);b.title=`「${x.name}」 불러오기`;
  b.addEventListener('click',async()=>{await o.apply(new URLSearchParams(x.q));nameEl.value=x.name;say(`「${x.name}」 설정을 불러왔습니다.`);});
  del.type='button';del.className='share-del';del.textContent='×';del.setAttribute('aria-label',`「${x.name}」 기록 지우기`);
  del.addEventListener('click',()=>{const r=read();r.splice(i,1);write(r);draw();});
  li.append(b,del);list.append(li);});}
$('share-save').addEventListener('click',async()=>{const r=await remember();say(r.ok?`「${r.name}」을(를) 기록에 저장했습니다.`:'이 브라우저에서는 기록을 저장할 수 없습니다.');});
$('share-copy').addEventListener('click',async()=>{const r=await remember();if(nameEl.value.trim())r.q.set('name',nameEl.value.trim());const url=link(r.q);
 urlEl.value=url;urlEl.hidden=false;
 try{await navigator.clipboard.writeText(url);say('공유 링크를 복사했습니다. 붙여 넣어 보내세요.');}
 catch{urlEl.focus();urlEl.select();say('자동 복사가 안 되어 링크를 선택해 두었습니다. 복사해 주세요.');}});
urlEl.addEventListener('focus',()=>urlEl.select());
// 공유 링크로 들어오면 그 설정을 적용하고 주소는 깨끗하게(이후 값을 바꿔도 옛 주소가 남아 헷갈리지 않게)
const q0=new URLSearchParams(location.search);
if([...q0.keys()].length)(async()=>{const nm=q0.get('name');const odd=await o.apply(q0);if(nm)nameEl.value=nm;history.replaceState(null,'',location.pathname+location.hash);
 say(odd?'공유 링크의 설정을 불러왔습니다. (알 수 없는 값 일부는 건너뜀)':`공유 링크의 설정${nm?` 「${nm}」을(를)`:'을'} 불러왔습니다.`);})();
draw();}};
