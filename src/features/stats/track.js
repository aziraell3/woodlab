/* 통계 수집 스크립트 — 작업대(React)와 계산기 단독 페이지가 함께 쓰는 한 장. 주소는 /track.js
 * vite.config.ts 가 수파베이스 주소와 공개 키를 채워 내주고, 모든 페이지에 저절로 붙입니다.
 *
 * 모으는 것   진입(view) · 클릭(click) · 화면을 실제로 보고 있던 시간(stay)
 * 코드값      페이지 · 메뉴는 저절로, 단추는 codes.ts 의 표로 매깁니다. 코드가 있으면 글자는 보내지 않고, 없으면 단추 글자로 셉니다
 * 안 모으는 것 입력한 글 · 주소의 ? 와 # 뒤 · 숫자(모두 # 로) · 돈/손님/메일/일정 화면의 단추 글자 · 기기 지문
 * 저장        운영은 수파베이스, 내 컴퓨터(localhost)는 이 브라우저의 localStorage */
(() => {
  'use strict';
  const URL_ = '__STAT_URL__', KEY = '__STAT_KEY__';
  const CODES = '__STAT_CODES__';
  const PRIVATE = /^\/(mail|calendar|inbox|quote|proposal|contract|money|cash|receive|pl|bs|vat|asset)(\/|$)/;
  const LOCAL_MAX = 3000, IDLE = 30 * 60000;
  const isLocal = !URL_ || !KEY || /^(localhost|127\.0\.0\.1|\[::1\])$|\.(localhost|test)$/.test(location.hostname);

  const read = (store, k) => { try { return store.getItem(k); } catch { return null; } };
  const write = (store, k, v) => { try { store.setItem(k, v); } catch { /* 저장이 막히면 넘어감 */ } };
  const isOff = () => navigator.webdriver || navigator.globalPrivacyControl || read(localStorage, 'wb-stat-off') === '1';
  const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

  /* 방문자 = 이 브라우저의 임의 번호 · 방문 = 30분 넘게 쉬면 새로 */
  let visitor = read(localStorage, 'wb-stat-id');
  if (!visitor) { visitor = uuid(); if (!isOff()) write(localStorage, 'wb-stat-id', visitor); }
  let memory = '';
  function session() {
    const [id, last] = (read(localStorage, 'wb-stat-visit') || memory).split('|');
    const now = Date.now();
    const cur = id && now - Number(last) < IDLE ? id : uuid();
    memory = cur + '|' + now;
    write(localStorage, 'wb-stat-visit', memory);
    return cur;
  }

  let queue = [], timer = 0;
  function add(kind, data) {
    if (isOff()) return;
    queue.push({ kind, path, page: CODES.pages[path], visitor, session: session(), ...data });
    if (queue.length >= 20) flush();
    else if (!timer) timer = setTimeout(flush, 1500);
  }
  function flush() {
    clearTimeout(timer);
    timer = 0;
    if (!queue.length) return;
    const events = queue;
    queue = [];
    if (isLocal) {
      let all = [];
      try { all = JSON.parse(read(localStorage, 'wb-stats')) || []; } catch { /* 깨진 기록은 새로 시작 */ }
      const at = Date.now();
      write(localStorage, 'wb-stats', JSON.stringify([...all, ...events.map((e) => ({ at, ...e }))].slice(-LOCAL_MAX)));
      return;
    }
    fetch(URL_ + '/rest/v1/rpc/stat_track', {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify({ events }),
    }).catch(() => { /* 통계가 막혀도 화면은 그대로 */ });
  }

  /* ── 진입 · 머문 시간 ── */
  const clean = (p) => p.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1').slice(0, 120);
  let path = clean(location.pathname), since = 0;
  function stayEnd() {
    const ms = since ? Math.round(performance.now() - since) : 0;
    since = 0;
    if (ms >= 500) add('stay', { ms: Math.min(ms, IDLE) });
  }
  const stayStart = () => { if (!since && document.visibilityState === 'visible') since = performance.now(); };
  function view(source) {
    add('view', { source, device: matchMedia('(max-width:820px)').matches ? 'mobile' : 'pc' });
    stayStart();
  }
  function moved() {
    const next = clean(location.pathname);
    if (next === path) return;
    stayEnd();
    path = next;
    view();
  }
  for (const m of ['pushState', 'replaceState']) {
    const orig = history[m];
    history[m] = function (...a) { const r = orig.apply(this, a); moved(); return r; };
  }
  addEventListener('popstate', moved);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') stayStart();
    else { stayEnd(); flush(); }
  });
  addEventListener('pagehide', () => { stayEnd(); flush(); });

  /* ── 클릭 ── */
  const squash = (s) => (s || '').replace(/\s+/g, ' ').trim().replace(/\d+/g, '#').slice(0, 40);
  function areaOf(el) {
    if (el.closest('.sidebar,.calc-nav')) return '메뉴';
    if (el.closest('.topbar')) return '머리줄';
    return '본문';
  }
  /* 단추에 적힌 data-track → 코드표의 선택자 → 작업대 화면으로 가는 링크 순서로 코드를 찾음 */
  function codeOf(el, area) {
    const page = CODES.pages[path];
    const head = area === '메뉴' ? 'menu.' : area === '머리줄' ? 'top.' : page && page + '.body.';
    if (!head) return undefined;
    const key = el.getAttribute('data-track') || (area === '본문' && (CODES.rules[page] || []).find((r) => el.matches(r[1]))?.[0]);
    if (key) return head + key;
    if (!el.matches('a[href]')) return undefined;
    const to = CODES.pages[el.origin === location.origin ? clean(el.pathname) : el.href.split('#')[0]];
    if (!to || (area === '본문' && to === page)) return undefined;
    return head + (area === '메뉴' ? '' : 'to.') + to;
  }
  document.addEventListener('click', (e) => {
    /* 키보드로 누른 것은 세고, 스크립트가 만든 클릭은 세지 않음 */
    if (!e.isTrusted || !(e.target instanceof Element)) return;
    const el = e.target.closest('[data-track],a[href],button,summary,[role=button],[role=tab],input[type=checkbox],input[type=radio],input[type=submit],input[type=button]');
    if (!el) return;
    const area = areaOf(el), code = codeOf(el, area);
    if (code) { add('click', { area, code }); return; }
    const kind = el.matches('a') ? '링크' : el.matches('input[type=checkbox],input[type=radio]') ? '선택' : '단추';
    let label;
    if (area === '본문' && PRIVATE.test(path)) label = `(가린 ${kind})`;
    else label = squash(el.getAttribute('aria-label') || el.innerText || el.closest('label')?.innerText || el.labels?.[0]?.innerText || el.title || el.value);
    add('click', { area, label: label || `(이름 없는 ${kind})` });
  }, true);

  /* 처음 들어온 곳 — 다른 사이트면 그 주소, 없으면 직접. 작업대 안에서 옮긴 것은 비움 */
  let source = 'direct';
  try { if (document.referrer) { const u = new URL(document.referrer); source = u.origin === location.origin ? undefined : u.hostname; } } catch { /* 직접으로 봄 */ }
  if (performance.getEntriesByType('navigation')[0]?.type === 'reload') source = undefined;
  view(source);

  /* 통계보기 화면이 씀 */
  window.wbStats = { isLocal, flush };
})();
