/* 옛 workbench/inbox.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { Shell } from '../shell.js';
import { HG } from '../link.js';

export const title = "문의함";
export const sub = "내 홈페이지 「견적 요청」으로 들어온 문의 — 읽고, 답하고, 현장을 확인한 뒤 견적으로 넘깁니다.";

export function mount(app) {
  var esc = Shell.esc;
  /* 손님이 고른 기본 안(홈페이지 체크리스트) — 오늘의집 견적계산기 항목을 1인 목수용으로 */
  function ckView(x) {
    var c = x.체크; if (!c) return '<div class="ckv"><span class="miss">기본 안 없음 — 답장에서 크기 · 수종 · 시기를 물어보기</span></div>';
    var a = [c.유형, c.면적, c.범위, c.거주, c.시기 && '시작 ' + c.시기].filter(Boolean).map(function (v) { return '<span>' + esc(v) + '</span>'; });
    (c.공정 || []).forEach(function (v) { a.push('<span class="o">' + esc(v) + '</span>'); });
    if (c.예산) a.push('<span class="o">예산 ' + esc(c.예산) + '</span>');
    return '<div class="ckv">' + a.join('') + '</div>' + (c.방 ? '<div class="meta" style="margin-top:0">지역 · 수량 — ' + esc(c.방) + '</div>' : '');
  }
  /* 현장 확인표 채움 — 방문 · 실측 때 내가 채우는 8칸 */
  var SITE = ['실측', '양중', '신고', '철거', '벽상태', '전기', '사진', '치수'];
  function siteMeter(f, id) {
    f = f || {}; var n = SITE.filter(function (k) { return f[k] && String(f[k]).indexOf('[확인필요]') < 0; }).length;
    return '<div class="w meter" id="sm-' + esc(id || '') + '">현장 확인 <i><b style="width:' + Math.round(n / SITE.length * 100) + '%"></b></i> ' + n + ' / ' + SITE.length + (n < SITE.length ? ' — 빈 칸은 견적서에 「실측 후 달라질 수 있음」' : ' ✓') + '</div>';
  }
  function draw() {
    var list = HG.inbox();
    var h = '<div class="flow"><span>🌐 내 홈페이지 문의</span><b>→</b><span>📨 문의함(여기)</span><b>→</b><span>✉ 답장 · 현장 확인</span><b>→</b><span>🧾 견적</span><b>→</b><span>✍ 고객 서명</span></div>';
    if (!list.length) {
      h += '<div class="card">아직 문의가 없습니다. <a href="' + HG.homepage + '#/contact" target="_blank" rel="noopener"><b>내 홈페이지의 견적 요청</b></a>에서 시험 문의를 하나 보내 보십시오 — 이 칸에 바로 들어옵니다.</div>';
    } else {
      h += '<div class="q">' + list.map(function (x) {
        var f = x.현장 || {};
        var opts = HG.STAGES.map(function (s) { return '<option' + (s === x.상태 ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
        var late = HG.stale(x) ? ' <span class="late">⚠ 하루 넘게 답이 없습니다</span>' : '';
        return '<div class="card" id="c-' + esc(x.id) + '"><div><h2>' + (x.견본 ? '<span class="demo">견본</span> ' : '') + esc(x.이름 || '(이름 없음)') + ' · ' + esc(x.종류 || '가구 주문') + late + '</h2><div class="meta">' + esc(x.받은때) + ' · ' + esc(x.동네 || '') + ' · ' + esc(x.연락처 || '') + ' · <b>어디서: ' + esc(x.어디서 || '표시 없음') + '</b></div>' + ckView(x) + '</div>' +
          '<div class="acts"><select class="stage" data-st="' + esc(x.id) + '">' + opts + '</select>' +
          (x.견적 ? '<a class="b" href="/quote#' + esc(x.견적) + '">견적 보기</a>' : '<button class="b main" data-q="' + esc(x.id) + '">견적 만들기 →</button>') + '<button class="b" data-del="' + esc(x.id) + '">지우기</button></div>' +
          '<div class="body">' + esc(x.내용 || '') + '</div>' +
          '<details class="x" id="reply-' + esc(x.id) + '"><summary>✉ 답장 초안 (클로드가 써 주는 모양)</summary><div class="in"><pre>' + esc(HG.reply(x)) + '</pre><small>사실만 쓰고, 24시간 안에, 되묻는 질문 2~3개 + 방문 제안. 가격은 방문 뒤에 말합니다.</small></div></details>' +
          '<details class="x" id="site-' + esc(x.id) + '"><summary>📏 현장 확인표 (견적할 한 건으로 만들기)</summary><div class="in"><div class="fm">' +
          '<div><label>공간(어디 · 무엇)</label><input data-f="공간" data-id="' + esc(x.id) + '" value="' + esc(f.공간 || '') + '" placeholder="예: 거실 한쪽 벽"></div>' +
          '<div><label>치수(가로 × 세로 × 높이)</label><input data-f="치수" data-id="' + esc(x.id) + '" value="' + esc(f.치수 || '') + '" placeholder="예: 3,200 × 2,400"></div>' +
          '<div><label>마감</label><input data-f="마감" data-id="' + esc(x.id) + '" value="' + esc(f.마감 || '') + '" placeholder="도장 · 벽지 · 그대로"></div>' +
          '<div><label>원하는 때 · 설치 날 계실지</label><input data-f="때" data-id="' + esc(x.id) + '" value="' + esc(f.때 || '') + '" placeholder="12월 말 · 오후 설치"></div>' +
          siteMeter(f, x.id) +
          '<div><label>놓을 자리 실측(손님 말이 아니라 잰 값)</label><input data-f="실측" data-id="' + esc(x.id) + '" value="' + esc(f.실측 || '') + '" placeholder="[확인필요] 예: 폭 3.4m · 소파까지 1.5m"></div>' +
          '<div><label>층 · 엘리베이터 · 가구 들이는 길 · 주차</label><input data-f="양중" data-id="' + esc(x.id) + '" value="' + esc(f.양중 || '') + '" placeholder="[확인필요] 예: 7층 · 엘베 대각 2m · 지하주차"></div>' +
          '<div><label>엘리베이터 사용 · 반입 시간</label><input data-f="신고" data-id="' + esc(x.id) + '" value="' + esc(f.신고 || '') + '" placeholder="[확인필요] 예: 관리실에 미리 말함 · 오후"></div>' +
          '<div><label>쓰던 가구 치우기</label><input data-f="철거" data-id="' + esc(x.id) + '" value="' + esc(f.철거 || '') + '" placeholder="[확인필요] 예: 쓰던 식탁은 손님이 처리"></div>' +
          '<div><label>놓을 자리 상태(바닥 수평 · 벽 · 문 너비)</label><input data-f="벽상태" data-id="' + esc(x.id) + '" value="' + esc(f.벽상태 || '') + '" placeholder="[확인필요]"></div>' +
          '<div><label>전기 · 조명(필요할 때만 — 조명 달린 가구 등)</label><input data-f="전기" data-id="' + esc(x.id) + '" value="' + esc(f.전기 || '') + '" placeholder="[확인필요]"></div>' +
          '<div class="w chk"><label class="chk"><input type="checkbox" data-f="사진" data-id="' + esc(x.id) + '"' + (f.사진 ? ' checked' : '') + '> 사진 찍음(전체 · 문제 부위) — 견적서와 함께 남김</label></div>' +
          '<div class="w"><label>사진 · 메모(문 위치 · 바닥 상태 · 둘레 가구 등)</label><textarea data-f="메모" data-id="' + esc(x.id) + '" rows="2">' + esc(f.메모 || '') + '</textarea></div>' +
          '</div></div></details></div>';
      }).join('') + '</div>';
    }
    h += '<div class="tip">지금은 <b>이 브라우저 안</b>에만 쌓입니다(맛보기). 바오밥 작업대는 이 단계(신규 → 연락 → 방문·실측 → 견적 → 수주 · 보류)와 「하루 넘게 방치」 경고를 이미 갖고 있습니다. 진짜 손님 연락처는 아직 넣지 마십시오.</div>';
    h = '<div class="lesson">📘 이 화면은 <b>수업 5회차 ② 문의 한 건</b>에서 만듭니다 → <a href="../session5.html#문의" target="_blank" rel="noopener"><b>수업안내문 열기</b></a></div>' + h;
    h += '<div class="tip">견본 문의(「견본」 표시)는 수업 안내문의 단추가 같은 장면을 보여 주려고 넣어 둔 것입니다. 상태를 바꾸거나 지워서 모양이 달라졌으면 <a href="#" id="resetDemo"><b>견본 처음 모양으로 되돌리기</b></a></div>';
    app.innerHTML = h;
    scene();
  }
  /* 안내문 단추가 오는 곳 — 주소 끝 #문의아이디 (또는 #문의아이디/reply · #문의아이디/site) 로 그 카드를 비추고 펼친다 */
  function scene() {
    var m = /^#([A-Za-z0-9]+)(?:\/(reply|site))?/.exec(location.hash);
    if (!m) return;
    var card = document.getElementById('c-' + m[1]); if (!card) return;
    var d = m[2] && document.getElementById(m[2] + '-' + m[1]); if (d) d.open = true;
    card.classList.add('hl'); card.scrollIntoView({ block: 'start' });
    setTimeout(function () { card.classList.remove('hl'); }, 2600);
  }
  window.addEventListener('hashchange', scene);
  document.addEventListener('click', function (e) {
    if (e.target && e.target.parentNode && (e.target.id === 'resetDemo' || e.target.parentNode.id === 'resetDemo')) { e.preventDefault(); HG.resetDemo(); location.hash = ''; location.reload(); }
  });
  app.addEventListener('input', function (e) {
    var f = e.target.getAttribute('data-f'), id = e.target.getAttribute('data-id');
    if (f && id) { var x = HG.inbox().filter(function (i) { return i.id === id; })[0]; var cur = x && x.현장 ? x.현장 : {}; cur[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; HG.setInquiry(id, { 현장: cur }); var m = document.getElementById('sm-' + id); if (m) m.outerHTML = siteMeter(cur, id); }
  });
  app.addEventListener('change', function (e) {
    var st = e.target.getAttribute('data-st');
    if (st) { HG.setInquiry(st, { 상태: e.target.value }); draw(); }
  });
  app.addEventListener('click', function (e) {
    var q = e.target.getAttribute('data-q'), d = e.target.getAttribute('data-del');
    if (q) {
      var x = HG.inbox().filter(function (i) { return i.id === q; })[0], f = x.현장 || {};
      var info = [f.공간 && ('공간 ' + f.공간), f.치수 && ('치수 ' + f.치수), f.마감 && ('마감 ' + f.마감), f.때 && ('시기 ' + f.때)].filter(Boolean).join(' · ');
      var ck = x.체크 || null, ckInfo = ck ? [ck.유형, ck.면적, ck.범위, ck.거주, ck.시기 && '시작 ' + ck.시기, ck.예산 && '예산 ' + ck.예산].filter(Boolean).join(' · ') : '';
      var nq = HG.saveQuote({ 문의: x.id, 손님: x.이름, 동네: x.동네, 공사: x.종류, 내용: (x.내용 || '') + (ckInfo ? '\n[기본 안] ' + ckInfo : '') + (info ? '\n[현장 확인] ' + info : ''), 상태: '작성 중',
        항목: [{ 이름: '재료비', 설명: '', 금액: 0 }], 줄: HG.linesFromCheck(ck) });
      HG.setInquiry(x.id, { 상태: '견적 작성 중', 견적: nq.id });
      location.href = '/quote#' + nq.id;
    }
    if (d && confirm('이 문의를 지울까요? (이 브라우저에서만 지워집니다)')) { HG.removeInquiry(d); draw(); }
  });
  draw();
  window.addEventListener('storage', draw);
}
