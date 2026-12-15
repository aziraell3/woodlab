/* 옛 workbench/proposal.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { Shell } from '../shell.js';
import { HG } from '../link.js';

export const title = "제안서";
export const sub = "손님이 견적을 확정하면 제안서를 만들어 계약서와 함께 한집 고객 앱으로 보냅니다 — 제안서는 확정한 견적 범위 안에서만 씁니다.";

export function mount(app) {
  var esc = Shell.esc, W = function (n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); };
  function dayLabel(start, n) { if (!start) return n + '일째'; var d = new Date(start + 'T00:00:00'); d.setDate(d.getDate() + n - 1); return (d.getMonth() + 1) + '/' + d.getDate() + '(' + '일월화수목금토'[d.getDay()] + ')'; }
  var lastScene = null;
  function scene() {
    var m = /^#[A-Za-z0-9]+\/(cover|over|now|plan|look|way|spec|site|pics|sched|cost|pick|photo|send)/.exec(location.hash); if (!m) return;
    var el = document.getElementById('sc-' + m[1]); if (!el) return;
    el.classList.add('hl'); el.scrollIntoView({ block: 'start' }); setTimeout(function () { el.classList.remove('hl'); }, 2600);
  }
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'resetDemo') { e.preventDefault(); HG.resetDemo(); location.hash = ''; location.reload(); } });
  /* 견본 사진 고르기 — 지금(제작 전) · 제작 중 · 완성 예상(참고 사진) · 평면 · 정면 */
  var DEMO_IMG = { before: function () { return HG.photoSvg('before'); }, mid: function () { return HG.photoSvg('mid'); }, after: function () { return HG.photoSvg('after'); }, plan: function () { return HG.planSvg('plan'); }, elev: function () { return HG.planSvg('elev'); } };
  function stateOf(q) { return q.서명 ? '맡김(서명)' : q.상태 === '보냄' ? '견적과 함께 보냄' : '견적 쓰는 중'; }

  function draw() {
    var all = HG.quotes();
    var head = '<div class="lesson">📘 이 화면은 <b>수업 6회차 — 제안서</b>에서 만듭니다 → <a href="../session6.html" target="_blank" rel="noopener"><b>수업안내문 열기</b></a> · 실제 붙박이 가구 제안서 구성을 1인 목수용으로 옮긴 견본입니다(<a href="#" id="resetDemo">처음 모양으로 되돌리기</a>)</div>' +
      '<div class="flow"><span>문의</span><b>→</b><span>견적(한집 앱으로)</span><b>→</b><span>손님 확정</span><b>→</b><span class="on">제안서 + 계약서</span><b>→</b><span>손님이 앱에서 계약서 서명</span><b>→</b><span>공정 · 고르기 · 요청 · 사진</span></div>';
    if (!all.length) { app.innerHTML = head + '<div class="card">견적이 아직 없습니다. <a href="/quote">견적</a>을 먼저 만드십시오 — 손님이 견적을 확정하면 제안서를 만듭니다.</div>'; return; }
    var cur = HG.quote(location.hash.slice(1).split('/')[0]); if (!cur) cur = all.filter(function (q) { return q.제안 && !q.서명; })[0] || all[0];
    var p = HG.proposal(cur.id), t = HG.total(cur), ro = cur.상태 === '보냄' && !cur.서명, signed = !!cur.서명;
    var D = ro ? ' disabled' : '';
    var h = head + '<div class="two"><div class="card ql" style="padding:0">' + all.map(function (q) {
      return '<a href="#' + esc(q.id) + '" class="' + (q.id === cur.id ? 'on' : '') + '"><span><b>' + esc(q.손님 || '(이름 없음)') + '</b><br><small>' + esc(q.공사 || '') + ' · ' + stateOf(q) + (q.제안 ? ' · 제안서 ✓' : ' · 제안서 없음') + '</small></span><span>' + HG.won(HG.total(q).합계) + '</span></a>';
    }).join('') + '</div><div class="card" style="min-width:0">';
    h += '<h2 style="margin-top:0">' + esc(cur.손님 || '') + ' · ' + esc(cur.동네 || '') + ' · ' + esc(cur.공사 || '') + ' <span class="st ' + (signed ? 'ok' : ro ? 'wait' : '') + '">' + stateOf(cur) + '</span></h2>';
    h += '<p class="note">견적 합계 <b>' + HG.won(t.합계) + '</b>(부가세 포함) — <b>제안서는 금액을 바꾸지 않습니다.</b> 금액은 「견적」 칸에서만 고칩니다. 손님이 고른 것에 차액이 있으면 「추가 견적」으로 따로 드립니다.</p>';
    if (ro) h += '<div class="lock">🔒 견적과 함께 <b>보낸 제안서</b>입니다(' + esc(cur.보낸때 || '') + ') — 손님이 보고 있는 그대로 잠겨 있습니다. 고치려면 <a href="/quote#' + esc(cur.id) + '">견적</a>에서 「초안으로 되돌리기」 → 고친 뒤 다시 보냅니다.</div>';
    if (signed) h += '<div class="lock" style="background:#ecf6ef;border-color:#b9dcc4">✅ ' + esc(cur.서명.이름) + ' 님이 이 제안서와 견적서를 보고 ' + esc(cur.서명.시각) + '에 「계약 진행」(견적 확정)을 누르셨습니다 — 계약서는 <a href="/contract#' + esc(cur.id) + '">「계약서」 칸</a>에서(' + (cur.계약 && cur.계약.상태 === '서명' ? '서명 ✓' : cur.계약 && cur.계약.상태 === '보냄' ? '서명 대기' : '아직 없음') + '). 이제부터 손님은 <b>앱</b>에서 공정 · 고르기 · 요청 · 사진을 봅니다. <a class="b sm" href="../견본_마법_손님앱.html#' + esc(cur.id) + '" target="_blank" rel="noopener">📱 손님 앱 열기 →</a> <a class="b sm" href="../견본_마법_관리자앱.html#' + esc(cur.id) + '" target="_blank" rel="noopener">🔧 관리자 앱 →</a>' + ((cur.요청 || []).filter(function (x) { return x.상태 === '목수 확인 대기'; }).length ? ' <a href="javascript:void 0" data-goreq="1" style="color:#c62f3d;font-weight:700">🛠 확인 안 한 손님 요청 ' + (cur.요청 || []).filter(function (x) { return x.상태 === '목수 확인 대기'; }).length + '건 ↓</a>' : '') + (p.고객확인 ? ' 고른 것: ' + p.선택.map(function (c) { return esc(c.이름) + ' 「' + esc(c.고른것) + '」'; }).join(' · ') + (p.고객확인.차액 ? ' · <b>차액 ' + W(p.고객확인.차액) + '원은 추가 견적으로</b>' : '') : '') + '</div>';

    /* 표지 */
    h += '<div class="sec" id="sc-cover"><h3><span class="n">표지</span>제목 · 한 줄 · 인사말 <small>— 손님이 맨 처음 보는 곳</small></h3>' +
      '<input class="t" data-k="제목" value="' + esc(p.제목 || '') + '" placeholder="예: 6인용 원목 식탁 — 좁은 거실에 꼭 맞게 만들기"' + D + '>' +
      '<input class="t" data-k="한줄" value="' + esc(p.한줄 || '') + '" placeholder="한 줄 약속 — 예: 거실 폭에 맞춘 치수로, 3주 만에 원목 식탁을 만들어 들입니다" style="margin-top:6px"' + D + '>' +
      '<textarea class="t" data-k="인사말" style="margin-top:6px"' + D + '>' + esc(p.인사말 || '') + '</textarea></div>';

    /* 01 주문 개요 */
    h += '<div class="sec" id="sc-over"><h3><span class="n">01</span>주문 개요 <small>— 공간 · 요청 사항 · 반입 조건 → 계획 방향 (문의함 현장 확인표에서 옮겨 적기)</small></h3><div class="grid3">' + (p.개요 || []).map(function (o, i) {
      return '<div><input class="t" data-r="개요:' + i + ':머리" value="' + esc(o.머리) + '"' + D + ' style="font-weight:700"><input class="t" data-r="개요:' + i + ':큰" value="' + esc(o.큰) + '" placeholder="크게 — 한 마디"' + D + ' style="margin-top:4px"><input class="t" data-r="개요:' + i + ':작은" value="' + esc(o.작은) + '" placeholder="작게 — 덧붙임"' + D + ' style="margin-top:4px"></div>';
    }).join('') + '</div><input class="t" data-k="방향" value="' + esc(p.방향 || '') + '" placeholder="계획 방향 — 예: 화이트오크 상판 + 짜맞춤 다리 · 통로 상하게 고정 · 무광 도장" style="margin-top:8px"' + D + '></div>';

    /* 놓을 자리 현황 */
    h += '<div class="sec" id="sc-now"><h3><span class="n">01</span>놓을 자리 현황 <small>— 지금 사진 · 실측 스케치 + 메모 (얼굴 · 주소 · 동호수는 가림)</small></h3><div class="pics">' + (p.현황 || []).map(function (x, i) {
      return '<div class="pic">' + (x.src ? '<img src="' + esc(x.src) + '" alt="">' : '<div class="empty">사진 없음</div>') + '<div class="in"><input class="t" data-r="현황:' + i + ':제목" value="' + esc(x.제목) + '" placeholder="제목"' + D + '><input class="t" data-r="현황:' + i + ':메모" value="' + esc(x.메모 || '') + '" placeholder="메모 — 치수 · 확인할 것" style="margin-top:4px"' + D + '>' +
        (ro ? '' : '<div class="row" style="margin-top:4px"><label class="b sm">📷 사진<input type="file" accept="image/*" data-img="현황:' + i + ':src" style="display:none"></label><button class="b sm" data-dimg="현황:' + i + ':src:before">견본 지금</button><button class="b sm" data-dimg="현황:' + i + ':src:elev">견본 스케치</button><button class="b sm" data-rdel="현황:' + i + '">빼기</button></div>') + '</div></div>';
    }).join('') + '</div>' + (ro ? '' : '<div class="row"><button class="b sm" data-radd="현황">+ 현황 사진 칸</button></div>') + '</div>';

    /* 02 공간 계획 — 배치 그림 */
    h += '<div class="sec" id="sc-plan"><h3><span class="n">02</span>공간 계획 <small>— 배치 그림 · 스케치업 캡처 · 실측 스케치 (치수는 「실측 뒤 확정」)</small></h3><div class="pics">' + (p.그림 || []).map(function (g, i) {
      return '<div class="pic"><img src="' + esc(g.src) + '" alt="' + esc(g.제목) + '"><div class="in"><input class="t" data-r="그림:' + i + ':제목" value="' + esc(g.제목) + '"' + D + '><input class="t" data-r="그림:' + i + ':출처" value="' + esc(g.출처 || '') + '" placeholder="어디서 온 그림인지 — 스케치업 · 실측 스케치 · AI(참고용)" style="margin-top:4px"' + D + '>' + (ro ? '' : '<button class="b sm" data-rdel="그림:' + i + '" style="margin-top:4px">빼기</button>') + '</div></div>';
    }).join('') + ((p.그림 || []).length ? '' : '<p class="note">아직 그림이 없습니다.</p>') + '</div>' +
      (ro ? '' : '<div class="row"><label class="b">📐 그림 넣기<input type="file" accept="image/*" id="picIn" style="display:none"></label><button class="b" data-demo="plan">견본 평면 그림</button><button class="b" data-demo="elev">견본 정면 그림</button></div>') + '</div>';

    /* 02 완성 예상 — 공간마다 */
    h += '<div class="sec" id="sc-look"><h3><span class="n">02</span>완성 예상 <small>— 공간마다: 지금 ↔ 완성 예상 + 구성 · 크기 · 마감 + 설계 포인트</small></h3>' + (p.계획 || []).map(function (c, i) {
      function slot(f, label, kinds) {
        return '<div class="pic">' + (c[f] ? '<img src="' + esc(c[f]) + '" alt="">' : '<div class="empty">' + label + ' 사진</div>') + '<div class="in"><b>' + label + '</b>' + (ro ? '' : '<div class="row" style="margin-top:4px"><label class="b sm">📷 넣기<input type="file" accept="image/*" data-img="계획:' + i + ':' + f + '" style="display:none"></label>' + kinds.map(function (k) { return '<button class="b sm" data-dimg="계획:' + i + ':' + f + ':' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>') + '</div></div>';
      }
      return '<div style="background:#fff;border:1px solid #e7e0d4;border-radius:10px;padding:10px 12px;margin-bottom:10px">' +
        '<div class="row" style="margin-top:0"><input class="t" data-r="계획:' + i + ':공간" value="' + esc(c.공간) + '" placeholder="가구 — 예: 원목 식탁" style="max-width:240px;font-weight:700"' + D + '>' + (ro ? '' : '<button class="b sm" data-rdel="계획:' + i + '">✕ 공간 빼기</button>') + '</div>' +
        '<div class="pics" style="margin-top:8px">' + slot('지금', '지금', [['before', '견본 지금']]) + slot('예상', '완성 예상', [['after', '견본 참고 사진'], ['elev', '견본 정면 그림']]) + '</div>' +
        '<input class="t" data-r="계획:' + i + ':예상설명" value="' + esc(c.예상설명 || '') + '" placeholder="완성 예상 설명 — AI 그림 · 참고 사진이면 「실제와 다를 수 있습니다」" style="margin-top:6px"' + D + '>' +
        '<table class="pl" style="margin-top:8px"><tr><th style="width:70px">구성</th><td><input class="t" data-r="계획:' + i + ':구성" value="' + esc(c.구성) + '"' + D + '></td></tr><tr><th>크기</th><td><input class="t" data-r="계획:' + i + ':크기" value="' + esc(c.크기) + '"' + D + '></td></tr><tr><th>마감</th><td><input class="t" data-r="계획:' + i + ':마감" value="' + esc(c.마감) + '"' + D + '></td></tr></table>' +
        '<div class="note" style="margin-top:6px">설계 포인트 — 한 줄에 하나 (왜 이렇게 만드는지)</div><textarea class="t" data-lines="계획:' + i + ':포인트"' + D + '>' + esc((c.포인트 || []).join('\n')) + '</textarea></div>';
    }).join('') + (ro ? '' : '<button class="b sm" data-radd="계획">+ 공간 더하기</button>') + '</div>';

    /* 03 만드는 방식 · 자재 사양 · 설치 계획 */
    h += '<div class="sec" id="sc-way"><h3><span class="n">03</span>만드는 방식 <small>— 두 가지를 견주고 「제안」 하나를 고릅니다 (금액이 다르면 견적에 반영한 쪽이 제안)</small></h3>' + (p.방식 || []).map(function (w, i) {
      return '<div class="row" style="margin-top:6px"><input class="t" data-r="방식:' + i + ':이름" value="' + esc(w.이름) + '" placeholder="방식 이름" style="max-width:200px"' + D + '><input class="t" data-r="방식:' + i + ':설명" value="' + esc(w.설명) + '" placeholder="좋은 점 · 아쉬운 점" style="flex:1;min-width:220px"' + D + '><label style="font-size:13px"><input type="radio" name="way" data-way="' + i + '"' + (w.추천 ? ' checked' : '') + D + '> 제안</label>' + (ro ? '' : '<button class="b sm" data-rdel="방식:' + i + '">✕</button>') + '</div>';
    }).join('') + (ro ? '' : '<div class="row"><button class="b sm" data-radd="방식">+ 방식</button></div>') + '</div>';
    h += '<div class="sec" id="sc-spec"><h3><span class="n">03</span>자재 사양 <small>— 견적 줄과 맞게 (견적에 없는 자재는 적지 않습니다)</small></h3><table class="pl"><tr><th style="width:130px">구분</th><th>내용</th><th style="width:40px"></th></tr>' + (p.사양 || []).map(function (r, i) {
      return '<tr><td><input class="t" data-r="사양:' + i + ':구분" value="' + esc(r.구분) + '"' + D + '></td><td><input class="t" data-r="사양:' + i + ':내용" value="' + esc(r.내용) + '"' + D + '></td><td>' + (ro ? '' : '<button class="b sm" data-rdel="사양:' + i + '">✕</button>') + '</td></tr>';
    }).join('') + '</table>' + (ro ? '' : '<div class="row"><button class="b sm" data-radd="사양">+ 사양</button></div>') + '</div>';
    h += '<div class="sec" id="sc-site"><h3><span class="n">03</span>설치 계획 <small>— 반입 · 바닥 · 수평 · 관리 안내 — 손님이 걱정하는 것을 먼저</small></h3>' + (p.시공 || []).map(function (r, i) {
      return '<div class="row" style="margin-top:6px"><input class="t" data-r="시공:' + i + ':제목" value="' + esc(r.제목) + '" style="max-width:170px;font-weight:700"' + D + '><input class="t" data-r="시공:' + i + ':내용" value="' + esc(r.내용) + '" style="flex:1;min-width:220px"' + D + '>' + (ro ? '' : '<button class="b sm" data-rdel="시공:' + i + '">✕</button>') + '</div>';
    }).join('') + (ro ? '' : '<div class="row"><button class="b sm" data-radd="시공">+ 설치 계획</button></div>') +
      '<input class="t" data-k="거주" value="' + esc(p.거주 || '') + '" placeholder="설치 날 — 계실 시간 · 바닥 보호 한 줄" style="margin-top:8px"' + D + '></div>';

    /* 제작 순서 · 기간 */
    h += '<div class="sec" id="sc-sched"><h3><span class="n">04</span>제작 순서 · 기간 <small>— 단계마다 며칠째 시작 · 며칠 걸림</small></h3>' +
      '<div class="row" style="margin-top:0"><span class="note">첫날</span><input class="t" type="date" data-k="시작일" value="' + esc(p.시작일 || '') + '" style="max-width:170px"' + D + '><span class="note">비워 두면 「맡기신 뒤 함께 정합니다」로 나갑니다</span></div>' +
      '<table class="pl" style="margin-top:8px"><tr><th>단계</th><th style="width:80px">며칠째</th><th style="width:70px">걸림(일)</th><th>메모(건조 · 입고 · 반입)</th><th style="width:40px"></th></tr>' + p.공정.map(function (s, i) {
        return '<tr><td><input class="t" data-s="' + i + '" data-f="단계" value="' + esc(s.단계) + '"' + D + '></td><td><input class="t" inputmode="numeric" data-s="' + i + '" data-f="시작" value="' + esc(s.시작) + '"' + D + '></td><td><input class="t" inputmode="numeric" data-s="' + i + '" data-f="일" value="' + esc(s.일) + '"' + D + '></td><td><input class="t" data-s="' + i + '" data-f="메모" value="' + esc(s.메모 || '') + '"' + D + '></td><td>' + (ro ? '' : '<button class="b sm" data-sdel="' + i + '">✕</button>') + '</td></tr>';
      }).join('') + '</table>' + (ro ? '' : '<div class="row"><button class="b sm" data-sadd="1">+ 단계 더하기</button></div>') +
      '<div class="gantt" id="gantt"></div></div>';

    /* 04 비용 · 진행 */
    h += '<div class="sec" id="sc-cost"><h3><span class="n">04</span>비용 · 진행 순서 <small>— 금액은 견적 합계가 그대로 나갑니다(' + HG.won(t.합계) + ') · 포함과 별도를 분명히</small></h3><div class="grid3">' +
      '<div><div class="note">포함 — 한 줄에 하나</div><textarea class="t" data-lines="포함" style="min-height:90px"' + D + '>' + esc((p.포함 || []).join('\n')) + '</textarea></div>' +
      '<div><div class="note">별도 — 한 줄에 하나</div><textarea class="t" data-lines="별도" style="min-height:90px"' + D + '>' + esc((p.별도 || []).join('\n')) + '</textarea></div>' +
      '<div><div class="note">진행 순서 — 한 줄에 한 단계</div><textarea class="t" data-lines="진행" style="min-height:90px"' + D + '>' + esc((p.진행 || []).join('\n')) + '</textarea></div></div></div>';

    /* 함께 정할 것 — 맡긴 뒤 손님 앱에서 고름 */
    h += '<div class="sec" id="sc-pick"><h3><span class="n">04</span>함께 정할 것 <small>— 제안서에는 보기만 보여 주고, 맡기신 뒤 손님 앱 「고르기」에서 고릅니다</small></h3>' + p.선택.map(function (c, i) {
      return '<div style="background:#fff;border:1px solid #e7e0d4;border-radius:10px;padding:9px 11px;margin-bottom:8px"><div class="row" style="margin-top:0"><input class="t" data-c="' + i + '" data-f="이름" value="' + esc(c.이름) + '" style="max-width:160px"' + D + '><input class="t" data-c="' + i + '" data-f="설명" value="' + esc(c.설명 || '') + '" style="flex:1;min-width:200px"' + D + '>' + (ro ? '' : '<button class="b sm" data-cdel="' + i + '">✕</button>') + '</div>' +
        '<div class="row">' + c.옵션.map(function (o, j) { return '<span style="display:inline-flex;gap:4px;align-items:center;border:1px solid #d8d3ca;border-radius:99px;padding:3px 8px;font-size:13px;background:' + (c.고른것 === o.이름 ? '#111;color:#fff' : '#fff') + '">' + esc(o.이름) + (o.차액 ? ' <b style="color:' + (c.고른것 === o.이름 ? '#ffb3b9' : '#c62f3d') + '">+' + W(o.차액) + '</b>' : '') + (ro ? '' : ' <a href="#" data-odel="' + i + ':' + j + '" style="color:#999;text-decoration:none">×</a>') + '</span>'; }).join('') +
        (ro ? '' : '<input class="t" placeholder="보기 이름" id="on' + i + '" style="max-width:130px"><input class="t" placeholder="차액(0)" inputmode="numeric" id="oa' + i + '" style="max-width:90px"><button class="b sm" data-oadd="' + i + '">+ 보기</button>') + '</div></div>';
    }).join('') + (ro ? '' : '<button class="b sm" data-cadd="1">+ 고를 것 더하기</button>') + '</div>';

    /* 제작 사진 — 맡긴 뒤에만 (손님 공개 동의 → 홈페이지 「FURNITURE」) */
    if (signed) {
      var phs = cur.사진 || [], cs = cur.사진동의;
      h += '<div class="sec" id="sc-photo"><h3><span class="n">설치 뒤</span>제작 사진 → 홈페이지 「만든 가구」 <small>— 「공개 후보」로 고른 사진은 손님이 앱에서 동의해야 홈페이지에 올라갑니다</small></h3>' +
        '<div class="pics">' + phs.map(function (ph) {
          return '<div class="pic"><img src="' + esc(ph.src) + '" alt="' + esc(ph.제목) + '"><div class="in"><b>' + esc(ph.단계 || '') + '</b> ' + esc(ph.제목) + '<div class="row" style="margin-top:4px"><label style="font-size:12.5px"><input type="checkbox" data-phpub="' + esc(ph.id) + '"' + (ph.공개 ? ' checked' : '') + '> 공개 후보</label><button class="b sm" data-phdel="' + esc(ph.id) + '">빼기</button></div></div></div>';
        }).join('') + (phs.length ? '' : '<p class="note">아직 제작 사진이 없습니다.</p>') + '</div>' +
        '<div class="row"><label class="b">📷 제작 사진 넣기<input type="file" accept="image/*" id="phIn" style="display:none"></label><select class="t" id="phStage" style="max-width:120px"><option>전</option><option>중</option><option selected>후</option></select><button class="b" data-phdemo="after">견본 「설치 후」 사진</button><span class="note">폰 사진은 PC로 옮겨 넣습니다(카톡 「나에게 보내기」 · 원본으로). 넣을 때 위치정보는 저절로 빠집니다.</span></div>' +
        '<p style="font-size:13.5px;margin:10px 0 0">' + (function () { var ok = (cs && cs.동의 && cs.사진) || [], wait = HG.pendingPhotos(cur);
          var a = ok.length ? '✅ <b>' + esc(cs.이름) + ' 님이 사진 ' + ok.length + '장 공개에 동의</b>(' + esc(cs.시각) + ') — 홈페이지 「FURNITURE」에 올라가 있습니다 · <a href="' + HG.homepage + '#work" target="_blank" rel="noopener">홈페이지에서 보기 ↗</a>' : cs && cs.철회 ? '↩ 손님이 공개를 거두었습니다(' + esc(cs.시각) + ') — 홈페이지에서 내려갔습니다.' : '';
          var b = wait.length ? '⏳ 공개 후보 ' + wait.length + '장은 손님 동의 대기 — 손님 앱 「사진」 탭에서 동의한 사진만 홈페이지에 올라갑니다.' : (ok.length ? '' : '「공개 후보」를 체크하면 손님 앱에 「올려도 될까요」가 뜹니다.');
          return [a, b].filter(Boolean).join('<br>'); })() + '</p></div>';
      /* 손님 요청 — 앱 「요청」 탭(추가 주문 · 하자/AS)에서 온 것. 금액은 여기서 바꾸지 않는다 */
      var rqs = (cur.요청 || []).slice().reverse();
      h += '<div class="sec" id="sc-req"><h3><span class="n">설치 뒤</span>손님 요청 <small>— 손님 앱 「요청」 탭에서 온 추가 주문 · 하자 요청. 추가 주문은 「견적」 칸에서 추가 견적을 새로 만들어 답합니다</small></h3>' +
        (rqs.length ? rqs.map(function (x) {
          return '<div class="pic" style="display:block;padding:10px 12px;margin-bottom:8px"><b>' + (x.종류 === '하자' ? '🛠 하자 · AS' : '➕ 추가 주문') + '</b> <span class="note">' + esc(x.이름) + ' · ' + esc(x.시각) + ' · ' + esc(x.상태) + '</span><div style="margin:4px 0">' + esc(x.내용) + '</div>' + (x.사진 ? '<img src="' + esc(x.사진) + '" alt="손님 사진" style="max-width:240px;border-radius:8px">' : '') +
            '<div class="row" style="margin-top:6px"><input class="t" id="rqa-' + esc(x.id) + '" placeholder="손님에게 보낼 답(앱에 보입니다)" value="' + esc(x.답 || '') + '"><select class="t" id="rqs-' + esc(x.id) + '" style="max-width:150px">' + ['목수 확인 대기', '확인함 · 일정 잡는 중', '추가 견적 보냄', '끝남'].map(function (o) { return '<option' + (o === x.상태 ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select><button class="b sm" data-rqsave="' + esc(x.id) + '">답 저장</button></div></div>';
        }).join('') : '<p class="note">아직 손님 요청이 없습니다. 손님이 앱 「요청」 탭에서 보내면 여기에 뜹니다.</p>') + '</div>';
    }

    /* 보내기 — 견적과 한 묶음 */
    var view = HG.homepage + '#/estimate/' + cur.id, appLink = '../견본_마법_손님앱.html#' + cur.id;
    h += '<div class="row" id="sc-send">' +
      (signed ? '<a class="b main" href="' + esc(appLink) + '" target="_blank" rel="noopener">📱 손님 앱 열기 →</a><a class="b" href="/contract#' + esc(cur.id) + '">✍️ 계약서 칸에서 함께 보내기 →</a>'
        : ro ? '<a class="b main" href="' + esc(view) + '" target="_blank" rel="noopener">손님이 보는 화면(제안서 + 견적서) ↗</a>'
        : '<a class="b" href="' + esc(view) + '" target="_blank" rel="noopener">👀 손님에게 이렇게 보입니다 — 미리 보기 ↗</a><span class="note">손님이 견적을 확정하면 「계약서」 칸에서 제안서와 함께 앱으로 보냅니다</span>') + '</div>' +
      '<p class="note">견적서는 <b>한집 고객 앱</b>으로 먼저 가고(설치는 권유), 손님이 확정하면 <b>제안서 + 계약서</b>가 같은 앱으로 갑니다. 손님은 앱에서 제안서를 보고 <b>계약서에 서명</b>합니다. 제안서는 확정한 견적 범위 안에서만 — 범위가 바뀌면 견적을 다시.</p>';
    h += '</div></div>';
    app.innerHTML = h;
    gantt(p); if (lastScene !== location.hash) { lastScene = location.hash; scene(); }

    function save(fn, redraw) { var pr = HG.proposal(cur.id); fn(pr); HG.saveProposal(cur.id, pr); if (redraw) draw(); else gantt(pr); }
    function shrink(file, done) { var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); done(c.toDataURL('image/jpeg', 0.82)); }; im.src = rd.result; }; rd.readAsDataURL(file); }
    function setPath(pr, path, v) { var x = path.split(':'); if (x.length === 3) pr[x[0]][+x[1]][x[2]] = v; else pr[x[0]] = v; }
    var NEW = { 현황: function () { return { 제목: '', 메모: '', src: '' }; }, 계획: function () { return { 공간: '', 구성: '', 크기: '(실측 뒤 확정)', 마감: '', 포인트: [], 지금: '', 예상: '', 예상설명: '참고용 그림 — 실제와 다를 수 있습니다' }; },
      방식: function () { return { 이름: '', 설명: '', 추천: false }; }, 사양: function () { return { 구분: '', 내용: '' }; }, 시공: function () { return { 제목: '', 내용: '' }; } };
    app.oninput = function (e) {
      var t = e.target, f = t.getAttribute('data-f'), k = t.getAttribute('data-k'), r = t.getAttribute('data-r'), ln = t.getAttribute('data-lines');
      if (t.hasAttribute('data-s')) save(function (pr) { pr.공정[+t.getAttribute('data-s')][f] = (f === '시작' || f === '일') ? Math.max(1, HG.num(t.value) || 1) : t.value; });
      else if (t.hasAttribute('data-c')) save(function (pr) { pr.선택[+t.getAttribute('data-c')][f] = t.value; });
      else if (r) save(function (pr) { setPath(pr, r, t.value); });
      else if (ln) save(function (pr) { setPath(pr, ln, t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)); });
      else if (k) save(function (pr) { pr[k] = t.value; });
    };
    app.onchange = function (e) {
      var t = e.target;
      if (t.getAttribute && t.getAttribute('data-way')) { save(function (pr) { pr.방식.forEach(function (w, i) { w.추천 = i === +t.getAttribute('data-way'); }); }, true); return; }
      if (t.getAttribute && t.getAttribute('data-phpub')) { HG.setPhoto(cur.id, t.getAttribute('data-phpub'), { 공개: t.checked }); draw(); return; }
      if (t.getAttribute && t.getAttribute('data-img') && t.files[0]) { var path = t.getAttribute('data-img'); shrink(t.files[0], function (u) { save(function (pr) { setPath(pr, path, u); }, true); }); return; }
      if (t.id === 'phIn' && t.files[0]) { var stg = document.getElementById('phStage').value, nm = t.files[0].name.replace(/\.[^.]+$/, ''); shrink(t.files[0], function (u) { HG.addPhoto(cur.id, { 제목: '제작 ' + stg + ' — ' + nm, 단계: stg, src: u, 공개: false }); draw(); }); return; }
      if (t.id === 'picIn' && t.files[0]) { var fn = t.files[0].name.replace(/\.[^.]+$/, ''); shrink(t.files[0], function (u) { save(function (pr) { pr.그림.push({ 제목: fn, 출처: '내가 넣은 그림', src: u }); }, true); }); }
    };
    app.onclick = function (e) {
      var t = e.target, a;
      if (t.getAttribute('data-demo')) save(function (pr) { pr.그림.push({ 제목: t.getAttribute('data-demo') === 'elev' ? '거실에서 본 정면' : '위에서 본 모습(배치)', 출처: '견본 그림', src: HG.planSvg(t.getAttribute('data-demo')) }); }, true);
      if ((a = t.getAttribute('data-dimg'))) { var x = a.split(':'); save(function (pr) { pr[x[0]][+x[1]][x[2]] = DEMO_IMG[x[3]](); }, true); }
      if ((a = t.getAttribute('data-radd'))) save(function (pr) { pr[a] = (pr[a] || []).concat([NEW[a] ? NEW[a]() : {}]); }, true);
      if ((a = t.getAttribute('data-rdel'))) { var y = a.split(':'); save(function (pr) { pr[y[0]].splice(+y[1], 1); }, true); }
      if (t.getAttribute('data-sadd')) save(function (pr) { var l = pr.공정[pr.공정.length - 1]; pr.공정.push({ 단계: '', 시작: l ? (Number(l.시작) || 1) + (Number(l.일) || 1) : 1, 일: 1, 메모: '' }); }, true);
      if (t.getAttribute('data-sdel')) save(function (pr) { pr.공정.splice(+t.getAttribute('data-sdel'), 1); }, true);
      if (t.getAttribute('data-cadd')) save(function (pr) { pr.선택.push({ 이름: '', 설명: '견적에 포함 — 금액이 같습니다', 옵션: [], 고른것: '' }); }, true);
      if (t.getAttribute('data-cdel')) save(function (pr) { pr.선택.splice(+t.getAttribute('data-cdel'), 1); }, true);
      if (t.getAttribute('data-oadd')) { var i = +t.getAttribute('data-oadd'), nm = document.getElementById('on' + i).value.trim(); if (!nm) return; save(function (pr) { pr.선택[i].옵션.push({ 이름: nm, 차액: HG.num(document.getElementById('oa' + i).value) }); }, true); }
      if ((a = t.getAttribute('data-odel'))) { e.preventDefault(); var z = a.split(':'); save(function (pr) { pr.선택[+z[0]].옵션.splice(+z[1], 1); }, true); }
      if (t.getAttribute('data-goreq')) { e.preventDefault(); document.getElementById('sc-req').scrollIntoView({ behavior: 'smooth' }); return; }
      if (t.getAttribute('data-rqsave')) { var rid = t.getAttribute('data-rqsave'); HG.setRequest(cur.id, rid, { 답: document.getElementById('rqa-' + rid).value.trim(), 상태: document.getElementById('rqs-' + rid).value }); draw(); return; }
      if (t.getAttribute('data-phdel') && confirm('이 사진을 뺄까요?')) { HG.setPhoto(cur.id, t.getAttribute('data-phdel'), { 빼기: true }); draw(); }
      if (t.getAttribute('data-phdemo')) { HG.addPhoto(cur.id, { 제목: '설치 후 — 견본 사진', 단계: '후', src: HG.photoSvg('after'), 공개: false }); draw(); }
    };
  }
  /* 제작 순서 막대 — 며칠째 · 며칠 걸림을 그림으로 */
  function gantt(p) {
    var g = document.getElementById('gantt'); if (!g) return;
    var maxd = p.공정.reduce(function (m, s) { return Math.max(m, (Number(s.시작) || 1) + (Number(s.일) || 1) - 1); }, 1);
    var days = []; for (var d = 1; d <= maxd; d++) days.push('<span style="text-align:center">' + dayLabel(p.시작일, d) + '</span>');
    g.innerHTML = '<div class="days"><span></span><div style="grid-template-columns:repeat(' + maxd + ',1fr)">' + days.join('') + '</div></div>' + p.공정.map(function (s) {
      var st = Number(s.시작) || 1, n = Number(s.일) || 1;
      return '<div class="gr"><span>' + esc(s.단계 || '(이름 없음)') + '</span><div class="track" style="--d:' + maxd + '"><i style="left:' + ((st - 1) / maxd * 100) + '%;width:' + (n / maxd * 100) + '%" title="' + esc(s.메모 || '') + '"></i></div></div>';
    }).join('') + '<p class="note" style="margin:6px 0 0">전체 ' + maxd + '일' + (p.시작일 ? ' · ' + dayLabel(p.시작일, 1) + ' ~ ' + dayLabel(p.시작일, maxd) : ' — 첫날을 고르면 날짜로 바뀝니다') + (p.거주 ? ' · ' + esc(p.거주) : '') + '</p>';
  }
  draw();
  window.addEventListener('hashchange', draw);
}
