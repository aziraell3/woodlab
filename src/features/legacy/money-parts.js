/* [AI 생성 초안 - 검토 전] 돈 묶음 칸들이 함께 쓰는 조각 (2026-12-08 v2 — 바오밥 작업대 「경영 · 자금」처럼 계산되는 칸)
 * 칸: /money(돈 칸) · /cash(자금일보) · /receive(받을 돈) · /pl(손익) · /bs(재무상태) · /vat(부가세)
 * ★숫자는 모두 「견본 숫자」입니다 — 7회차 연습 파일(태중 석 달 치) 숫자와 일부러 다르게 만들었습니다. 연습 정답을 여기 적지 않습니다.
 * ★자료는 아래 MD 한 곳에만 있습니다. 화면은 이 자료에서 계산합니다(숫자를 화면에 직접 적지 않는다).
 *   견적 · 계약서 칸의 견본 공사(가상고객 C)는 link.js(HG)에서 그대로 읽습니다 — 칸끼리 같은 숫자를 봅니다. */
import { Shell } from './shell.js';
import { HG } from './link.js';

const scope = { Shell, HG };
(function (root) {
  var S = root.Shell, esc = S.esc;

  /* ── 견본 돈 자료 (가상 · 2026-12-08 기준) ─────────────────────── */
  var MD = {
    기준일: '2026-12-08',
    통장: [
      { 이름: '사업 통장', 잔액: 2860000, 뜻: '손님 돈이 들어오고 자재 · 공구 · 일당이 나가는 곳' },
      { 이름: '부가세 통장', 잔액: 310000, 뜻: '받은 돈의 1/11을 떼어 두는 곳' },
      { 이름: '생활비 통장', 잔액: 420000, 뜻: '매달 정한 금액만 — 내 월급' },
      { 이름: '공구 · 비상 통장', 잔액: 180000, 뜻: '공구 닳는 값만큼 매달 조금씩' }
    ],
    /* 끝난 현장(견본) — 손익 · 받을 돈 · 부가세가 같은 숫자를 씁니다. 공급가 = 부가세 뺀 주문 금액 */
    현장: [
      { id: 'D', 손님: '가상고객 D', 공사: '붙박이장', 기간: '11/10~11/14', 공급가: 3200000, 견적재료: 1000000, 재료: 1150000, 경비: 120000, 경비내용: '폐기물', 외주: 300000, 외주내용: '함께 일한 목수 1일', 내일수: 5,
        대금: [{ 때: '계약금', 비율: 50, 약속: '2026-11-07', 받은날: '2026-11-07' }, { 때: '잔금', 비율: 50, 약속: '2026-11-28', 받은날: '' }] },
      { id: 'F', 손님: '가상고객 F', 공사: '원목 벤치 2개', 기간: '11/24~11/27', 공급가: 2400000, 견적재료: 1050000, 재료: 980000, 경비: 180000, 경비내용: '장비 렌탈', 외주: 0, 외주내용: '', 내일수: 4,
        대금: [{ 때: '계약금', 비율: 50, 약속: '2026-11-20', 받은날: '2026-11-20' }, { 때: '잔금', 비율: 50, 약속: '2026-12-12', 받은날: '' }] }
    ],
    일당: 250000,
    /* 나갈 돈(예정) — 카드값은 아래 카드 사용에서 계산 */
    나갈: [
      { 날: '2026-12-10', 무엇: '원천세 — 함께 일한 목수(11월, 3.3%)', 금액: 9900, 갈래: '세금' },
      { 날: '2026-12-14', 무엇: '11월 카드값', 금액: 'CARD', 갈래: '카드' },
      { 날: '2026-12-14', 무엇: '테이블쏘 할부 2/6회', 금액: 400000, 갈래: '할부' },
      { 날: '2026-12-15', 무엇: '생활비 통장으로(내 월급)', 금액: 2000000, 갈래: '생활비' },
      { 날: '2026-12-20', 무엇: '사업용 휴대폰', 금액: 66000, 갈래: '고정' },
      { 날: '2026-12-25', 무엇: '트럭 할부', 금액: 380000, 갈래: '할부' },
      { 날: '2026-12-26', 무엇: '자동차 보험(월납)', 금액: 95000, 갈래: '고정' },
      { 날: '2026-12-31', 무엇: '목재상 외상 — 다음 주문 나무', 금액: 640000, 갈래: '자재' },
      { 날: '2027-01-14', 무엇: '12월 카드값(예상)', 금액: 450000, 갈래: '카드' },
      { 날: '2027-01-14', 무엇: '테이블쏘 할부 3/6회', 금액: 400000, 갈래: '할부' },
      { 날: '2027-01-15', 무엇: '생활비 통장으로(내 월급)', 금액: 2000000, 갈래: '생활비' },
      { 날: '2027-01-25', 무엇: '부가세(7~12월분)', 금액: 'VAT', 갈래: '세금' },
      { 날: '2027-01-25', 무엇: '트럭 할부', 금액: 380000, 갈래: '할부' }
    ],
    /* 11월 카드 사용(부가세 포함) — 갈래: 자재 · 차량 · 식대 · 개인 · 겹침 · 늦음 · 수수료 */
    카드: [
      { 날: '11/03', 곳: '합판상 — 자작 합판', 금액: 286000, 갈래: '자재' },
      { 날: '11/05', 곳: '주유소 — 트럭', 금액: 120000, 갈래: '차량' },
      { 날: '11/07', 곳: '공구상 — 톱날 · 소모품', 금액: 88000, 갈래: '자재' },
      { 날: '11/10', 곳: '식당 — 설치 날 점심', 금액: 32000, 갈래: '식대' },
      { 날: '11/12', 곳: '영상 구독', 금액: 13500, 갈래: '개인' },
      { 날: '11/12', 곳: '도면 앱 A 구독', 금액: 22000, 갈래: '겹침' },
      { 날: '11/18', 곳: '도면 앱 B 구독', 금액: 19800, 갈래: '겹침' },
      { 날: '11/20', 곳: '편의점', 금액: 9400, 갈래: '개인' },
      { 날: '11/22', 곳: '주차 과태료', 금액: 40000, 갈래: '늦음' },
      { 날: '11/25', 곳: '할부 수수료(테이블쏘)', 금액: 15000, 갈래: '수수료' },
      { 날: '11/28', 곳: '다른 은행 이체 수수료 9건', 금액: 4500, 갈래: '수수료' }
    ],
    /* 받은 세금계산서(매입) — 공급가 */
    매입계산서: [
      { 날: '11/08', 곳: '안성 목재 — 가상고객 D 붙박이장 자재', 공급가: 860000 },
      { 날: '11/22', 곳: '안성 목재 — 가상고객 F 데크 자재', 공급가: 700000 }
    ],
    휴대폰월: 66000,
    보험월: 95000,
    월일하는날: 15,
    공구: [
      { 이름: '충전 공구 세트', 산값: 1500000, 산날: '2026-09-01', 햇수: 5 },
      { 이름: '테이블쏘(6개월 할부)', 산값: 2400000, 산날: '2026-10-14', 햇수: 8 },
      { 이름: '1톤 트럭(중고)', 산값: 9600000, 산날: '2025-04-01', 햇수: 5 }
    ],
    할부잔액: [{ 이름: '테이블쏘', 금액: 2000000 }, { 이름: '트럭', 금액: 6840000 }],
    외상: 640000
  };

  /* ── 도우미 ─────────────────────────────────────────────── */
  function W(n) { return (Math.round(n) < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR'); }
  function won(n) { return W(n) + '원'; }
  function man(n) { var v = Math.round(n / 10000); return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR') + '만'; }
  function d0(s) { return new Date(s + 'T00:00:00'); }
  var TODAY = d0(MD.기준일);
  function days(a, b) { return Math.round((d0(b) - d0(a)) / 86400000); }
  function md(s) { var d = d0(s); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function sum(a, f) { return a.reduce(function (t, x) { return t + (f ? f(x) : x); }, 0); }
  function local(k, def) { try { var v = JSON.parse(localStorage.getItem('mabeop.money.' + k)); return v == null ? def : v; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem('mabeop.money.' + k, JSON.stringify(v)); } catch (e) {} }
  function note() { return '<p class="hint mnote">🧪 견본 숫자입니다(가상 · ' + md(MD.기준일) + ' 기준). 7회차 연습 파일의 태중 숫자와 다릅니다 — 연습은 클로드로 직접 계산합니다.</p>'; }
  function stat(l, v, u, s, tone, href) { return S.stat(l, v, u, s, tone, href); }

  /* ── 계산 ─────────────────────────────────────────────── */
  function cardTotal() { return sum(MD.카드, function (c) { return c.금액; }); }
  /* 공구 대장 — 학생이 고친 값은 이 브라우저에만 */
  function tools() { return local('tools', MD.공구); }
  function toolRow(t) {
    var y = Math.max(1, Number(t.햇수) || 1), buy = Number(t.산값) || 0, perY = buy / y, perM = perY / 12;
    var used = t.산날 ? Math.max(0, (TODAY.getFullYear() - d0(t.산날).getFullYear()) * 12 + TODAY.getMonth() - d0(t.산날).getMonth()) : 0;
    var gone = Math.min(buy, perM * used);
    return { 한해: perY, 한달: perM, 지난달수: used, 닳은값: gone, 남은값: buy - gone };
  }
  function depMonth() { return sum(tools(), function (t) { return toolRow(t).한달; }); }
  /* 운영비(판관비) 하루 몫 = (공구 닳는 값 + 휴대폰 + 보험) 한 달 ÷ 한 달 일하는 날 */
  function opMonth() { return depMonth() + MD.휴대폰월 + MD.보험월; }
  function opDay() { return opMonth() / MD.월일하는날; }

  /* 받을 돈 — 계약서 대금 단계(견본 현장 + 견적 칸의 가상고객 C) */
  function receivables() {
    var rows = [], paid = local('paid', {});
    MD.현장.forEach(function (j) {
      var tot = j.공급가 * 1.1;
      j.대금.forEach(function (p, i) {
        var key = j.id + i, got = p.받은날 || paid[key] || '';
        rows.push({ key: key, 손님: j.손님, 공사: j.공사, 때: p.때, 금액: Math.round(tot * p.비율 / 100), 약속: p.약속, 받은날: got });
      });
    });
    try {
      var q = root.HG && HG.quote ? HG.quote('demoSigned') : null;
      if (q && q.계약 && q.계약.조건) {
        var tt = HG.total(q).합계, cond = q.계약.조건, inp = q.입금 || [];
        (cond.지급 || []).forEach(function (p, i) {
          var key = 'C' + i, amt = Math.round(tt * p.비율 / 100), due = i === 0 ? (q.계약.서명 ? q.계약.서명.시각.slice(0, 10) : MD.기준일) : (cond.완공일 || '');
          var got = (inp[i] && inp[i].날짜) || paid[key] || '';
          rows.push({ key: key, 손님: q.손님, 공사: q.공사 || '가벽', 때: p.때.replace(/\(.*\)/, '').replace('계약할 때', '계약금').replace('설치를 끝내고 함께 확인한 날', '잔금'), 금액: amt, 약속: due, 받은날: got, 견적: true });
        });
      }
    } catch (e) {}
    rows.forEach(function (r) {
      r.늦음 = !r.받은날 && r.약속 ? days(r.약속, MD.기준일) : 0;
      r.상태 = r.받은날 ? '받음' : (r.늦음 > 0 ? '늦음' : '기다림');
    });
    return rows;
  }
  function openRecv() { return receivables().filter(function (r) { return r.상태 !== '받음'; }); }

  /* 현장 손익 — 관리 손익(내 일당 = 직접노무비 · 제작원가) */
  function jobs() {
    var a = MD.현장.map(function (j) {
      var mine = j.내일수 * MD.일당;
      return { id: j.id, 이름: j.손님 + ' · ' + j.공사, 기간: j.기간, 상태: '끝남', 매출: j.공급가, 재료: j.재료, 경비: j.경비, 외주: j.외주, 내노무: mine, 내일수: j.내일수, 운영비: Math.round(opDay() * j.내일수 / 1000) * 1000, 견적재료: j.견적재료, 경비내용: j.경비내용, 외주내용: j.외주내용 };
    });
    try {
      var q = root.HG && HG.quote ? HG.quote('demoSigned') : null;
      if (q) {
        var jc = HG.jobCost(q), mat = 0, lab = 0, op = 0, budMat = 0;
        jc.줄.forEach(function (l) { if (l.구분 === '재료') { mat += l.예상; budMat += l.예산; } else if (l.구분 === '노무') lab += l.예상; else if (l.키 === 'OP') op += l.예상; });
        a.push({ id: 'C', 이름: q.손님 + ' · ' + (q.공사 || '가벽'), 기간: '진행 중', 상태: '진행 중 — 견적 칸 원가에서', 매출: jc.공급가, 재료: mat, 경비: Math.max(jc.현장경비.실제, jc.현장경비.발주), 외주: 0, 내노무: lab, 내일수: Math.round(lab / MD.일당), 운영비: op, 견적재료: budMat, 경비내용: '설치 날 음료 · 점심', 외주내용: '' });
      }
    } catch (e) {}
    a.forEach(function (j) {
      j.원가 = j.재료 + j.경비 + j.외주 + j.내노무;
      j.총이익 = j.매출 - j.원가;
      j.영업이익 = j.총이익 - j.운영비;
      j.이익률 = j.매출 ? j.영업이익 / j.매출 * 100 : 0;
      j.자재오차 = j.견적재료 ? (j.재료 - j.견적재료) / j.견적재료 * 100 : 0;
    });
    return a;
  }

  /* 부가세 — 7~12월분(견본 · 오늘까지) */
  function vat() {
    var ded = local('ded', null), outRows = [], inRows = [];
    jobs().forEach(function (j) { outRows.push({ 무엇: j.이름 + ' 세금계산서', 공급가: j.매출, 세액: Math.round(j.매출 * 0.1) }); });
    MD.매입계산서.forEach(function (b) { inRows.push({ 무엇: b.날 + ' ' + b.곳, 금액: b.공급가 * 1.1, 세액: Math.round(b.공급가 * 0.1), 공제: true, 고정: true }); });
    MD.카드.forEach(function (c, i) {
      var def = c.갈래 === '자재' || c.갈래 === '차량' || c.갈래 === '겹침';
      var no = c.갈래 === '늦음' || c.갈래 === '수수료';
      var on = no ? false : ded && ded[i] != null ? ded[i] : def;
      inRows.push({ i: i, 무엇: c.날 + ' 카드 · ' + c.곳 + (no ? ' (부가세 없음)' : ''), 금액: c.금액, 세액: no ? 0 : Math.round(c.금액 / 11), 공제: on, 갈래: c.갈래, 고정: no });
    });
    inRows.push({ 무엇: '사업용 휴대폰 6개월', 금액: MD.휴대폰월 * 6, 세액: Math.round(MD.휴대폰월 * 6 / 11), 공제: true, 고정: true });
    var out = sum(outRows, function (r) { return r.세액; }), inn = sum(inRows, function (r) { return r.공제 ? r.세액 : 0; });
    return { 매출: outRows, 매입: inRows, 매출세액: out, 매입세액: inn, 낼: out - inn, 통장: MD.통장[1].잔액 };
  }

  /* 다음 달 돈 길 — 날짜순 · 받을 돈이 들어올 때 / 안 들어올 때 */
  function flow(noIn) {
    var v = vat(), items = [];
    MD.나갈.forEach(function (o) {
      var amt = o.금액 === 'CARD' ? cardTotal() : o.금액 === 'VAT' ? Math.max(0, v.낼 - v.통장) : o.금액;
      var what = o.금액 === 'VAT' ? o.무엇 + ' ' + W(Math.max(0, v.낼)) + '원 — 부가세 통장 ' + W(v.통장) + '원으로 내고 모자란 만큼' : o.무엇;
      items.push({ 날: o.날, 무엇: what, 들어옴: 0, 나감: amt, 갈래: o.갈래 });
    });
    openRecv().forEach(function (r) {
      var day = r.약속 && r.약속 > MD.기준일 ? r.약속 : MD.기준일;
      if (!noIn) items.push({ 날: day, 무엇: r.손님 + ' ' + r.때 + (r.늦음 > 0 ? ' (' + r.늦음 + '일 늦음 → 오늘 받는다고 가정)' : ''), 들어옴: r.금액, 나감: 0, 갈래: '받을 돈' });
    });
    items.sort(function (a, b) { return a.날 < b.날 ? -1 : a.날 > b.날 ? 1 : b.들어옴 - a.들어옴; });
    var bal = MD.통장[0].잔액, low = { 잔액: bal, 날: MD.기준일 };
    items.forEach(function (it) { bal += it.들어옴 - it.나감; it.잔액 = bal; if (bal < low.잔액) low = { 잔액: bal, 날: it.날 }; });
    return { 줄: items, 끝: bal, 최저: low };
  }
  function weekOut() {
    var end = new Date(TODAY); end.setDate(end.getDate() + 7);
    return sum(flow(true).줄.filter(function (i) { return d0(i.날) <= end; }), function (i) { return i.나감; });
  }
  function balanceSheet() {
    var cash = sum(MD.통장, function (b) { return b.잔액; }), recv = sum(openRecv(), function (r) { return r.금액; }), tl = sum(tools(), function (t) { return toolRow(t).남은값; });
    var card = cardTotal(), inst = sum(MD.할부잔액, function (h) { return h.금액; }), vt = Math.max(0, vat().낼);
    var A = [{ 이름: '통장 네 개', 값: cash, 용어: '현금 및 예금', href: '/cash#three' }, { 이름: '받을 돈', 값: recv, 용어: '매출채권', href: '/receive' }, { 이름: '공구 · 트럭(닳고 남은 값)', 값: tl, 용어: '유형자산(감가상각 뒤)', href: '/pl#dep' }];
    var L = [{ 이름: '11월 카드값(12/14 나감)', 값: card, 용어: '미지급금', href: '/cash#flow' }, { 이름: '할부 남은 돈', 값: inst, 용어: '미지급금(장기)', href: '/cash#flow' }, { 이름: '목재상 외상', 값: MD.외상, 용어: '외상매입금', href: '/cash#flow' }, { 이름: '1/25에 낼 부가세', 값: vt, 용어: '부가세예수금(순액)', href: '/vat' }];
    var a = sum(A, function (x) { return x.값; }), l = sum(L, function (x) { return x.값; });
    return { 자산: A, 부채: L, 자산합: a, 부채합: l, 자본: a - l, 통장: cash };
  }

  /* ── 화면 조각 ─────────────────────────────────────────── */
  var P = {};

  /* 돈 칸 — 한눈에(대시보드) */
  P.hub = function () {
    var rc = openRecv(), late = rc.filter(function (r) { return r.상태 === '늦음'; }), js = jobs(), bs = balanceSheet(), v = vat(), f = flow(true);
    var op = sum(js, function (j) { return j.영업이익; });
    return '<section class="card" id="subs"><div class="ch"><h2>돈 한눈에 <small>바오밥 작업대 「경영 · 자금」 첫 화면처럼 — 누르면 그 칸으로</small></h2></div>' +
      '<div class="grid stats">' +
      stat('오늘 사업 통장', man(MD.통장[0].잔액), '원', '자금일보 ›', '', '/cash#three') +
      stat('이번 주 나갈 돈', man(weekOut()), '원', '카드값 · 할부 · 원천세 ›', '', '/cash#flow') +
      stat('받을 돈', man(sum(rc, function (r) { return r.금액; })), '원', late.length ? '늦은 돈 ' + late.length + '건 ›' : '늦은 돈 없음 ›', late.length ? 'warn' : '', '/receive') +
      stat('주문 이윤(영업이익)', man(op), '원', '주문 ' + js.length + '건 · 손익 ›', op < 0 ? 'warn' : 'accent', '/pl') +
      stat('1/25 낼 부가세', man(Math.max(0, v.낼)), '원', v.통장 < v.낼 ? '부가세 통장 ' + man(v.낼 - v.통장) + ' 모자람 ›' : '부가세 통장으로 충분 ›', v.통장 < v.낼 ? 'warn' : '', '/vat') +
      stat('진짜 내 몫(자본)', man(bs.자본), '원', '재무상태 ›', bs.자본 < 0 ? 'warn' : '', '/bs') +
      '</div>' +
      (f.최저.잔액 < 0 ? '<div class="alert">⚠ 받을 돈이 안 들어오면 <b>' + md(f.최저.날) + '</b>에 사업 통장이 <b>' + won(f.최저.잔액) + '</b>까지 내려갑니다. <a href="/cash#flow">돈 길 보기 ›</a></div>' : '') +
      note() + '</section>';
  };

  P.rule = function () {
    return '<section class="card" id="rule"><h2>통장 나누기 규칙 ' + S.tag('ex', '예시') + '</h2>' +
      '<div class="acc">' + MD.통장.map(function (b, i) {
        return '<div><b>' + ['🏗', '🧾', '🏠', '🛠'][i] + ' ' + esc(b.이름) + '</b><small>' + esc(b.뜻) + '</small><em>' + won(b.잔액) + '</em></div>';
      }).join('') + '</div>' +
      '<p class="flow">돈 길: 손님 잔금 → <b>사업</b> → (1/11) <b>부가세</b> · (정한 금액) <b>생활비</b> · (공구 닳는 값만큼) <b>공구 · 비상</b></p>' +
      '<div class="calc"><label>방금 들어온 돈 <input id="splitIn" inputmode="numeric" value="1760000"> 원</label><span id="splitOut"></span></div></section>';
  };

  P.three = function () {
    var rc = openRecv();
    return '<section class="card" id="three"><h2>매일 아침 숫자 셋 <small>자금일보 — 이 세 개면 충분</small></h2><div class="grid stats">' +
      stat('오늘 사업 통장 잔액', W(MD.통장[0].잔액), '원', '통장 네 개 합 ' + man(sum(MD.통장, function (b) { return b.잔액; })) + '원') +
      stat('이번 주 나갈 돈', W(weekOut()), '원', md(MD.기준일) + '~7일 · 아래 돈 길', '', '#flow') +
      stat('받을 돈', W(sum(rc, function (r) { return r.금액; })), '원', rc.length + '건 · 받을 돈 칸 ›', rc.some(function (r) { return r.상태 === '늦음'; }) ? 'warn' : '', '/receive') +
      '</div>' +
      '<div id="clobe" class="clobebox"><b>사업자를 내면 — 바오밥 작업대처럼 자동으로</b>' +
      '<div class="clobe"><span>🏦 은행 · 카드 · 홈택스</span><i>→</i><span>클로브(사업자만 가입)</span><i>→</i><span>클로드 · 내 작업대</span><i>→</i><span>📱 아침 숫자 셋</span></div>' +
      '<p class="hint">바오밥 작업대는 클로브에서 입출금을 불러와 이 숫자를 매일 채웁니다. 이 견본은 손으로 넣은 가상 숫자입니다. 가입 · 연결은 사업자를 낸 뒤 본인이 약관 · 요금을 확인하고 합니다. 공동인증서 · 비밀번호는 채팅에 넣지 않습니다.</p></div>' +
      note() + '</section>';
  };

  P.flow = function () {
    return '<section class="card" id="flow"><div class="ch"><h2>다음 달 돈 길 — 날짜순 <small>현금흐름 · 1월 말까지</small></h2>' +
      '<label class="sw"><input type="checkbox" id="noIn"> 받을 돈이 <b>안 들어오면</b></label></div><div id="flowOut"></div></section>';
  };
  function paintFlow(app) {
    var o = app.querySelector('#flowOut'); if (!o) return;
    var noIn = app.querySelector('#noIn').checked, f = flow(noIn);
    o.innerHTML = '<table class="num"><tr><th>날</th><th>무엇</th><th>들어옴</th><th>나감</th><th>사업 통장</th></tr>' +
      '<tr class="sub"><td>' + md(MD.기준일) + '</td><td>오늘 잔액</td><td></td><td></td><td>' + W(MD.통장[0].잔액) + '</td></tr>' +
      f.줄.map(function (i) { return '<tr' + (i.잔액 < 0 ? ' class="neg"' : '') + '><td>' + md(i.날) + '</td><td>' + esc(i.무엇) + ' <span class="chip">' + esc(i.갈래) + '</span></td><td class="in">' + (i.들어옴 ? '+' + W(i.들어옴) : '') + '</td><td>' + (i.나감 ? '−' + W(i.나감) : '') + '</td><td>' + W(i.잔액) + '</td></tr>'; }).join('') +
      '</table><div class="' + (f.최저.잔액 < 0 ? 'alert' : 'tip') + '">가장 낮은 날 <b>' + md(f.최저.날) + ' · ' + won(f.최저.잔액) + '</b> · 1월 말 <b>' + won(f.끝) + '</b>. ' +
      (f.최저.잔액 < 0 ? '마이너스가 되기 전에 — 늦은 돈에 먼저 연락하고(<a href="/receive#remind">받을 돈 칸 문자</a>), 생활비 옮기는 날 · 외상 갚는 날을 미룰 수 있는지 봅니다.' : '받을 돈이 들어오면 버팁니다. 위 「안 들어오면」을 눌러 나쁜 경우도 봅니다.') +
      ' <b>바오밥 작업대</b>는 클로브 입출금과 결재 예정 줄로 이 표를 날마다 자동으로 채웁니다.</div>';
  }

  P.leak = function () {
    var G = { '겹침': '겹치는 것', '늦음': '늦어서 더 낸 돈', '수수료': '수수료', '개인': '개인 지출', '식대': '개인 지출' };
    var g = {}; MD.카드.forEach(function (c) { var k = G[c.갈래]; if (!k) return; (g[k] = g[k] || []).push(c); });
    var order = ['겹치는 것', '늦어서 더 낸 돈', '수수료', '개인 지출'], tip = { '겹치는 것': '하나만 남기기', '늦어서 더 낸 돈': '주차 · 납부일 미리 확인', '수수료': '같은 은행으로 · 모아서 이체 · 할부 대신 공구 통장', '개인 지출': '생활비 통장 카드로' };
    var all = 0;
    var cards = order.map(function (k) {
      var a = g[k] || [], m = sum(a, function (c) { return c.금액; }); all += m;
      return '<details class="leakc"><summary><b>' + k + '</b><span>한 달 ' + won(m) + ' · <em>1년 ' + man(m * 12) + '원</em></span></summary><ul>' + a.map(function (c) { return '<li>' + esc(c.날) + ' ' + esc(c.곳) + ' — ' + won(c.금액) + '</li>'; }).join('') + '</ul><small>막는 법: ' + tip[k] + '</small></details>';
    }).join('');
    return '<section class="card" id="leak"><h2>새는 돈 — 네 갈래 <small>11월 카드 ' + won(cardTotal()) + ' 중</small></h2><div class="leakg">' + cards + '</div>' +
      '<div class="tip">한 달 <b>' + won(all) + '</b> → 1년이면 <b>' + man(all * 12) + '원</b>. 줄일 것 하나를 골라 「돈 칸」의 습관으로 막습니다. 갈래를 눌러 어떤 줄인지 봅니다.</div></section>';
  };

  P.receive = function () {
    var r = receivables(), open = r.filter(function (x) { return x.상태 !== '받음'; }), late = r.filter(function (x) { return x.상태 === '늦음'; });
    return '<section class="card" id="receive"><div class="ch"><h2>받을 돈 <small>계약서의 대금 단계에서 온다</small></h2><a class="more" href="/contract#demoSigned">계약서 칸 ›</a></div>' +
      '<div class="grid stats">' + stat('받을 돈', W(sum(open, function (x) { return x.금액; })), '원', open.length + '건') +
      stat('늦은 돈', W(sum(late, function (x) { return x.금액; })), '원', late.length + '건', late.length ? 'warn' : '') +
      stat('이번 달 받은 돈', W(sum(r.filter(function (x) { return x.받은날 && x.받은날.slice(0, 7) === MD.기준일.slice(0, 7); }), function (x) { return x.금액; })), '원', '통장에 찍힌 것만') + '</div>' +
      '<table class="num"><tr><th>누구</th><th>무엇</th><th>금액(부가세 포함)</th><th>약속한 날</th><th>상태</th><th></th></tr>' +
      r.map(function (x) {
        var st = x.상태 === '받음' ? '<span class="chip ok">받음 ' + esc(md(x.받은날)) + '</span>' : x.상태 === '늦음' ? '<span class="chip bad">' + x.늦음 + '일 늦음</span>' : '<span class="chip">D-' + (-x.늦음) + '</span>';
        var btn = x.상태 === '받음' ? '' : '<button class="mini" data-sms="' + x.key + '">문자 초안</button> <button class="mini ghost" data-got="' + x.key + '">받음 표시</button>';
        return '<tr' + (x.상태 === '늦음' ? ' class="neg"' : '') + '><td>' + esc(x.손님) + ' ' + S.tag('ex', '가상') + (x.견적 ? ' <a class="more" href="/quote#demoSigned">견적 ›</a>' : '') + '</td><td>' + esc(x.공사 + ' ' + x.때) + '</td><td>' + W(x.금액) + '</td><td>' + (x.약속 ? md(x.약속) : '-') + '</td><td>' + st + '</td><td>' + btn + '</td></tr>';
      }).join('') + '</table>' +
      '<div class="tip">세금계산서를 보냈다고 받은 돈이 아닙니다. <b>통장에 찍혀야 「받음」</b>입니다. 「받음 표시」는 이 브라우저에만 남는 연습입니다. 설치가 끝나면 <a href="/quote#demoSigned/cost">견적 칸 「수주 뒤 원가」</a>와 통장을 한 번 맞춰 봅니다.</div>' +
      '<div class="sms" id="remind"><b>📱 늦은 돈 — 독촉 문자 (견본 · 실제로 보내지 않음)</b>' +
      '<p class="hint" style="margin:4px 0 6px">바오밥 작업대는 문자 업체(솔라피) API로 보냅니다. 순서는 늘 같습니다: <b>클로드 초안 → 내가 읽고 고침 → 내가 「보내기」</b>. 자동으로는 보내지 않습니다. 위 표에서 「문자 초안」을 누르면 여기에 채워집니다.</p>' +
      '<div class="smsto" id="smsTo">받는 사람: —</div><textarea id="smsText"></textarea>' +
      '<div class="row"><button class="btn-fix" type="button" id="smsSend">보내기</button><span class="ok" id="smsOk"></span></div>' +
      '<div id="smsLog"></div>' +
      '<p class="hint" style="margin-top:6px">API 키는 내 작업대 서버의 비밀값에만 둡니다. 손님 이름 · 번호는 클로드 채팅에 붙여 넣지 않습니다.</p></div>' + note() + '</section>';
  };
  function smsDraft(x) {
    var late = x.늦음 > 0;
    return '안녕하세요, ' + x.손님.replace('가상고객 ', '') + ' 고객님. 가구 작업실 마법입니다.\n' + x.공사 + ' ' + x.때 + ' ' + W(x.금액) + '원 건으로 연락드립니다.' +
      (late ? '\n약속하신 ' + md(x.약속) + '이 지나 확인차 문자 드립니다. 혹시 일정이 바뀌셨으면 편하게 말씀 주세요.' : '\n' + md(x.약속) + '에 받기로 한 금액이라 미리 안내드립니다.') +
      '\n설치 뒤 불편한 곳이 있으시면 그것도 함께 알려 주세요. 늘 감사합니다.';
  }
  function paintLog(app) {
    var o = app.querySelector('#smsLog'); if (!o) return;
    var log = local('smslog', []);
    o.innerHTML = log.length ? '<p class="hint" style="margin:10px 0 4px"><b>보낸 기록</b>(이 브라우저 · 연습)</p><ul class="log">' + log.slice(0, 5).map(function (l) { return '<li>' + esc(l.때) + ' · ' + esc(l.누구) + ' — ' + esc(l.글.slice(0, 40)) + '…</li>'; }).join('') + '</ul>' : '';
  }

  P.pl = function () {
    var js = jobs();
    return '<section class="card" id="pl"><div class="ch"><h2>손익 — 주문마다 <small>손익계산서 · 이번에 얼마 벌었나</small></h2>' +
      '<label class="sw"><input type="checkbox" id="taxView"> <b>세금 장부</b>로 보기</label></div>' +
      '<div class="tabs" id="jobTabs">' + js.map(function (j, i) { return '<button data-job="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>' + esc(j.이름) + '</button>'; }).join('') + '<button data-job="all">모두 합</button></div>' +
      '<div id="plOut"></div>' +
      '<h3 class="sub3">주문끼리 견줘 보기</h3><table class="num"><tr><th>주문</th><th>매출</th><th>제작원가</th><th>매출총이익</th><th>영업이익</th><th>이익률</th><th>자재 견적 오차</th></tr>' +
      js.map(function (j) { return '<tr' + (j.영업이익 < 0 ? ' class="neg"' : '') + '><td>' + esc(j.이름) + '<br><small>' + esc(j.기간) + '</small></td><td>' + W(j.매출) + '</td><td>' + W(j.원가) + '</td><td>' + W(j.총이익) + '</td><td>' + W(j.영업이익) + '</td><td>' + j.이익률.toFixed(1) + '%</td><td>' + (j.자재오차 >= 0 ? '+' : '') + j.자재오차.toFixed(1) + '%</td></tr>'; }).join('') +
      '</table><div class="tip"><b>바오밥은 두 장으로 봅니다.</b> 견적 · 주문 이윤을 볼 때는 내 일당을 원가에 넣은 <b>「관리 손익」</b>, 세금 신고는 세무사가 만드는 <b>「재무 손익」</b>. 개인사업자 장부에는 사장 본인 몫이 비용으로 안 잡혀 이익이 더 크게 나옵니다 — 위 「세금 장부로 보기」를 눌러 차이를 봅니다. 자재 견적 오차가 +면 다음 견적의 자재 단가를 올립니다.</div>' + note() + '</section>';
  };
  function paintPL(app, idx) {
    var o = app.querySelector('#plOut'); if (!o) return;
    var js = jobs(), tax = app.querySelector('#taxView').checked, j;
    if (idx === 'all') {
      j = { 이름: '모든 주문', 매출: 0, 재료: 0, 경비: 0, 외주: 0, 내노무: 0, 내일수: 0, 운영비: 0, 경비내용: '', 외주내용: '' };
      js.forEach(function (x) { ['매출', '재료', '경비', '외주', '내노무', '내일수', '운영비'].forEach(function (k) { j[k] += x[k]; }); });
    } else j = js[Number(idx) || 0];
    var mine = tax ? 0 : j.내노무, gp = j.매출 - j.재료 - j.경비 - j.외주 - mine, opi = gp - j.운영비;
    function row(a, b, c, v, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + a + '</td><td><small>' + b + '</small></td><td><small>' + c + '</small></td><td>' + (v == null ? '' : W(v)) + '</td></tr>'; }
    function bar(v) { return j.매출 ? Math.max(0, Math.min(100, v / j.매출 * 100)) : 0; }
    o.innerHTML = '<table class="num pl"><tr><th>줄</th><th>회계 용어</th><th>무엇</th><th>금액</th></tr>' +
      row('매출', '매출액(제작 수익)', '부가세 뺀 주문 금액', j.매출) +
      row('− 재료', '재료비', '자재(부가세 뺀 값)', -j.재료) +
      row('− 경비', '경비', j.경비내용 || '폐기물 · 장비 렌탈', -j.경비) +
      row('− 함께 일한 목수', '외주 노무비', j.외주내용 || '없음', -j.외주) +
      (tax ? row('− 내 일당', '(세금 장부엔 없음)', '개인사업자 본인 몫은 비용 아님', 0, 'dim') : row('− 내 일당', '직접노무비', W(MD.일당) + '원 × ' + j.내일수 + '일 — 제작원가', -j.내노무)) +
      row('= 주문 이윤', '매출총이익', '제작원가를 뺀 돈', gp, 'sum') +
      row('− 운영비', '판매비와 관리비', '공구 닳는 값 · 휴대폰 · 보험 한 달 ' + W(opMonth()) + '원 ÷ ' + MD.월일하는날 + '일 × ' + j.내일수 + '일' + (j.id === 'C' ? '(견적 칸 운영비)' : ''), -j.운영비) +
      row('= 사업이 남긴 돈', '영업이익', tax ? '세금 장부의 이익 — 여기에 종합소득세' : '다음 공구 · 쉬는 날 · 위험에 쓸 돈', opi, 'sum' + (opi < 0 ? ' neg' : '')) +
      '</table><div class="plbar"><span style="width:' + bar(j.재료 + j.경비 + j.외주) + '%" class="b1" title="재료 · 경비 · 외주"></span><span style="width:' + bar(mine) + '%" class="b2" title="내 일당"></span><span style="width:' + bar(j.운영비) + '%" class="b3" title="운영비"></span><span style="width:' + bar(Math.max(0, opi)) + '%" class="b4" title="영업이익"></span></div>' +
      '<p class="legend"><i class="b1"></i>재료 · 경비 · 외주 <i class="b2"></i>내 일당 <i class="b3"></i>운영비 <i class="b4"></i>영업이익 — 매출 100% 중</p>' +
      (tax ? '<div class="alert">세금 장부로 보면 이익이 <b>' + won(j.내노무) + '</b> 더 커 보입니다(내 일당이 빠져서). 견적은 이 숫자로 내지 않습니다.</div>' : '');
  }

  P.dep = function () {
    return '<section class="card" id="dep"><h2>공구 닳는 값 <small>감가상각 · 비싼 공구는 쓰는 햇수로 나눈다 — 칸을 고쳐 보세요</small></h2><div id="depOut"></div></section>';
  };
  function paintDep(app) {
    var o = app.querySelector('#depOut'); if (!o) return;
    var t = tools(), tot = { 한해: 0, 한달: 0, 남은값: 0 };
    o.innerHTML = '<table class="num"><tr><th>공구</th><th>산 값</th><th>산 날</th><th>쓸 햇수</th><th>한 해 닳는 값</th><th>한 달</th><th>지금 남은 값</th><th></th></tr>' +
      t.map(function (x, i) { var r = toolRow(x); tot.한해 += r.한해; tot.한달 += r.한달; tot.남은값 += r.남은값;
        return '<tr><td><input data-t="' + i + '" data-k="이름" value="' + esc(x.이름) + '"></td><td><input class="n" data-t="' + i + '" data-k="산값" inputmode="numeric" value="' + x.산값 + '"></td><td><input data-t="' + i + '" data-k="산날" type="month" value="' + esc(String(x.산날 || '').slice(0, 7)) + '"></td><td><input class="n s" data-t="' + i + '" data-k="햇수" inputmode="numeric" value="' + x.햇수 + '">년</td><td>' + W(r.한해) + '</td><td>' + W(r.한달) + '</td><td>' + W(r.남은값) + '</td><td><button class="mini ghost" data-del="' + i + '">빼기</button></td></tr>'; }).join('') +
      '<tr class="sum"><td>합</td><td></td><td></td><td></td><td>' + W(tot.한해) + '</td><td>' + W(tot.한달) + '</td><td>' + W(tot.남은값) + '</td><td></td></tr></table>' +
      '<div class="row"><button class="mini" id="toolAdd">+ 공구 한 줄</button> <button class="mini ghost" id="toolReset">처음 견본으로</button></div>' +
      '<div class="tip">한 달 닳는 값 <b>' + won(tot.한달) + '</b> → 손익의 <b>운영비</b>에 제작 일수만큼 나눠 넣고, 같은 금액을 「돈 칸」의 <b>공구 · 비상 통장</b>에 모읍니다. 할부로 나가는 돈(통장)과 닳는 값(이익)은 다릅니다 — 테이블쏘는 할부가 6개월이지만 닳는 값은 8년에 나눕니다. 「지금 남은 값」은 재무상태의 자산이 됩니다. <b>바오밥은</b> 회계사무실의 자산 대장을 받아 달마다 나눈 값을 관리 손익 · 재무 손익 둘 다에 넣습니다.</div>';
  }

  P.bs = function () {
    var b = balanceSheet(), mx = Math.max(b.자산합, b.부채합 + Math.max(0, b.자본));
    function list(a) { return a.map(function (x) { return '<li><a href="' + x.href + '">' + esc(x.이름) + '</a> <small>' + esc(x.용어) + '</small><span>' + W(x.값) + '</span></li>'; }).join(''); }
    return '<section class="card" id="bs"><h2>재무상태 <small>재무상태표 · 지금 무엇을 갖고 얼마 빚졌나</small></h2>' +
      '<div class="bsv"><div class="col"><div class="blk a" style="height:' + (b.자산합 / mx * 220) + 'px"><b>자산</b>' + man(b.자산합) + '원</div></div>' +
      '<div class="col"><div class="blk l" style="height:' + (b.부채합 / mx * 220) + 'px"><b>부채</b>' + man(b.부채합) + '원</div><div class="blk e" style="height:' + (Math.max(0, b.자본) / mx * 220) + 'px"><b>자본</b>' + man(b.자본) + '원</div></div>' +
      '<div class="bstxt"><p>자산 = 부채 + 자본</p><p>통장에는 <b>' + won(b.통장) + '</b>이 있지만, 갚을 것을 빼면 <b>진짜 내 몫은 ' + won(b.자본) + '</b>입니다.</p><p class="hint">빚 비율(부채 ÷ 자산) <b>' + (b.부채합 / b.자산합 * 100).toFixed(0) + '%</b> — 높을수록 일이 끊기면 버틸 힘이 약합니다.</p></div></div>' +
      '<div class="bsg"><div><b>자산 — 가진 것 ' + W(b.자산합) + '</b><ul class="bl">' + list(b.자산) + '</ul></div>' +
      '<div><b>부채 — 갚을 것 ' + W(b.부채합) + '</b><ul class="bl">' + list(b.부채) + '</ul></div>' +
      '<div><b>자본 — 진짜 내 몫 ' + W(b.자본) + '</b><ul class="bl"><li>자산 − 부채</li><li>이익이 쌓이면 늘고, 생활비로 꺼내면 줄어듭니다</li><li>은행 · 보증 · 면허 때 상대가 먼저 보는 숫자</li></ul></div></div>' +
      '<p class="hint" style="margin-top:8px">세 번째 장 <b>현금흐름</b>은 「자금일보」 칸에서 봅니다. 공구 칸을 고치면 여기 공구 값도 바뀝니다.</p>' + note() + '</section>';
  };

  P.vat = function () { return '<section class="card" id="vat"><h2>부가세 — 1월 25일에 낼 돈 <small>일반과세 개인사업자 · 7~12월분(견본은 오늘까지)</small></h2><div id="vatOut"></div></section>'; };
  function paintVat(app) {
    var o = app.querySelector('#vatOut'); if (!o) return;
    var v = vat();
    o.innerHTML = '<div class="grid stats">' + stat('매출세액 — 받은 부가세', W(v.매출세액), '원', '보낸 세금계산서') + stat('매입세액 — 낸 부가세', W(v.매입세액), '원', '공제 체크한 것만') +
      stat('낼 부가세', W(Math.max(0, v.낼)), '원', '부가세 통장 ' + W(v.통장) + '원', v.통장 < v.낼 ? 'warn' : 'accent') + '</div>' +
      (v.통장 < v.낼 ? '<div class="alert">부가세 통장이 <b>' + won(v.낼 - v.통장) + '</b> 모자랍니다. 받은 날 1/11을 덜 떼어 둔 것입니다 — <a href="/money#rule">돈 칸의 나누기 계산</a>.</div>' : '') +
      '<div class="vg"><div><h3 class="sub3">매출 — 보낸 세금계산서</h3><table class="num">' + v.매출.map(function (r) { return '<tr><td>' + esc(r.무엇) + '</td><td>' + W(r.세액) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="hint">못 받은 잔금도 세금계산서를 보냈으면 여기 들어갑니다 — <b>못 받은 돈의 부가세도 냅니다.</b></p></div>' +
      '<div><h3 class="sub3">매입 — 공제받을 것을 체크</h3><table class="num">' + v.매입.map(function (r) {
        return '<tr' + (r.공제 ? '' : ' class="dim"') + '><td><label><input type="checkbox" ' + (r.고정 ? 'disabled ' : 'data-ded="' + r.i + '" ') + (r.공제 ? 'checked' : '') + '> ' + esc(r.무엇) + (r.갈래 ? ' <span class="chip">' + esc(r.갈래) + '</span>' : '') + '</label></td><td>' + W(r.세액) + '</td></tr>';
      }).join('') + '</table><p class="hint">과태료 · 금융 수수료는 부가세가 붙지 않아 잠가 두었습니다. 식대 · 개인 지출은 공제가 안 되는 것으로 봅니다(연습용 단순화). 체크를 바꾸면 낼 부가세가 바뀝니다.</p></div></div>' +
      '<div class="tip"><b>바오밥은</b> 세금계산서 · 카드 자료를 모아 신고 전 달에 미리 셈해 보고, 신고는 세무사가 합니다. 실제 공제 여부는 세무서(126) · 세무사와 확인합니다.</div>' + note();
  }

  P.risk = function () {
    var RISKS = [['vat', '부가세를 번 돈으로 센다', '받은 돈의 1/11은 남의 돈', '/vat'], ['bill', '청구한 돈을 받은 돈으로 센다', '「보냈다」와 「받았다」는 다른 칸', '/receive'], ['book', '적어 둔 이익과 통장이 다르다', '다르면 통장이 맞다', '/cash#flow'], ['quote', '견적에서 빠진 줄로 손해 본다', '운반 · 폐기물 · 소모품 · 주차 · 식대 · 보양', '/pl'], ['tool', '공구값을 나눠 보지 않는다', '공구는 몇 년 쓰는 자산 — 닳는 값', '/pl#dep']];
    var pick = localStorage.getItem('mabeop.money.risk') || '';
    return '<section class="card risk" id="risk"><h2>내가 넘어질 곳 하나 <small>바오밥이 돈에서 넘어진 다섯 곳 중</small></h2>' +
      RISKS.map(function (r) { return '<label class="' + (pick === r[0] ? 'on' : '') + '"><input type="radio" name="risk" value="' + r[0] + '"' + (pick === r[0] ? ' checked' : '') + '><span><b>' + esc(r[1]) + '</b><small>' + esc(r[2]) + ' · <a href="' + r[3] + '">이 칸에서 보기 ›</a></small></span></label>'; }).join('') +
      '<p class="hint" style="margin-top:8px">고른 것은 이 브라우저에만 남습니다(연습).</p></section>';
  };
  P.habit = function () {
    return '<section class="card" id="habit"><h2>그곳을 막는 습관 하나 — 예시 중 하나만 고르기 ' + S.tag('ex', '예시') + '</h2>' +
      '<ul><li>잔금이 들어온 날, <b>그 자리에서 1/11을 부가세 통장으로</b> 옮긴다.</li><li>매주 월요일 아침, <b>받을 돈 표</b>를 보고 늦은 돈에 연락한다.</li><li>설치가 끝난 주에 <b>견적 대비 실제 자재비</b>를 견적 칸에 적는다.</li></ul>' +
      '<p class="hint">위 셋은 예시입니다. 습관은 하나만 고릅니다 — 둘 이상이면 지키지 못합니다.</p></section>';
  };
  P.show = function () {
    return '<section class="card warn" id="show"><h2>🎤 발표 때 이 칸을 보여 준다면</h2><p>틀(통장 나누기 · 숫자 셋 · 습관)만 보여 줍니다. <b>진짜 금액 · 손님 이름 · 계좌번호</b>는 화면에 두지 않습니다.</p></section>';
  };

  /* ── 그리기 · 움직임 ───────────────────────────────────── */
  function render(keys) { return keys.map(function (k) { return P[k](); }).join(''); }
  function wire(app) {
    var job = 0;
    function paint() {
      paintFlow(app); paintPL(app, job); paintDep(app); paintVat(app); paintLog(app);
      var si = app.querySelector('#splitIn');
      if (si) { var n = Number(String(si.value).replace(/[^0-9]/g, '')) || 0; app.querySelector('#splitOut').innerHTML = '→ 부가세 통장 <b>' + won(n / 11) + '</b> · 사업 통장에 남는 돈 <b>' + won(n - n / 11) + '</b>'; }
    }
    app.addEventListener('click', function (e) {
      var t = e.target; if (!t) return;
      var key = t.getAttribute('data-sms');
      if (key) {
        var x = receivables().filter(function (r) { return r.key === key; })[0];
        if (x) { app.querySelector('#smsText').value = smsDraft(x); app.querySelector('#smsTo').textContent = '받는 사람: ' + x.손님 + ' (번호는 작업대에만)'; app.querySelector('#smsText').setAttribute('data-who', x.손님); app.querySelector('#smsOk').textContent = '초안입니다 — 읽고 고친 뒤 보내기'; document.getElementById('remind').scrollIntoView({ block: 'center' }); }
        return;
      }
      key = t.getAttribute('data-got');
      if (key) { var p = local('paid', {}); p[key] = MD.기준일; save('paid', p); location.reload(); return; }
      if (t.id === 'smsSend') {
        var tx = app.querySelector('#smsText').value.trim(), who = app.querySelector('#smsText').getAttribute('data-who') || '';
        if (!tx || !who) { app.querySelector('#smsOk').textContent = '위 표에서 「문자 초안」을 먼저 누르세요.'; return; }
        var log = local('smslog', []); log.unshift({ 때: md(MD.기준일) + ' ' + new Date().toTimeString().slice(0, 5), 누구: who, 글: tx }); save('smslog', log);
        app.querySelector('#smsOk').textContent = '견본이라 보내지 않았습니다 — 실제로는 내가 고친 이 글이 문자 업체로 나가고, 아래처럼 기록이 남습니다.'; paintLog(app); return;
      }
      var jb = t.getAttribute('data-job');
      if (jb != null) { job = jb; [].forEach.call(app.querySelectorAll('#jobTabs button'), function (b) { b.classList.toggle('on', b === t); }); paintPL(app, job); return; }
      var del = t.getAttribute('data-del');
      if (del != null) { var a = tools().slice(); a.splice(Number(del), 1); save('tools', a); paint(); return; }
      if (t.id === 'toolAdd') { var b = tools().slice(); b.push({ 이름: '새 공구', 산값: 500000, 산날: MD.기준일.slice(0, 7) + '-01', 햇수: 5 }); save('tools', b); paint(); return; }
      if (t.id === 'toolReset') { localStorage.removeItem('mabeop.money.tools'); paint(); return; }
    });
    app.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.name === 'risk') {
        localStorage.setItem('mabeop.money.risk', t.value);
        [].forEach.call(app.querySelectorAll('.risk label'), function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
        return;
      }
      if (t.id === 'noIn') { paintFlow(app); return; }
      if (t.id === 'taxView') { paintPL(app, job); return; }
      var dd = t.getAttribute('data-ded');
      if (dd != null) { var d = local('ded', {}) || {}; d[dd] = t.checked; save('ded', d); paintVat(app); return; }
      var ti = t.getAttribute('data-t');
      if (ti != null) {
        var a = tools().slice(), k = t.getAttribute('data-k'), v = t.value;
        a[ti] = Object.assign({}, a[ti]); a[ti][k] = k === '산값' || k === '햇수' ? Number(String(v).replace(/[^0-9]/g, '')) || 0 : k === '산날' ? v + '-01' : v;
        save('tools', a); paint(); return;
      }
    });
    app.addEventListener('input', function (e) { if (e.target && e.target.id === 'splitIn') paint(); });
    paint();
    var id = location.hash.slice(1), el = id && /^[a-z]+$/.test(id) ? document.getElementById(id) : null;
    if (el) { el.classList.add('hl'); el.scrollIntoView({ block: 'start' }); setTimeout(function () { el.classList.remove('hl'); }, 2600); }
  }
  /* 다른 칸(홈 등)에서 쓸 수 있게 */
  root.MP = { render: render, wire: wire, data: MD, jobs: jobs, vat: vat, flow: flow, receivables: receivables, balanceSheet: balanceSheet };
})(scope);

export const MP = scope.MP;
