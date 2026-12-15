/* 옛 workbench/asset.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { Shell } from '../shell.js';

export const title = "내 자산";
export const sub = "우리 집 <b>순자산 한 숫자</b>와 1년 뒤 목표 — 사업 돈과 따로 봅니다. 숫자는 <b>가상(김목수네)</b>.";

/* ── 가상 자료 · 김목수네(12/8 기준) — 진짜 숫자 아님 ── */
  var DEF = {
    가진것: [
      { 이름: '생활비 통장', 누구: '나', 갈래: '통장', 값: 4200000 },
      { 이름: '비상금 적금', 누구: '배우자', 갈래: '통장', 값: 6000000 },
      { 이름: '주택청약', 누구: '나', 갈래: '저축', 값: 3200000 },
      { 이름: '연금저축', 누구: '나', 갈래: '연금', 값: 8400000 },
      { 이름: '전세 보증금', 누구: '공동', 갈래: '집', 값: 120000000 },
      { 이름: '승용차(지금 팔면)', 누구: '배우자', 갈래: '차', 값: 9000000 }
    ],
    빚: [
      { 이름: '전세자금대출', 누구: '나', 갈래: '대출', 값: 80000000 },
      { 이름: '카드값(다음 달 나갈 것)', 누구: '나', 갈래: '카드', 값: 1100000 },
      { 이름: '승용차 할부', 누구: '배우자', 갈래: '할부', 값: 3600000 }
    ],
    /* 달마다 마감한 순자산 — null = 그 달은 마감을 안 함 */
    추세: [['1월', 60100000], ['2월', 60800000], ['3월', 61200000], ['4월', null], ['5월', null], ['6월', 63300000], ['7월', 63600000], ['8월', 64400000], ['9월', 64600000], ['10월', 64700000], ['11월', 65100000]],
    한달: { 들어온: 4300000, 나간: 3700000 },
    지난달빚: 85120000,
    목표: { 언제: '2027년 12월', 순자산: 74000000 }
  };
  var KEY = 'mabeop.asset.v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || DEF; } catch (e) { return DEF; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function W(n) { return (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR'); }
  function man(n) { return (n < 0 ? '−' : '') + Math.abs(Math.round(n / 10000)).toLocaleString('ko-KR') + '만'; }
  function A(t) { return '<span class="amt">' + t + '</span>'; }
  function sum(a) { return a.reduce(function (t, x) { return t + (Number(x.값) || 0); }, 0); }

  function draw(app) {
    var d = load(), S = Shell, esc = S.esc;
    var have = sum(d.가진것), owe = sum(d.빚), net = have - owe;
    var last = null; for (var i = d.추세.length - 1; i >= 0; i--) if (d.추세[i][1] != null) { last = d.추세[i][1]; break; }
    var diff = last == null ? 0 : net - last, gaps = d.추세.filter(function (x) { return x[1] == null; }).length;
    var cash = d.한달.들어온 - d.한달.나간, debtDiff = owe - d.지난달빚;
    var start = d.추세[0][1], goalP = Math.max(0, Math.min(100, (net - start) / (d.목표.순자산 - start) * 100));
    var all = d.추세.concat([['12월', net]]), mx = Math.max.apply(null, all.map(function (x) { return x[1] || 0; })), mn = Math.min.apply(null, all.filter(function (x) { return x[1]; }).map(function (x) { return x[1]; })) * 0.97;
    function by(f) { var g = {}; d.가진것.forEach(function (x) { g[x[f]] = (g[x[f]] || 0) + x.값; }); d.빚.forEach(function (x) { g[x[f]] = (g[x[f]] || 0) - x.값; }); return g; }
    var who = by('누구');

    app.innerHTML =
      '<div class="privbar">🔒 <b>진짜 내 자산은 내 컴퓨터의 내 작업대에만 둡니다.</b> 웹(홈페이지)에 올리지 않고, 발표하지 않습니다. 이 화면은 <b>가상 숫자(김목수네)</b> 견본입니다. 오른쪽 아래 <b>가림 단추(B 키)</b>를 켜면 숫자가 모두 흐려집니다 — 남에게 화면을 보여 줄 때.</div>' +

      '<section class="card" id="now"><div class="ch"><h2>지금 볼 것 <small>순자산 한 숫자 — 「보여야 관리한다」</small></h2></div><div class="grid stats">' +
      S.stat('순자산(가진 것 − 빚)', A(man(net)), '원', '12월 마감', 'accent') +
      S.stat('지난 마감 대비', A((diff >= 0 ? '+' : '') + man(diff)), '원', '11월 ' + A(man(last)) + '원에서', diff < 0 ? 'warn' : '') +
      S.stat('1년 목표까지', A(Math.round(goalP)) , '%', d.목표.언제 + ' ' + A(man(d.목표.순자산)) + '원') +
      S.stat('마감 안 한 달', gaps, '달', gaps ? '자산이 줄어든 게 아니라 안 적은 달' : '빠짐없음', gaps ? 'warn' : '') +
      '</div><div class="goal"><i style="width:' + goalP + '%"></i></div>' +
      '<p class="hint">1월 ' + A(man(start)) + '원에서 시작 → 목표 ' + A(man(d.목표.순자산)) + '원. 한 달에 ' + A(man((d.목표.순자산 - net) / 12)) + '원씩 늘면 닿습니다.</p></section>' +

      '<section class="card" id="trend"><h2>순자산 추세 <small>달마다 마감한 숫자 · 빗금 = 마감 안 한 달</small></h2><div class="trend">' +
      all.map(function (x, i) { var v = x[1], h = v ? Math.max(6, (v - mn) / (mx - mn) * 100) : 100; return '<div class="' + (v == null ? 'gap' : i === all.length - 1 ? 'now' : '') + '" title="' + (v ? W(v) : '마감 안 함') + '"><i style="height:' + h + '%"></i>' + x[0] + '</div>'; }).join('') +
      '</div><p class="hint">4월 · 5월이 비어 있습니다. 6월에 갑자기 오른 것처럼 보이는 것은 <b>두 달 치가 한꺼번에 쌓인 것</b>입니다 — 마감이 끊기면 증감이 틀려집니다. 그래서 「매달 30분」입니다.</p></section>' +

      '<section class="card" id="three"><h2>세 숫자 신호등 <small>은행이 빌려주고 싶은 사람의 세 숫자 · 개인판</small></h2><div class="light">' +
      '<div class="' + (cash > 0 ? 'g' : 'r') + '"><b>① 한 달 들어온 돈 − 나간 돈</b><span>' + A((cash >= 0 ? '+' : '') + man(cash)) + '원</span><small>내 「영업현금」 — 마이너스면 빚으로 사는 달</small></div>' +
      '<div class="' + (debtDiff <= 0 ? 'g' : 'y') + '"><b>② 빚이 줄었나</b><span>' + A((debtDiff > 0 ? '+' : '') + man(debtDiff)) + '원</span><small>지난달 대비 · 줄면 초록</small></div>' +
      '<div class="' + (diff >= 0 ? 'g' : 'y') + '"><b>③ 순자산</b><span>' + A(man(net)) + '원</span><small>가진 것 − 빚 · 늘면 초록</small></div>' +
      '</div><p class="hint">사업 손익(「손익」 칸)과 같은 생각입니다 — 매출은 거짓말해도 현금흐름은 거짓말하지 않습니다. 카드론 · 단기 빚 · 이자가 늘면 노란불입니다.</p></section>' +

      '<section class="card" id="what"><h2>무엇으로 이루어져 있나 <small>가진 것 ' + A(W(have)) + ' · 빚 ' + A(W(owe)) + '</small></h2><div class="vg">' +
      '<div><h3 class="sub3">가진 것(자산)</h3><table class="num">' + d.가진것.map(function (x) { return '<tr><td>' + esc(x.이름) + ' <span class="chip">' + esc(x.갈래) + '</span></td><td>' + A(W(x.값)) + '</td></tr>'; }).join('') + '</table></div>' +
      '<div><h3 class="sub3">빚(부채)</h3><table class="num">' + d.빚.map(function (x) { return '<tr class="neg"><td>' + esc(x.이름) + ' <span class="chip">' + esc(x.갈래) + '</span></td><td>' + A(W(x.값)) + '</td></tr>'; }).join('') + '</table></div></div>' +
      '<p class="hint">집(전세 보증금)이 가진 것의 대부분이고, 그만큼 대출도 큽니다. <b>바로 쓸 수 있는 돈</b>(통장 · 적금)은 ' + A(man(d.가진것.filter(function (x) { return x.갈래 === '통장'; }).reduce(function (t, x) { return t + x.값; }, 0))) + '원뿐입니다 — 순자산이 커도 급할 때 쓸 돈은 따로 봅니다.</p></section>' +

      '<section class="card" id="who"><h2>누구 이름으로 있나 <small>순자산을 이름별로</small></h2><table class="num">' +
      Object.keys(who).map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + A(W(who[k])) + '</td></tr>'; }).join('') +
      '</table><p class="hint">대출 · 보증 · 증여 · 상속 때 「누구 것」이 중요해집니다. 세금 · 법은 세무사와 확인합니다.</p></section>' +

      '<section class="card" id="close"><h2>이번 달 마감 입력 <small>매달 30분 · 은행 앱(뱅크샐러드 등) 숫자를 옮겨 적기</small></h2>' +
      '<p class="hint">견본이라 이 브라우저에만 저장됩니다. 실제로는 은행 앱에서 엑셀로 내보내 내 작업대 폴더에 두고 클로드에게 「이번 달 마감해 줘」라고 합니다.</p>' +
      '<form id="closeForm"><table class="num">' +
      d.가진것.map(function (x, i) { return '<tr><td>' + esc(x.이름) + '</td><td><input class="amt" data-g="가진것" data-i="' + i + '" inputmode="numeric" value="' + x.값 + '"></td></tr>'; }).join('') +
      d.빚.map(function (x, i) { return '<tr class="neg"><td>' + esc(x.이름) + '</td><td><input class="amt" data-g="빚" data-i="' + i + '" inputmode="numeric" value="' + x.값 + '"></td></tr>'; }).join('') +
      '</table><div class="row"><button class="mini ghost" type="button" id="reset">처음 견본으로</button></div></form></section>' +

      '<section class="card warn" id="lock"><h2>🔒 지킬 선</h2><ul><li>진짜 자산 화면은 <b>내 컴퓨터에만</b>. 홈페이지 · 깃허브에 올리지 않습니다.</li><li>나중에 웹으로 올리려면 로그인 + 자물쇠(RLS)를 먼저 걸고, <b>로그아웃 뒤 안 보이는 것</b>을 눈으로 확인합니다(2기 반 통과선).</li><li>은행 비밀번호 · 공동인증서는 클로드 채팅에 넣지 않습니다.</li></ul></section>';
  }

export function mount(app) {
    draw(app);
    var btn = document.createElement('button'); btn.className = 'hidebtn'; btn.type = 'button';
    function paintBtn() { var on = app.classList.contains('hide'); btn.innerHTML = (on ? '🕶 가림 ON' : '👁 가림 OFF') + '<small>클릭 또는 B 키</small>'; }
    btn.onclick = function () { app.classList.toggle('hide'); paintBtn(); };
    app.appendChild(btn); paintBtn();
    document.addEventListener('keydown', function (e) { if ((e.key === 'b' || e.key === 'B') && !/INPUT|TEXTAREA/.test(e.target.tagName)) btn.onclick(); });
    app.addEventListener('change', function (e) {
      var t = e.target, g = t.getAttribute && t.getAttribute('data-g'); if (!g) return;
      var d = JSON.parse(JSON.stringify(load())); d[g][Number(t.getAttribute('data-i'))].값 = Number(String(t.value).replace(/[^0-9]/g, '')) || 0; save(d); draw(app);
    });
    app.addEventListener('click', function (e) { if (e.target.id === 'reset') { localStorage.removeItem(KEY); draw(app); } });
    var id = location.hash.slice(1), el = id && document.getElementById(id); if (el) el.scrollIntoView({ block: 'start' });
}
