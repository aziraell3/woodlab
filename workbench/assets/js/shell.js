/* [AI 생성 초안 - 검토 전] 내 작업대 예시 — 공용 틀 (메뉴판 · 머리줄 · 제목줄 · 계산 도우미)
 * ★바오밥 작업대(ERP)의 모양을 본떴습니다 — 왼쪽 숲빛 「영역 띠」를 누르면 옆 칸에 그 영역의 화면 목록이 나옵니다(작업대 PortalSidebar).
 *   화면 위에는 「영역 › 화면」 위치와 제목(작업대 PageHeader), 머리줄 오른쪽에는 갈색 「이 화면 고치고 싶어요」(작업대 「이 화면 불편해요」).
 * 이 파일은 고칠 일이 거의 없습니다. 자료는 data/data.js, 칸 목록 · 영역은 data/map.js 에서 바꿉니다.
 */
(function (root) {
  'use strict';
  var D = root.WB, M = root.MAP;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function allCells() { var a = []; M.groups.forEach(function (g) { g.cells.forEach(function (c) { a.push(c); }); }); return a; }
  function findCell(slug) { var r = null; M.groups.forEach(function (g) { g.cells.forEach(function (c) { if (c.slug === slug) r = { g: g, c: c }; }); }); return r; }
  function open(c) { return c.href && c.status === 'done'; }

  /* 한 주 계산 — 영역별 시간, 합계, 모르는 시간(하루 깨어 있는 시간 × 7 − 합계) */
  function week(w) {
    var areas = D.영역.map(function (a) { return { 이름: a.이름, 색: a.색 || '#6b7280', 시간: Number(w[a.이름]) || 0 }; });
    var sum = areas.reduce(function (t, a) { return t + a.시간; }, 0);
    var awake = (Number(D.하루_깨어있는_시간) || 16) * 7;
    return { 주: w.주, areas: areas, 합: sum, 깨어있는: awake, 모르는: Math.max(0, awake - sum) };
  }
  /* 시간 막대 — 영역 색 + 모르는 시간(빗금) */
  function bar(wk) {
    var h = wk.areas.map(function (a) { return '<span title="' + esc(a.이름) + ' ' + a.시간 + '시간" style="width:' + (a.시간 / wk.깨어있는 * 100) + '%;background:' + a.색 + '"></span>'; }).join('');
    h += '<span class="unknown" title="모르는 시간 ' + wk.모르는 + '시간" style="width:' + (wk.모르는 / wk.깨어있는 * 100) + '%"></span>';
    var lg = wk.areas.map(function (a) { return '<i style="background:' + a.색 + '"></i>' + esc(a.이름) + ' ' + a.시간; }).join('') + '<i class="unknown"></i>모르는 시간 ' + wk.모르는;
    return '<div class="bar">' + h + '</div><div class="legend">' + lg + ' (시간)</div>';
  }
  /* 남은 날 — 오늘 기준 */
  function dday(s) {
    var d = new Date(s + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0);
    if (isNaN(d)) return { txt: '날짜 확인', past: false, n: 99999 };
    var n = Math.round((d - t) / 86400000);
    return { n: n, past: n < 0, txt: n === 0 ? '오늘' : n > 0 ? 'D-' + n : '지남' };
  }
  function tag(cls, t) { return '<span class="tag ' + cls + '">' + esc(t) + '</span>'; }
  var ST = { done: '다 만듦', planned: '예정' }, US = { live: '씀', idle: '안 씀' }, FL = { hand: '내가 적음', auto: '화면이 계산' };

  /* 카드(작업대 Card) · 숫자 카드(작업대 StatCard) */
  function card(title, body, more, count) {
    return '<section class="card">' + (title || more ? '<div class="ch">' + (title ? '<h2>' + title + (count != null ? '<small>' + count + '건</small>' : '') + '</h2>' : '') + (more ? '<a class="more" href="' + esc(more.href) + '">' + esc(more.label) + ' ›</a>' : '') + '</div>' : '') + body + '</section>';
  }
  function stat(label, value, unit, sub, tone, href) {
    var b = '<span class="l">' + label + '</span><span class="v' + (tone ? ' ' + tone : '') + '">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</span>' + (sub ? '<span class="s">' + sub + '</span>' : '');
    return href ? '<a class="stat" href="' + esc(href) + '">' + b + '</a>' : '<div class="stat">' + b + '</div>';
  }

  /* 영역 띠 아이콘(선 그림 24×24) — map.js 묶음에 icon 이 없으면 기본 모양 */
  var ICON_DEFAULT = 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z';
  var MAP_ICON = 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14';
  function svg(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }

  function cellsHtml(g, cur) {
    return g.cells.map(function (c) {
      if (open(c)) return '<a class="' + (c.slug === cur ? 'on' : '') + '" href="' + esc(c.href) + '"><span style="all:unset">' + c.icon + '</span>' + esc(c.label) + '</a>';
      return '<span title="' + esc(c.what) + '"><i>' + c.icon + '</i>' + esc(c.label) + '<small>' + c.session + '회차</small></span>';
    }).join('');
  }

  /* 화면 시작 — <body data-slug="..."> 의 칸을 메뉴판에서 켜고, render(app) 로 본문을 그린다 */
  function boot(title, sub, render) {
    var cur = document.body.getAttribute('data-slug') || '';
    var here = findCell(cur);
    var pick = here ? here.g : M.groups[0];
    var home = findCell('home'), homeHref = home && home.c.href ? home.c.href : 'index.html';
    var mapCell = findCell('map'), mapHref = mapCell && mapCell.c.href ? mapCell.c.href : 'map.html';
    document.title = title + ' — ' + D.주인.작업대이름;

    var rail = '<nav class="rail" aria-label="영역"><a class="mark" href="' + esc(homeHref) + '" title="' + esc(D.주인.작업대이름) + ' 처음으로"><img src="/favicon.svg" alt="' + esc(D.주인.작업대이름) + '"></a>' +
      M.groups.filter(function (g) { return g.key !== 'me'; }).map(function (g) {
        return '<button type="button" data-g="' + esc(g.key) + '" class="' + (g === pick ? 'on' : '') + '" title="' + esc(g.title) + '">' + svg(g.icon || ICON_DEFAULT) + '<span>' + esc(g.short || g.title) + '</span></button>';
      }).join('') +
      '<span class="sp"></span><a class="ri' + (cur === 'map' ? ' on' : '') + '" href="' + esc(mapHref) + '" title="작업대 지도 — 칸 전체">' + svg(MAP_ICON) + '<span>작업대 지도</span></a></nav>';
    var panel = '<div class="panel"><a class="brand" href="' + esc(homeHref) + '"><b>' + esc(D.주인.작업대이름) + '</b><span>' + esc(D.주인.소개) + '</span></a>' +
      '<input type="search" id="find" placeholder="화면 찾기 (예: 시간, 날짜)" aria-label="화면 이름으로 찾기">' +
      '<h2 id="gtitle">' + esc(pick.title) + '</h2><div class="cells" id="cells">' + cellsHtml(pick, cur) + '</div>' +
      '<p class="hint">🔒 칸은 AI 수업 회차마다 하나씩 열립니다. 칸을 늘리는 법은 「작업대 지도」 맨 아래에.</p></div>';
    var crumb = here ? '<div class="crumb"><b>' + esc(here.g.title) + '</b> › ' + esc(here.c.label) + '</div>' : '';
    var fix = '<div class="fixbox" id="fixbox"><b>이 화면을 고치고 싶으면 — 클로드 코드에게 말로 시킵니다.</b> 바오밥 직원들이 작업대의 「이 화면 불편해요」로 화면을 고쳐 가는 것과 같습니다.' +
      '<pre>' + esc(D.주인.이름) + '_작업대 폴더의 「' + esc(here ? here.c.label : title) + '」 화면에서 [고치고 싶은 것]을 [이렇게] 바꿔 줘. 다른 화면은 건드리지 마.</pre></div>';

    document.body.innerHTML = '<div class="layout"><aside class="sidebar">' + rail + panel + '</aside><div class="main">' +
      '<div class="topbar"><button class="back" type="button" onclick="history.back()">‹ 뒤로</button><div class="right"><span>' + esc(D.주인.이름) + '</span><button class="btn-fix" type="button" id="fixbtn">이 화면 고치고 싶어요</button></div></div>' + fix +
      '<div class="content"><div class="ph"><div>' + crumb + '<h1>' + esc(title) + '</h1><p>' + sub + '</p></div></div><div id="app"></div>' +
      '<div class="foot">🔒 이 작업대는 내 컴퓨터에만 있습니다. 학원에 오지 않고, 강사도 보지 않습니다. · 자료 = data/data.js · 칸 목록 = data/map.js · 모양은 바오밥 작업대를 본떴습니다 · [AI 생성 초안 - 검토 전]</div></div></div></div>';

    /* 영역 띠 — 누르면 옆 칸에 그 영역의 화면 목록(화면을 옮기지 않는다) */
    Array.prototype.forEach.call(document.querySelectorAll('.rail button'), function (b) {
      b.addEventListener('click', function () {
        var g = M.groups.filter(function (x) { return x.key === b.getAttribute('data-g'); })[0];
        Array.prototype.forEach.call(document.querySelectorAll('.rail button'), function (x) { x.classList.toggle('on', x === b); });
        document.getElementById('gtitle').textContent = g.title;
        document.getElementById('cells').innerHTML = cellsHtml(g, cur);
      });
    });
    /* 모바일 영역 띠 가로 스크롤 — 더 있는 쪽을 흐리게, 지금 영역 단추가 보이게, 마우스 휠도 가로로 */
    (function () {
      var rail = document.querySelector('.rail');
      if (!rail) return;
      var fade = function () {
        var max = rail.scrollWidth - rail.clientWidth;
        rail.classList.toggle('more-l', max > 1 && rail.scrollLeft > 1);
        rail.classList.toggle('more-r', max > 1 && rail.scrollLeft < max - 1);
      };
      var on = rail.querySelector('button.on');
      if (on && rail.scrollWidth > rail.clientWidth) rail.scrollLeft = on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2;
      rail.addEventListener('scroll', fade, { passive: true });
      window.addEventListener('resize', fade);
      rail.addEventListener('wheel', function (e) {
        if (rail.scrollWidth <= rail.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        rail.scrollLeft += e.deltaY; e.preventDefault();
      }, { passive: false });
      fade();
    })();
    /* 화면 찾기 */
    document.getElementById('find').addEventListener('input', function () {
      var q = this.value.trim();
      if (!q) { document.getElementById('gtitle').textContent = pick.title; document.getElementById('cells').innerHTML = cellsHtml(pick, cur); return; }
      var hits = [];
      M.groups.forEach(function (g) { g.cells.forEach(function (c) { if ((c.label + ' ' + c.what).indexOf(q) >= 0) hits.push({ g: g, c: c }); }); });
      document.getElementById('gtitle').textContent = '「' + q + '」 찾기';
      document.getElementById('cells').innerHTML = hits.length ? hits.map(function (h) { return cellsHtml({ cells: [h.c] }, cur).replace('</a>', ' <small style="margin-left:auto;color:#8a8f96;font-size:12px">' + esc(h.g.title) + '</small></a>'); }).join('') : '<p class="hint">맞는 화면이 없습니다.</p>';
    });
    document.getElementById('fixbtn').addEventListener('click', function () { document.getElementById('fixbox').classList.toggle('open'); });
    render(document.getElementById('app'));
  }

  root.Shell = { boot: boot, esc: esc, week: week, bar: bar, dday: dday, tag: tag, card: card, stat: stat, allCells: allCells, ST: ST, US: US, FL: FL };
})(window);
