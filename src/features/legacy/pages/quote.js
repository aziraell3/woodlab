/* 옛 workbench/quote.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { Shell } from '../shell.js';
import { HG } from '../link.js';

export const title = "견적";
export const sub = "문의 한 건을 공종별 줄로 쌓으면 재료비 · 노무비 · 운영비 · 사업이윤이 자동으로 계산되고, 고객에게 링크 하나로 보내 서명을 받습니다. 서명 뒤에는 원가를 관리합니다.";

export function mount(app) {
  var esc = Shell.esc, W = function (n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); };
  function opts(list, sel) { return list.map(function (k) { return '<option' + (k === sel ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join(''); }
  function newLine(kind, trade) {
    var l = { 공종: trade || '목공', 구분: kind, 이름: '', 단위: '식', 수량: 1, 단가: 0 };
    if (kind === '재료') { l.자재 = '원목'; l.매입가 = ''; l.이름 = ''; }
    if (kind === '노무') { l.직종 = '나(대표 목수)'; l.이름 = '나(대표 목수)'; l.일당 = HG.ROLES['나(대표 목수)']; l.인원 = 1; l.일 = 1; }
    if (kind === '경비') { l.이름 = '폐기물 처리'; }
    if (kind === '실비') { l.이름 = '용달 운반'; }
    return l;
  }

  /* 안내문 단추가 오는 곳 — 주소 끝 #견적아이디/calc · /send · /lock · /cost 로 그 부분을 비춘다 */
  function scene() {
    var m = /^#[A-Za-z0-9]+\/(calc|send|lock|cost)/.exec(location.hash); if (!m) return;
    var el = document.getElementById('sc-' + m[1]) || (m[1] === 'send' ? document.getElementById('sc-lock') : null) || (m[1] === 'calc' ? document.getElementById('sc-lines') : null); if (!el) return;
    el.classList.add('hl'); el.scrollIntoView({ block: 'start' });
    setTimeout(function () { el.classList.remove('hl'); }, 2600);
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'resetDemo') { e.preventDefault(); HG.resetDemo(); location.hash = ''; location.reload(); }
  });

  function lineRow(l, i, ro) {
    var d = ro ? ' disabled' : '', f = function (k) { return ' data-l="' + i + '" data-f="' + k + '"'; };
    var mid, qty, price;
    if (l.구분 === '재료') {
      mid = '<select' + f('자재') + d + '>' + opts(Object.keys(HG.LOSS), l.자재) + '</select><span class="sub">로스 ' + (HG.LOSS[l.자재] || 0) + '% + 운송 ' + HG.SHIP + '%</span>';
      qty = '<input inputmode="decimal"' + f('수량') + ' value="' + esc(l.수량) + '"' + d + '>';
      price = '<input inputmode="numeric" placeholder="매입가"' + f('매입가') + ' value="' + esc(l.매입가 == null ? '' : l.매입가) + '"' + d + '><span class="sub" id="u' + i + '">단가 ' + W(l.단가) + '</span>';
    } else if (l.구분 === '노무') {
      mid = '<select' + f('직종') + d + '>' + opts(Object.keys(HG.ROLES), l.직종) + '</select>';
      qty = '<div style="display:flex;gap:4px"><input inputmode="numeric" title="인원"' + f('인원') + ' value="' + esc(l.인원) + '"' + d + '><input inputmode="decimal" title="일"' + f('일') + ' value="' + esc(l.일) + '"' + d + '></div><span class="sub" id="q' + i + '">인원 × 일 = ' + W(l.수량) + '인·일</span>';
      price = '<input inputmode="numeric" placeholder="일당"' + f('일당') + ' value="' + esc(l.일당) + '"' + d + '><span class="sub">일당</span>';
    } else {
      mid = '<span class="sub">' + (l.구분 === '실비' ? '운영비 · 이윤 없이 그대로' : '그 일에 직접 드는 돈') + '</span>';
      qty = '<input inputmode="decimal"' + f('수량') + ' value="' + esc(l.수량) + '"' + d + '>';
      price = '<input inputmode="numeric"' + f('단가') + ' value="' + esc(l.단가) + '"' + d + '>';
    }
    return '<tr><td><select' + f('공종') + d + '>' + opts(HG.TRADES, l.공종) + '</select></td>' +
      '<td><select class="k-' + esc(l.구분) + '"' + f('구분') + d + '>' + opts(HG.KINDS, l.구분) + '</select></td>' +
      '<td><input' + f('이름') + ' value="' + esc(l.이름) + '" placeholder="항목"' + d + '></td>' +
      '<td>' + mid + '</td><td style="width:120px">' + qty + '</td>' +
      '<td style="width:70px"><input' + f('단위') + ' value="' + esc(l.구분 === '노무' ? '인·일' : l.단위) + '"' + (l.구분 === '노무' ? ' disabled' : d) + '></td>' +
      '<td style="width:130px">' + price + '</td><td class="n" id="a' + i + '">' + W(l.금액) + '</td>' +
      '<td>' + (ro ? '' : '<button class="b sm" data-rm="' + i + '" title="이 줄 지우기">✕</button>') + '</td></tr>';
  }

  function draw() {
    var list = HG.quotes(), cur = HG.quote(location.hash.slice(1).split('/')[0]) || list[0];
    if (!list.length || !cur) { app.innerHTML = '<div class="card">아직 견적이 없습니다. <a href="/inbox"><b>문의함</b></a>에서 문의 옆 「견적 만들기」를 누르십시오.</div>'; return; }
    var signed = !!cur.서명, sent = !signed && cur.상태 === '보냄', ro = signed || sent;
    var c = HG.build(cur);
    var tag = signed ? '<span class="tag done">수락 · 확정됨</span>' : '<span class="tag ' + (sent ? 'done' : 'ex') + '">' + esc(cur.상태) + '</span>';
    var h = '<div class="lesson">📘 이 화면은 <b>수업 5회차 ③ 견적 쌓기 · ⑤ 고객 확정(계약 진행) · ⑥ 수주</b>에서 만듭니다 → <a href="../session5.html#견적" target="_blank" rel="noopener"><b>수업안내문 열기</b></a> · 바오밥 작업대 「한집」 견적을 1인 목수용으로 줄인 견본입니다(<a href="#" id="resetDemo">처음 모양으로 되돌리기</a>)</div><div class="two"><div class="card ql" style="padding:0">' + list.map(function (q) {
      var s = HG.total(q);
      return '<a href="#' + esc(q.id) + '" class="' + (q.id === cur.id ? 'on' : '') + '"><span><b>' + esc(q.손님 || '손님') + '</b><br><small>' + esc(q.공사 || '') + ' · ' + esc(q.서명 ? '서명됨' : q.상태) + '</small></span><span>' + HG.won(s.합계) + '</span></a>';
    }).join('') + '</div>';
    h += '<div class="card" style="min-width:0"><h2 style="margin-top:0">' + esc(cur.손님 || '손님') + ' · ' + esc(cur.동네 || '') + ' · ' + esc(cur.공사 || '') + ' ' + tag + '</h2>';
    h += '<p class="note" style="margin:4px 0 4px">손님이 쓴 내용 — ' + esc(cur.내용 || '') + '<br><small>견적일 ' + esc(cur.견적일 || '') + ' · 유효 ' + esc(cur.유효 || '') + '까지(' + HG.VALID_DAYS + '일)</small></p>';
    h += '<div id="kpi"></div>';

    /* ① 줄 */
    h += '<div id="sc-calc"><h3 style="margin:14px 0 6px">① 공종별로 줄 쌓기 <small style="font-weight:400;color:#6b7280">— 재료는 매입가만, 노무는 일당 × 인원 × 일. 단가 · 금액은 화면이 계산합니다</small></h3>';
    h += '<div class="scroll" id="sc-lines"><table class="ln"><tr><th>공종</th><th>구분</th><th>항목</th><th>자재 종류 · 직종</th><th>수량(인원 · 일)</th><th>단위</th><th>매입가 · 단가</th><th class="n">금액</th><th></th></tr>';
    cur.줄.forEach(function (l, i) { h += lineRow(l, i, ro); });
    h += '<tbody id="autoRows"></tbody></table></div>';
    if (!ro) h += '<div class="row"><span style="font-size:13px">줄 더하기 →</span><button class="b sm" data-add="재료">+ 재료</button><button class="b sm" data-add="노무">+ 노무</button><button class="b sm" data-add="경비">+ 경비</button><button class="b sm" data-add="실비">+ 실비</button></div>';
    h += '</div>';

    /* ② 운영비 · 이윤 · 시장가 · 하한 */
    var b = cur.비율, d = ro ? ' disabled' : '';
    h += '<div class="box"><h3>② 운영비 · 사업이윤 <small style="font-weight:400;color:#6b7280">— 손으로 적지 않고 비율로 자동 줄을 만듭니다(바오밥 「일반관리비 · 이윤」 자동 줄과 같은 방식)</small></h3><div class="grid">' +
      '<div><label>운영비 방식</label><select data-r="운영방식"' + d + '>' + ['고정비', '%'].map(function (k) { return '<option value="' + k + '"' + (b.운영방식 === k ? ' selected' : '') + '>' + (k === '%' ? '직접원가 × %' : '월 고정비 나누기') + '</option>'; }).join('') + '</select></div>' +
      (b.운영방식 === '%' ? '<div><label>운영비율(%)</label><input inputmode="decimal" data-r="운영율" value="' + esc(b.운영율) + '"' + d + '></div><div></div>'
        : '<div><label>한 달 고정비(차 · 공구 · 보험 · 통신)</label><input inputmode="numeric" data-r="월고정비" value="' + esc(b.월고정비) + '"' + d + '></div><div><label>한 달 일하는 날 / 이 가구 만드는 일수</label><div style="display:flex;gap:4px"><input inputmode="numeric" data-r="월일수" value="' + esc(b.월일수) + '"' + d + '><input inputmode="numeric" data-r="공사일수" value="' + esc(b.공사일수) + '"' + d + '></div></div>') +
      '<div><label>사업이윤율(%) — (직접원가 + 운영비)에</label><input inputmode="decimal" data-r="이윤율" value="' + esc(b.이윤율) + '"' + d + '></div>' +
      '<div class="wide"><label>시장가(공급가, 부가세 빼고) — 비우면 기본 이윤 그대로</label><input inputmode="numeric" data-r="시장가" value="' + esc(b.시장가) + '" placeholder="예: 900000"' + d + '></div>' +
      '<div class="wide"><label>시장가 근거</label><input data-r="근거" value="' + esc(b.근거) + '" placeholder="예: 비교 견적 2곳 · 지난 수주가"' + d + '></div>' +
      '</div><div id="floorOut"></div></div>';

    /* ③ 원가 집계 + 고객에게 가는 견적서 */
    h += '<div class="box" id="sc-sum"><h3>③ 원가 집계 · 고객에게 가는 견적서</h3><div id="sumOut"></div></div>';
    h += '<div class="trap"><b>1인 목수의 함정</b> — 내 일당은 <b>노무 줄</b>에 한 번만 넣고, 사업이윤은 <b>사업의 몫</b>(공구 · 위험 · 다음 일감)입니다. 일당을 노무비에도 넣고 이윤으로 또 받으면 이중으로 받는 셈이고, 일당을 빼고 이윤만 받으면 내 일을 공짜로 하는 셈입니다.</div>';
    h += '<p style="margin:14px 0 6px"><b>손님께 한 줄</b></p><textarea data-k="메모"' + d + '>' + esc(cur.메모 || '') + '</textarea>';

    /* ④ 보내기 · 서명 */
    if (signed) {
      h += '<div class="lock" id="sc-lock">🔒 <b>손님이 견적을 확정해(계약 진행) 금액이 잠겼습니다.</b> 계약서는 <a href="/contract#' + esc(cur.id) + '"><b>「계약서」 칸</b></a>에서 만들어 한집 앱으로 보냅니다 — ' + (cur.계약 && cur.계약.상태 === '서명' ? '✅ 계약서 서명 끝. ' : cur.계약 && cur.계약.상태 === '보냄' ? '⏳ 계약서 서명 대기. ' : '아직 계약서 없음. ')  + esc(cur.서명.이름) + ' 님 · ' + esc(cur.서명.시각) + (cur.서명.그림 && /^data:image\/(png|svg\+xml)/.test(cur.서명.그림) ? '<img src="' + esc(cur.서명.그림) + '" alt="고객 손 서명" style="display:block;margin:6px 0;height:64px;max-width:100%;background:#fff;border:1px solid #cfe3d6;border-radius:8px">' : '<br>') + '이제 문의함에서 이 문의의 상태를 <b>「수주」</b>로 직접 바꿉니다(자동으로 바뀌지 않습니다).<br>지문(SHA-256) <code>' + esc(cur.서명.지문) + '</code><br><span id="vf">서명본 확인 중…</span><br><small>바뀌는 주문은 이 견적을 고치지 않고 「추가 견적」을 새로 만듭니다(바오밥 작업대와 같은 규칙).</small><div style="margin-top:8px"><a class="b main" href="../견본_마법_손님앱.html#' + esc(cur.id) + '" target="_blank" rel="noopener">📱 이 손님의 앱 열기 →</a> <a class="b" href="../견본_마법_관리자앱.html#' + esc(cur.id) + '" target="_blank" rel="noopener">🔧 관리자 앱</a> <a class="b" href="/proposal#' + esc(cur.id) + '">제안서 · 손님 요청 칸</a></div></div>';
      h += '<div class="box" id="sc-cost"><h3>⑤ 수주 뒤 — 원가 관리 <small style="font-weight:400;color:#6b7280">(바오밥 한집 「원가」 탭을 줄인 것)</small></h3><div id="costOut"></div></div>';
    } else if (sent) {
      h += '<div class="lock" id="sc-send">📨 <b>고객에게 보냈습니다</b> — ' + esc(cur.보낸때 || '') + '. 보낸 견적은 고칠 수 없습니다(손님 확정 대기).<div class="row"><a class="b main" target="_blank" rel="noopener" href="' + HG.homepage + '#/estimate/' + esc(cur.id) + '">🔗 고객용 견적 화면 열기(계약 진행 화면) →</a><button class="b" data-unsend="1">초안으로 되돌리기(금액 고치기)</button></div><small>고쳐야 하면 「초안으로 되돌리기 → 고치기 → 다시 보냄」. 링크는 그대로이고, 다시 보낼 때 새 지문이 생깁니다.</small></div>';
    } else {
      h += '<div class="row" style="margin-top:12px;background:#fff6e8;border:1px solid #eadfcc;border-radius:9px;padding:8px 11px;font-size:13.5px">📱 견적서는 <b>한집 고객 앱</b>으로 갑니다(설치는 권유 · 링크로도 보임). 손님이 「이 견적으로 진행」하면 금액이 잠기고, 그다음 <a href="/proposal#' + esc(cur.id) + '">제안서</a> · <a href="/contract#' + esc(cur.id) + '">계약서</a>를 만들어 같은 앱으로 보냅니다.</div>';
      h += '<div class="row" id="sc-send"><button class="b main" data-send="1">' + '한집 고객 앱으로 견적 보내기' + '</button><a class="b" target="_blank" rel="noopener" href="../견본_마법_손님앱.html#' + esc(cur.id) + '">📱 고객 앱에서 보이는 견적 미리 보기 →</a><button class="b" data-del="1">이 견적 지우기</button></div>';
      h += '<div class="tip">순서 — ① 줄을 쌓고 ② <b>보내기</b>를 누르면 보낸 순간의 지문이 남고 ③ 고객이 링크에서 <b>이름 + 동의로 계약 진행(견적 확정)</b>하면 금액이 잠깁니다. 이 링크는 지금 <b>이 브라우저에서만</b> 열립니다(맛보기).</div>';
    }
    h += '</div></div>';
    app.innerHTML = h;
    paint(cur);
    scene();
    if (signed) HG.verify(cur).then(function (ok) { var v = document.getElementById('vf'); if (v) v.textContent = ok ? '✓ 확정 때의 견적 사본과 지문이 일치합니다' : '⚠ 지문이 다릅니다 — 서명 뒤 사본이 바뀌었습니다'; });

    app.oninput = function (e) {
      var t = e.target, q = HG.quote(cur.id), L = t.getAttribute('data-l'), F = t.getAttribute('data-f'), R = t.getAttribute('data-r'), K = t.getAttribute('data-k'), C = t.getAttribute('data-cost');
      if (C) { q.원가 = q.원가 || {}; q.원가[C] = q.원가[C] || {}; if (t.type === 'checkbox') q.원가[C].확정 = t.checked; else q.원가[C].실제 = HG.num(t.value); HG.saveQuote(q); cur = HG.quote(cur.id); if (t.type === 'checkbox') paintCost(cur); return; }
      if (t.tagName === 'SELECT' && e.type === 'input') return; /* 고르는 칸은 change 에서 다시 그림 */
      if (L != null) { q.줄[+L][F] = t.value; }
      else if (R) q.비율[R] = t.value;
      else if (K === '메모') q.메모 = t.value;
      else return;
      HG.saveQuote(q); cur = HG.quote(cur.id); paint(cur);
    };
    app.onchange = function (e) {
      var t = e.target;
      if (t.getAttribute('data-cost')) { if (t.type !== 'checkbox') paintCost(HG.quote(cur.id)); return; }
      if (t.tagName !== 'SELECT') return;
      var q = HG.quote(cur.id), L = t.getAttribute('data-l'), F = t.getAttribute('data-f'), R = t.getAttribute('data-r');
      if (L == null && !R) return; /* 원가 기록 칸의 고르기(부가세 포함/별도)는 여기서 다시 그리지 않는다 */
      if (L != null) {
        var l = q.줄[+L];
        if (F === '구분') { var nl = newLine(t.value, l.공종); nl.이름 = l.이름 || nl.이름; q.줄[+L] = nl; }
        else { l[F] = t.value; if (F === '직종') { l.이름 = t.value === '직접 입력' ? l.이름 : t.value; if (HG.ROLES[t.value]) l.일당 = HG.ROLES[t.value]; } }
      } else if (R) q.비율[R] = t.value;
      HG.saveQuote(q); draw();
    };
    app.onclick = function (e) {
      var t = e.target, q;
      if (t.getAttribute('data-add')) { q = HG.quote(cur.id); var last = q.줄[q.줄.length - 1]; q.줄.push(newLine(t.getAttribute('data-add'), last && last.공종)); HG.saveQuote(q); draw(); }
      if (t.getAttribute('data-rm')) { q = HG.quote(cur.id); q.줄.splice(+t.getAttribute('data-rm'), 1); HG.saveQuote(q); draw(); }
      if (t.getAttribute('data-send')) { HG.send(cur.id).then(function () { setTimeout(draw, 100); }); }
      if (t.getAttribute('data-unsend')) { HG.unsend(cur.id); draw(); }
      if (t.getAttribute('data-del') && confirm('이 견적을 지울까요?')) { if (cur.문의) HG.setInquiry(cur.문의, { 상태: '방문·실측', 견적: '' }); HG.removeQuote(cur.id); location.hash = ''; draw(); }
      if (t.getAttribute('data-pay')) {
        var amt = HG.num(document.getElementById('payAmt').value); if (!amt) return;
        q = HG.quote(cur.id); q.입금 = (q.입금 || []).concat([{ 날짜: HG.today(0), 금액: amt, 메모: document.getElementById('payMemo').value || '' }]);
        HG.saveQuote(q); cur = HG.quote(cur.id); paintCost(cur);
      }
    };
  }

  /* 계산값만 다시 칠한다(입력 칸은 그대로 — 글자를 치는 중에 커서가 튀지 않게) */
  function paint(cur) {
    var c = HG.build(cur), s = HG.total(cur);
    cur.줄.forEach(function (l, i) {
      var a = document.getElementById('a' + i); if (a) a.textContent = W(l.금액);
      var u = document.getElementById('u' + i); if (u) u.textContent = '단가 ' + W(l.단가) + ' = 매입가 × ' + (1 + ((HG.LOSS[l.자재] || 0) + HG.SHIP) / 100).toFixed(2);
      var q = document.getElementById('q' + i); if (q) q.textContent = '인원 × 일 = ' + W(l.수량) + '인·일';
    });
    var k = document.getElementById('kpi');
    if (k) k.innerHTML = '<div class="kpi"><div><small>직접원가</small><b>' + W(c.직접원가) + '</b><em>재료 ' + W(c.재료비) + ' · 노무 ' + W(c.노무비) + (c.경비 ? ' · 경비 ' + W(c.경비) : '') + '</em></div>' +
      '<div><small>운영비 + 사업이윤</small><b>' + W(c.운영비 + c.이윤) + '</b><em>운영 ' + W(c.운영비) + ' · 이윤 ' + W(c.이윤) + ' (' + c.실이윤율.toFixed(1) + '%)</em></div>' +
      '<div class="' + (c.하한아래 ? 'bad' : 'good') + '"><small>합계(부가세 포함)</small><b>' + W(s.합계) + '</b><em>공급가 ' + W(s.공급가) + ' · 부가세 ' + W(s.부가세) + '</em></div></div>';
    var ar = document.getElementById('autoRows');
    if (ar) ar.innerHTML = '<tr class="auto"><td>현장 공통</td><td>자동</td><td>운영비(일반관리비)</td><td colspan="4"><span class="sub">' + (cur.비율.운영방식 === '%' ? '직접원가 ' + W(c.직접원가) + ' × ' + esc(cur.비율.운영율) + '%' : '월 ' + W(cur.비율.월고정비) + ' ÷ ' + esc(cur.비율.월일수) + '일 × ' + esc(cur.비율.공사일수) + '일') + '</span></td><td class="n">' + W(c.운영비) + '</td><td></td></tr>' +
      '<tr class="auto"><td>현장 공통</td><td>자동</td><td>사업이윤</td><td colspan="4"><span class="sub">' + (c.시장가 != null ? '시장가 맞춤 — 기본 이윤 ' + W(c.기본이윤) + (c.조정 >= 0 ? ' + ' : ' − ') + W(Math.abs(c.조정)) : '(직접원가 ' + W(c.직접원가) + ' + 운영비 ' + W(c.운영비) + ') × ' + esc(cur.비율.이윤율) + '%') + '</span></td><td class="n">' + W(c.이윤) + '</td><td></td></tr>' +
      (c.실비 ? '<tr class="auto"><td colspan="7"><span class="sub">실비 ' + W(c.실비) + '원은 위 줄에 들어 있고, 운영비 · 이윤 계산에서는 빠집니다</span></td><td></td><td></td></tr>' : '') +
      '<tr class="tot"><td colspan="7">공급가(부가세 빼고)</td><td class="n">' + W(c.공급가) + '</td><td></td></tr>';
    var fo = document.getElementById('floorOut');
    if (fo) fo.innerHTML = '<p style="font-size:13px;margin:10px 0 0">하한가 <b>' + W(c.하한) + '원</b> = 직접원가 ' + W(c.직접원가) + ' + 운영비 ' + W(c.운영비) + ' + 하한 이윤 ' + HG.MIN_PROFIT + '% ' + W(c.하한이윤) + (c.실비 ? ' + 실비 ' + W(c.실비) : '') + '</p>' +
      (c.하한아래 ? '<div class="warn">⚠ 하한가보다 <b>' + W(c.하한 - c.공급가) + '원</b> 낮습니다. 이대로면 일할수록 사업이 줄어듭니다. 바오밥은 이런 견적을 <b>대표 결재로만</b> 내보냅니다 — 1인 목수라면 「왜 이 값에 하는지」 이유를 근거 칸에 적어 두십시오.</div>'
        : (c.시장가 != null ? '<div class="okline">시장가에 맞췄습니다 — <b>이윤 줄만</b> 오르내리고, 재료비 · 노무비는 그대로입니다(부풀리지 않기 원칙).' + (cur.비율.근거 ? '' : ' 시장가 근거를 적어 두면 다음 견적이 빨라집니다.') + '</div>' : ''));
    var so = document.getElementById('sumOut');
    if (so) {
      var trades = Object.keys(c.공종).map(function (t) { return esc(t) + ' ' + W(c.공종[t]); }).join(' · ');
      var cust = [], op = 0;
      c.항목.forEach(function (r) { if (r.이름 === '운영비' || r.이름 === '사업이윤') op += r.금액; else cust.push(r); });
      cust.push({ 이름: '운영 · 이윤', 설명: '공방 운영과 사업 유지', 금액: op });
      so.innerHTML = '<p style="font-size:13px;margin:0 0 4px">재료비 ' + W(c.재료비) + ' · 노무비 ' + W(c.노무비) + ' · 경비 ' + W(c.경비) + ' · 실비 ' + W(c.실비) + '<br><span style="color:#6b7280">공종별 — ' + (trades || '없음') + '</span></p>' +
        '<p style="font-size:13px;margin:10px 0 4px"><b>고객 화면에는 이렇게 보입니다</b> <span class="pill">매입가 · 로스율 · 일당 · 비율은 안 보임</span></p>' +
        '<table class="cu"><tr><th>항목</th><th>내용</th><th class="n">금액</th></tr>' + cust.map(function (r) { return '<tr><td><b>' + esc(r.이름) + '</b></td><td>' + esc(r.설명) + '</td><td class="n">' + W(r.금액) + '</td></tr>'; }).join('') +
        '<tr><td colspan="2">공급가액</td><td class="n">' + W(s.공급가) + '</td></tr><tr><td colspan="2">부가세 10%</td><td class="n">' + W(s.부가세) + '</td></tr><tr class="t"><td colspan="2">합계</td><td class="n">' + W(s.합계) + '원</td></tr></table>';
    }
    if (cur.서명) paintCost(cur);
  }

  /* 수주 뒤 원가 관리 — 바오밥 한집 「원가」 탭을 옮긴 것: 예산(견적 줄) · 발주한 금액 · 실제 · 확정 · 예상 · 차이,
     줄을 누르면 그 줄에 실제 원가(영수증 · 카드 · 현금 · 일당)와 발주(약속)를 넣는다 · 지우지 않고 「취소」 · 주문 경비(공종 밖) ·
     견적이 맞았나(확정한 줄의 오차) → 다음 견적의 매입가 · 일수를 고치는 근거 */
  var costSel = null, costTab = '실제', costEdit = false; /* costEdit = 「바꾸기」로 고쳐 적는 중 — 확정을 풀지 않는다 */
  function paintCost(cur) {
    var o = document.getElementById('costOut'); if (!o) return;
    var x = HG.jobCost(cur), sgn = function (n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + W(Math.abs(n)); };
    var h = '<div class="kpi"><div><small>계약 금액(부가세 포함)</small><b>' + W(x.계약) + '</b><em>공급가 ' + W(x.공급가) + '</em></div>' +
      '<div><small>받은 돈(부가세 포함)</small><b>' + W(x.받은돈) + '</b><em>남은 잔액 ' + W(x.남은잔액) + '</em></div>' +
      '<div><small>실제 원가</small><b>' + W(x.합.실제) + '</b><em>예산 ' + W(x.합.예산) + '</em></div>' +
      '<div><small>남은 원가(예상)</small><b>' + W(x.남은원가) + '</b><em>예상 최종 ' + W(x.합.예상) + '</em></div>' +
      '<div class="' + (x.예상이익 < 0 ? 'bad' : 'good') + '"><small>예상 이익</small><b>' + W(x.예상이익) + '</b><em>마진 ' + x.마진.toFixed(1) + '%</em></div>' +
      '<div class="' + (x.합.차이 < 0 ? 'bad' : 'good') + '"><small>예산 대비</small><b>' + sgn(x.합.차이) + '</b><em>' + (x.합.차이 < 0 ? '예산 넘음' : '예산 안') + (x.합.확정전절감 ? ' · 확정 전 절감 ' + W(x.합.확정전절감) : '') + '</em></div></div>';
    if (x.합.확정전절감) h += '<div class="okline">예산보다 덜 쓴 줄 ' + x.합.확정전절감수 + '곳(합계 ' + W(x.합.확정전절감) + '원)은 아직 「확정」 전이라 차이 · 예상 이익에 넣지 않았습니다. 그 일이 끝났으면 「확정」을 체크하세요.</div>';
    h += '<div class="scroll"><table class="ln" style="min-width:680px"><tr><th>견적 줄</th><th class="n">예산</th><th class="n">발주한 금액</th><th class="n">실제</th><th>확정</th><th class="n">예상</th><th class="n">차이</th><th></th></tr>';
    x.줄.forEach(function (l) {
      h += '<tr' + (costSel === l.키 ? ' style="outline:2px solid var(--copper)"' : '') + '><td><b>' + esc(l.이름) + '</b><span class="sub">' + esc(l.공종 || '') + ' · ' + esc(l.구분) + '</span></td><td class="n">' + W(l.예산) + '</td><td class="n">' + (l.발주 ? W(l.발주) : '-') + '</td><td class="n">' + (l.실제 ? W(l.실제) : '-') + '</td>' +
        '<td><input type="checkbox" data-fin="' + l.키 + '"' + (l.확정 ? ' checked' : '') + ' style="width:auto" title="이 줄 원가가 끝났으면 체크 — 예상 = 실제"></td><td class="n">' + W(l.예상) + '</td>' +
        '<td class="n" style="color:' + (l.차이 < 0 ? '#b3503a' : '#2f7a4a') + '">' + sgn(l.차이) + (l.확정전절감 ? '<span class="sub">확정 전 +' + W(l.확정전절감) + '</span>' : '') + '</td>' +
        '<td><button class="b sm" data-sel="' + l.키 + '">+ 기록</button></td></tr>';
    });
    h += '<tr><td><b>주문 경비(공종 밖)</b><span class="sub">음료 · 식대 · 작업 소모품</span></td><td class="n">-</td><td class="n">' + (x.현장경비.발주 ? W(x.현장경비.발주) : '-') + '</td><td class="n">' + (x.현장경비.실제 ? W(x.현장경비.실제) : '-') + '</td><td></td><td class="n">' + W(Math.max(x.현장경비.발주, x.현장경비.실제)) + '</td><td class="n">-</td><td><button class="b sm" data-sel="' + HG.SITE + '">+ 기록</button></td></tr>';
    h += '<tr class="tot"><td>합계</td><td class="n">' + W(x.합.예산) + '</td><td class="n">' + W(x.합.발주) + '</td><td class="n">' + W(x.합.실제) + '</td><td></td><td class="n">' + W(x.합.예상) + '</td><td class="n">' + sgn(x.합.차이) + '</td><td></td></tr></table></div>';
    h += '<p style="font-size:12.5px;color:#6b7280;margin:6px 0">금액은 공급가(부가세 빼고). 「예상」은 확정한 줄은 실제 원가, 나머지는 예산 · 발주한 금액 · 실제 중 큰 값입니다 — 바오밥 한집과 같은 셈. 사업이윤 줄은 원가가 아니라 표에 없습니다.</p>';

    /* 줄을 누르면 — 그 줄에 기록 넣기(한집과 같은 생각) */
    if (costSel) {
      var L = costSel === HG.SITE ? { 키: HG.SITE, 이름: '주문 경비(공종 밖)', 예산: 0, 발주: x.현장경비.발주, 실제: x.현장경비.실제 } : x.줄.filter(function (l) { return l.키 === costSel; })[0];
      if (L) {
        var left = L.예산 - Math.max(L.발주, L.실제), mine = x.기록.filter(function (r) { return r.줄 === L.키; });
        h += '<div class="box" id="costSheet" style="background:#fff;border-color:var(--copper)"><h3>' + esc(L.이름) + ' — 기록 넣기 <button class="b sm" data-sel="" style="float:right">닫기</button></h3>' +
          '<div class="kpi" style="margin:4px 0 8px"><div><small>예산</small><b>' + W(L.예산) + '</b></div><div><small>발주한 금액</small><b>' + (L.발주 ? W(L.발주) : '-') + '</b></div><div><small>실제</small><b>' + (L.실제 ? W(L.실제) : '-') + '</b></div><div class="' + (left < 0 ? 'bad' : '') + '"><small>남은 예산</small><b>' + sgn(left) + '</b></div></div>' +
          '<div class="row" style="margin-top:0">' + ['실제', '발주'].map(function (t) { return '<button class="b sm' + (costTab === t ? ' main' : '') + '" data-ctab="' + t + '">' + (t === '실제' ? '실제 원가 — 영수증 · 카드 · 현금 · 일당' : '발주(약속) — 외주 계약 · 자재 주문') + '</button>'; }).join('') + '</div>' +
          (costTab === '실제' && L.실제 ? '<div class="warn" style="margin:8px 0 0">이 줄에는 이미 실제 기록 <b>' + mine.filter(function (r) { return r.상태 !== '취소' && r.종류 === '실제'; }).length + '건(' + W(L.실제) + '원)</b>이 있습니다. 실제 원가는 <b>더해집니다</b>(영수증을 여러 장 넣는 방식). 이미 넣은 금액을 <b>고쳐 적으려면</b> 아래 기록의 「바꾸기」를 누르세요.</div>' : '') +
          (L.확정 && !costEdit ? '<div class="warn" style="margin:8px 0 0">이 줄은 <b>확정</b>했습니다(원가가 끝난 줄). 더 넣으면 확정이 풀립니다.</div>' : '') +
          '<div class="grid" style="margin-top:8px"><div class="wide"><label>내용</label><input id="cDesc" placeholder="' + (costTab === '실제' ? '예: 각재 30각 · 목재상 영수증' : '예: 도장 외주 계약') + '"></div>' +
          '<div><label>금액(원)</label><input id="cAmt" inputmode="numeric" placeholder="영수증 금액" data-base="' + (costTab === '실제' ? L.실제 : L.발주) + '" data-bud="' + L.예산 + '"></div>' +
          '<div><label>그 금액은</label><select id="cVat"><option value="1">부가세 포함(영수증 금액)</option><option value="0">공급가(부가세 빼고)</option></select></div>' +
          '<div><label>날짜</label><input id="cDate" placeholder="' + HG.today(0) + '"></div><div><label>거래처</label><input id="cVen" placeholder="(선택)"></div></div>' +
          '<div id="cPrev" class="okline" style="display:none"></div>' +
          '<div class="row"><button class="b main" data-addcost="1" style="white-space:nowrap">이 줄에 넣기</button><small style="color:#6b7280;flex:1;min-width:200px">부가세 포함으로 넣으면 공급가(÷ 1.1)로 바꿔 적습니다. 영수증 사진은 실제 작업대에서는 이 줄에 붙입니다.</small></div>' +
          (mine.length ? '<table class="cu" style="margin-top:10px;font-size:13px"><tr><th>날짜</th><th>종류</th><th>내용</th><th class="n">공급가</th><th></th></tr>' + mine.map(function (r) {
            var v = r.상태 === '취소';
            return '<tr style="' + (v ? 'color:#9ca3af;text-decoration:line-through' : '') + '"><td>' + esc(r.날짜) + '</td><td>' + esc(r.종류) + '</td><td>' + esc(r.내용) + (r.거래처 ? ' · ' + esc(r.거래처) : '') + '<span class="sub">' + esc(r.입력 || '') + '</span></td><td class="n">' + W(r.금액) + '</td><td>' + (v ? '취소됨' : '<span style="white-space:nowrap"><button class="b sm" data-edit="' + esc(r.id) + '">바꾸기</button> <button class="b sm" data-void="' + esc(r.id) + '">취소</button></span>') + '</td></tr>';
          }).join('') + '</table>' : '<p class="sub">아직 이 줄에 넣은 기록이 없습니다.</p>') + '</div>';
      }
    }

    /* 견적이 맞았나 — 내 견적을 튼튼하게 */
    h += '<div class="box" id="sc-acc"><h3>📏 견적이 맞았나 — 확정한 줄의 오차 <small style="font-weight:400;color:#6b7280">(실제 − 예산) ÷ 예산</small></h3>';
    if (!x.정확도.length) h += '<p class="sub">「확정」한 줄이 아직 없습니다. 줄이 끝날 때마다 확정하면 여기에 오차가 쌓입니다.</p>';
    else {
      h += '<table class="cu" style="font-size:13px"><tr><th>줄</th><th class="n">견적(예산)</th><th class="n">실제</th><th class="n">오차</th><th>다음 견적에서</th></tr>' + x.정확도.map(function (a) {
        var line = /^L\d+$/.test(a.키) ? (cur.줄 || [])[+a.키.slice(1)] : null;
        var hint = '그대로';
        if (Math.abs(a.오차) >= 3 && line && line.구분 === '재료') hint = '매입가 ' + W(line.매입가) + ' → <b>' + W(Math.round(a.실제 / (1 + ((HG.LOSS[line.자재] || 0) + HG.SHIP) / 100) / (Number(line.수량) || 1) / 100) * 100) + '</b>원으로';
        else if (Math.abs(a.오차) >= 3 && line && line.구분 === '노무') hint = '일수 ' + line.일 + ' → <b>' + (Math.round(a.실제 / (Number(line.일당) || 1) / (Number(line.인원) || 1) * 2) / 2) + '</b>일로';
        return '<tr><td>' + esc(a.이름) + '</td><td class="n">' + W(a.예산) + '</td><td class="n">' + W(a.실제) + '</td><td class="n" style="font-weight:700;color:' + (a.오차 > 3 ? '#b3503a' : a.오차 < -3 ? '#2f6f86' : '#2f7a4a') + '">' + (a.오차 > 0 ? '+' : '') + a.오차.toFixed(1) + '%</td><td>' + hint + '</td></tr>';
      }).join('') + '</table>';
      var avg = x.정확도.reduce(function (s, a) { return s + Math.abs(a.오차); }, 0) / x.정확도.length;
      h += '<p style="font-size:13px;margin:8px 0 0">평균 오차 <b>' + avg.toFixed(1) + '%</b> — ' + (avg <= 5 ? '견적이 튼튼합니다. 이 기록을 손님께 보여 드릴 수 있습니다(정직한 원가).' : '다음 견적에서 위 단가를 고치면 견적이 튼튼해집니다.') + ' <span class="sub">덜 쓴 돈도 기록해야 다음 견적이 부풀지 않습니다.</span></p>';
    }
    h += '</div>';

    h += '<p style="margin:10px 0 4px"><b>받은 돈</b></p>' + ((cur.입금 || []).map(function (p) { return '<div style="font-size:13px">' + esc(p.날짜) + ' · ' + W(p.금액) + '원 · ' + esc(p.메모 || '') + '</div>'; }).join('') || '<div style="font-size:13px;color:#6b7280">아직 없음</div>') +
      '<div class="row"><input id="payAmt" inputmode="numeric" placeholder="받은 금액(부가세 포함)" style="max-width:190px;padding:6px 8px;border:1px solid #d8d3ca;border-radius:7px;font:inherit"><input id="payMemo" placeholder="메모(착수금 · 잔금)" style="max-width:170px;padding:6px 8px;border:1px solid #d8d3ca;border-radius:7px;font:inherit"><button class="b sm" data-pay="1">+ 입금 기록</button></div>';
    o.innerHTML = h;

    o.onclick = function (e) {
      var t = e.target, q;
      if (t.hasAttribute('data-sel')) { costEdit = false; costSel = t.getAttribute('data-sel') || null; paintCost(HG.quote(cur.id)); var sh = document.getElementById('costSheet'); if (sh) sh.scrollIntoView({ block: 'nearest' }); return; }
      if (t.getAttribute('data-ctab')) { costTab = t.getAttribute('data-ctab'); paintCost(HG.quote(cur.id)); return; }
      if (t.getAttribute('data-addcost')) {
        var amt = HG.num(document.getElementById('cAmt').value); if (!amt) { document.getElementById('cAmt').focus(); return; }
        q = HG.quote(cur.id);
        var inc = document.getElementById('cVat').value === '1', add = inc ? Math.round(amt / 1.1) : amt;
        var cl = costSel === HG.SITE ? null : HG.jobCost(q).줄.filter(function (z) { return z.키 === costSel; })[0];
        if (cl && costTab === '실제') {
          var after = cl.실제 + add;
          if (cl.예산 && after > cl.예산 * 1.3 && !confirm('넣으면 이 줄 실제가 ' + W(cl.실제) + ' → ' + W(after) + '원(예산의 ' + Math.round(after / cl.예산 * 100) + '%)이 됩니다.\n같은 영수증을 두 번 넣는 것은 아닌지 확인하세요. 고쳐 적으려면 「취소」 뒤 기록의 「바꾸기」를 누르세요.\n그래도 넣을까요?')) return;
          if (cl.확정 && !costEdit) { if (!confirm('확정한 줄입니다. 넣으면 확정이 풀립니다. 넣을까요?')) return; q.원가확정 = (q.원가확정 || []).filter(function (z) { return z !== costSel; }); }
        }
        HG.addCost(q, { 줄: costSel, 종류: costTab, 내용: document.getElementById('cDesc').value, 금액: amt, 포함: document.getElementById('cVat').value === '1', 날짜: document.getElementById('cDate').value, 거래처: document.getElementById('cVen').value });
        costEdit = false; HG.saveQuote(q); paintCost(HG.quote(cur.id)); return;
      }
      if (t.getAttribute('data-edit')) {
        q = HG.quote(cur.id); var old = (q.원가기록 || []).filter(function (r) { return r.id === t.getAttribute('data-edit'); })[0]; if (!old) return;
        old.상태 = '취소'; old.내용 = old.내용 + ' (바꿈)'; HG.saveQuote(q); costTab = old.종류; costEdit = true; paintCost(HG.quote(cur.id));
        document.getElementById('cDesc').value = String(old.내용).replace(' (바꿈)', ''); document.getElementById('cAmt').value = old.금액; document.getElementById('cVat').value = '0';
        document.getElementById('cDate').value = old.날짜; document.getElementById('cVen').value = old.거래처 || '';
        var pv = document.getElementById('cPrev'); pv.style.display = 'block'; pv.innerHTML = '옛 기록(' + W(old.금액) + '원)은 취소해 남겼습니다. 금액을 고쳐 「이 줄에 넣기」를 누르세요(지금 칸은 공급가로 채웠습니다).';
        document.getElementById('cAmt').focus(); document.getElementById('cAmt').select(); return;
      }
      if (t.getAttribute('data-void') && confirm('이 기록을 취소할까요? (지우지 않고 줄을 그어 남깁니다)')) {
        q = HG.quote(cur.id); (q.원가기록 || []).forEach(function (r) { if (r.id === t.getAttribute('data-void')) r.상태 = '취소'; });
        HG.saveQuote(q); paintCost(HG.quote(cur.id));
      }
    };
    o.oninput = function (e) {
      if (e.target.id !== 'cAmt' && e.target.id !== 'cVat') return;
      var a = document.getElementById('cAmt'), pv = document.getElementById('cPrev'), amt = HG.num(a.value);
      if (!amt) { pv.style.display = 'none'; return; }
      var add = document.getElementById('cVat').value === '1' ? Math.round(amt / 1.1) : amt, base = Number(a.getAttribute('data-base')) || 0, bud = Number(a.getAttribute('data-bud')) || 0, after = base + add;
      pv.style.display = 'block';
      pv.className = bud && after > bud * 1.3 ? 'warn' : 'okline';
      pv.innerHTML = '넣으면 — 공급가 <b>' + W(add) + '</b>원 · 이 줄 ' + (costTab === '실제' ? '실제' : '발주') + ' ' + W(base) + ' → <b>' + W(after) + '</b>원' + (bud ? ' (예산 ' + W(bud) + '의 <b>' + Math.round(after / bud * 100) + '%</b>)' : '') + (bud && after > bud * 1.3 ? ' — 같은 영수증을 두 번 넣는 것은 아닌지 확인하세요' : '');
    };
    o.onchange = function (e) {
      if (e.target.id === 'cVat') { o.oninput(e); return; }
      var k = e.target.getAttribute('data-fin'); if (!k) return;
      var q = HG.quote(cur.id), f = (q.원가확정 || []).filter(function (z) { return z !== k; });
      if (e.target.checked) {
        var l = HG.jobCost(q).줄.filter(function (z) { return z.키 === k; })[0];
        if (l && !l.실제 && !confirm('실제 원가 0원으로 확정할까요? (예상 원가가 0이 되어 이익이 부풀어 보입니다)')) { e.target.checked = false; return; }
        f.push(k);
      }
      q.원가확정 = f; HG.saveQuote(q); paintCost(HG.quote(cur.id));
    };
  }
  draw();
  window.addEventListener('hashchange', draw);
}
