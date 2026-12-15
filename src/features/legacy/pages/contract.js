/* 옛 workbench/contract.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { Shell } from '../shell.js';
import { HG } from '../link.js';

export const title = "계약서";
export const sub = "손님이 견적을 확정하면 계약서를 만들어 한집 앱으로 보냅니다 — 손님은 앱에서 읽고 서명합니다.";

export function mount(app) {
  var E = Shell.esc, msg = '';
  function stateOf(q) { var c = q.계약; return !c ? ['none', '계약서 없음'] : c.상태 === '초안' ? ['draft', '초안'] : c.상태 === '보냄' ? ['sent', '앱으로 보냄 · 서명 대기'] : ['signed', '서명 ✓']; }
  function draw() {
    var all = HG.quotes().filter(function (q) { return q.서명; });
    var id = location.hash.slice(1).split('/')[0], cur = all.filter(function (q) { return q.id === id; })[0] || all[0];
    var h = '<div class="flow"><span>제안서 + 견적서</span>→<span>손님 「계약 진행」(견적 확정)</span>→<b>계약서 만들기 · 보내기</b>→<span>손님이 한집 앱에서 서명</span>→<span>제작</span></div>';
    h += '<p style="font-size:13px;margin:0 0 10px">📘 수업 6회차 — 계약서 · <a href="../session6.html" target="_blank" rel="noopener">수업안내문 열기</a> · <a href="#" id="resetDemo">처음 모양으로 되돌리기</a></p>';
    if (!all.length) { app.innerHTML = h + '<div class="card">손님이 견적을 확정한 주문이 아직 없습니다. 홈페이지 견적 화면에서 「이 견적으로 계약 진행」을 누르면 여기에 생깁니다.</div>'; return; }
    h += '<div class="list">' + all.map(function (q) { var st = stateOf(q); return '<a href="#' + E(q.id) + '" class="' + (q.id === cur.id ? 'on' : '') + '"><span><b>' + E(q.손님) + '</b> · ' + E(q.동네 || '') + ' · ' + E(q.공사 || '') + '</span><span><span class="tag t-' + st[0] + '">' + st[1] + '</span> ' + HG.won(HG.total(q).합계) + '</span></a>'; }).join('') + '</div>';
    var c = cur.계약, ro = c && c.상태 !== '초안', 조건 = (c && c.조건) || HG.contractDefault(cur);
    h += '<div class="card"><h3 style="margin-top:0">' + E(cur.손님) + ' · ' + E(cur.공사 || '') + ' 계약서</h3>';
    if (c && c.상태 === '보냄') h += '<div class="lock">🔒 ' + E(c.보낸때) + '에 한집 앱으로 보냈습니다 — 손님이 서명할 때까지 그대로 잠겨 있습니다. 고치려면 「초안으로 되돌리기」 → 고친 뒤 다시 보냅니다.</div>';
    if (c && c.상태 === '서명') h += '<div class="lock" style="background:#eef8f1;border-color:#b9dcc4">✅ ' + E(c.서명.이름) + ' 님이 ' + E(c.서명.시각) + '에 한집 앱에서 서명했습니다. 이제 손님 앱에서 공정 · 고르기 · 요청 · 사진이 열립니다. 바뀌는 주문은 「견적」 칸에서 추가 견적으로.</div>';
    h += '<div class="row2"><div><label class="f">착공일(실제 작업 첫날)</label><input class="i" type="date" id="c1" value="' + E(조건.착공일) + '"' + (ro ? ' disabled' : '') + '></div><div><label class="f">완공일</label><input class="i" type="date" id="c2" value="' + E(조건.완공일) + '"' + (ro ? ' disabled' : '') + '></div></div>';
    h += '<label class="f">대금 — 언제 · 비율(합 100%). 금액은 확정한 견적 합계 ' + HG.won(HG.total(cur).합계) + '에서 저절로 나눕니다</label><table class="pay">' + 조건.지급.map(function (x, i) { return '<tr><td><input class="i" data-pw="' + i + '" value="' + E(x.때) + '"' + (ro ? ' disabled' : '') + '></td><td style="width:90px"><input class="i" data-pr="' + i + '" inputmode="numeric" value="' + E(x.비율) + '"' + (ro ? ' disabled' : '') + '></td><td style="width:20px">%</td>' + (ro ? '' : '<td style="width:40px"><button class="b sm" data-pdel="' + i + '">빼기</button></td>') + '</tr>'; }).join('') + '</table>' + (ro ? '' : '<button class="b sm" id="padd">+ 대금 한 줄(중도금)</button>');
    h += '<div class="row2"><div><label class="f">하자 무상 수리 기간</label><input class="i" id="c3" value="' + E(조건.하자) + '"' + (ro ? ' disabled' : '') + '></div><div><label class="f">특약(없으면 비워 둠)</label><input class="i" id="c4" value="' + E(조건.특약) + '" placeholder="예: 콘센트 이전은 전기 기사 몫(별도)"' + (ro ? ' disabled' : '') + '></div></div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
      (!ro ? '<button class="b" id="save">초안 저장</button><button class="b main" id="send">한집 앱으로 보내기 →</button>' : '') +
      (c && c.상태 === '보냄' ? '<button class="b" id="unsend">초안으로 되돌리기</button>' : '') +
      '<a class="b" href="../견본_마법_손님앱.html#' + E(cur.id) + '" target="_blank" rel="noopener">📱 손님 앱에서 보기 ↗</a></div><div class="msg" id="msg">' + E(msg) + '</div></div>';
    h += '<div class="card"><h3 style="margin-top:0">손님이 앱에서 보는 계약서(미리 보기)</h3><div class="paper">' + HG.contractView(Object.assign({}, cur, { 계약: Object.assign({}, c || {}, { 조건: 조건 }) })) + '</div></div>';
    app.innerHTML = h; msg = '';
  }
  function read(cur) {
    var c = (cur.계약 && cur.계약.조건) || HG.contractDefault(cur), pay = c.지급.map(function (x, i) { return { 때: document.querySelector('[data-pw="' + i + '"]').value.trim(), 비율: Number(document.querySelector('[data-pr="' + i + '"]').value) || 0 }; });
    return { 착공일: document.getElementById('c1').value, 완공일: document.getElementById('c2').value, 지급: pay, 하자: document.getElementById('c3').value.trim() || '1년', 특약: document.getElementById('c4').value.trim() };
  }
  function curQ() { var all = HG.quotes().filter(function (q) { return q.서명; }), id = location.hash.slice(1).split('/')[0]; return all.filter(function (q) { return q.id === id; })[0] || all[0]; }
  app.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return; var cur = curQ();
    if (t.id === 'resetDemo') { e.preventDefault(); HG.resetDemo(); setTimeout(draw, 300); return; }
    if (t.id === 'save') { var r = HG.saveContract(cur.id, read(cur)); msg = r.ok ? '초안을 저장했습니다.' : r.why; draw(); return; }
    if (t.id === 'send') { var bad = HG.contractOk(read(cur)); if (bad) { msg = bad; draw(); return; } var r1 = HG.saveContract(cur.id, read(cur)); if (!r1.ok) { msg = r1.why; draw(); return; }
      if (!confirm('이 계약서를 손님 한집 앱으로 보낼까요? 보낸 뒤에는 손님이 서명할 때까지 잠깁니다.')) return;
      HG.sendContract(cur.id).then(function (r2) { msg = r2.ok ? '보냈습니다 — 손님 한집 앱에 「계약서에 서명해 주세요」가 뜹니다.' : r2.why; draw(); }); return; }
    if (t.id === 'unsend') { HG.unsendContract(cur.id); msg = '초안으로 되돌렸습니다. 고친 뒤 다시 보내세요.'; draw(); return; }
    if (t.id === 'padd') { var c0 = read(cur); c0.지급.splice(c0.지급.length - 1, 0, { 때: '제작 중간(중도금)', 비율: 0 }); HG.saveContract(cur.id, c0); draw(); return; }
    if (t.getAttribute('data-pdel')) { var c2 = read(cur); if (c2.지급.length > 1) c2.지급.splice(+t.getAttribute('data-pdel'), 1); HG.saveContract(cur.id, c2); draw(); return; }
  });
  window.addEventListener('hashchange', draw);
  window.addEventListener('hg-ready', draw);
  draw();
}
