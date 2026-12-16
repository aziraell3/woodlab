/* 계산기 탭 — 계산기 페이지들 맨 위에서 서로 오가는 탭
 *
 * 맨 앞 「홈」 탭은 작업대 홈으로 갑니다. 계산기를 하나 늘리려면 아래 PAGES 에 한 줄만 더하고, 새 페이지 <main class="app"> 바로 아래에
 * <script src="js/calc-nav.js"></script> 를 넣습니다. 탭 모양은 이 파일이 스스로 그립니다.
 * (작업대 메뉴 「계산기」 묶음은 src/config/menu.ts 에 따로 한 줄 넣습니다.) */
(()=>{
'use strict';
const HOME={href:'../index.html',label:'홈',icon:'⌂',title:'작업대 홈으로'};
const PAGES=[
  {file:'dovetail.html',label:'주먹장',icon:'🪚'},
  {file:'material.html',label:'자재계산',icon:'🪵'},
];
const here=(location.pathname.split('/').pop()||'').toLowerCase();
const app=document.querySelector('.app');
if(!app)return;

const css=`.calc-nav{display:flex;gap:4px;margin:0 0 12px;padding:4px;background:#e4e6ea;border-radius:10px;overflow-x:auto;scrollbar-width:none}
.calc-nav::-webkit-scrollbar{display:none}
.calc-nav a{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 16px;border-radius:7px;color:#64748b;font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap}
.calc-nav a:hover{color:#1f2937;background:rgba(255,255,255,.55)}
.calc-nav a[aria-current=page]{background:white;color:#1f2937;font-weight:700;box-shadow:0 1px 4px #0002;cursor:default}
.calc-nav .ico{font-size:15px;line-height:1}
@media(max-width:480px){.calc-nav{margin-bottom:8px}.calc-nav a{height:32px;padding:0 12px;font-size:13px}}
@media print{.calc-nav{display:none!important}}`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);

const nav=document.createElement('nav');
nav.className='calc-nav';nav.setAttribute('aria-label','계산기');
const home=document.createElement('a');
home.href=HOME.href;home.title=HOME.title;home.className='home';
home.innerHTML=`<span class="ico" aria-hidden="true">${HOME.icon}</span>`;home.append(HOME.label);nav.append(home);
for(const p of PAGES){
  const a=document.createElement('a');
  a.href=p.file;
  a.innerHTML=`<span class="ico" aria-hidden="true">${p.icon}</span>`;
  a.append(p.label);
  if(p.file===here){a.setAttribute('aria-current','page');a.addEventListener('click',e=>e.preventDefault());}
  nav.append(a);
}
app.prepend(nav);
})();
