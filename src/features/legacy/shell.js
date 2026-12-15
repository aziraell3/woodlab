/* 옛 화면 스크립트가 쓰던 Shell 도우미 중 HTML 문자열을 만드는 것만 — 메뉴판 · 머리줄은 React(Shell.tsx)가 그립니다 */

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
function tag(cls, t) { return '<span class="tag ' + cls + '">' + esc(t) + '</span>'; }

/* 카드(작업대 Card) · 숫자 카드(작업대 StatCard) */
function card(title, body, more, count) {
  return '<section class="card">' + (title || more ? '<div class="ch">' + (title ? '<h2>' + title + (count != null ? '<small>' + count + '건</small>' : '') + '</h2>' : '') + (more ? '<a class="more" href="' + esc(more.href) + '">' + esc(more.label) + ' ›</a>' : '') + '</div>' : '') + body + '</section>';
}
function stat(label, value, unit, sub, tone, href) {
  const b = '<span class="l">' + label + '</span><span class="v' + (tone ? ' ' + tone : '') + '">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</span>' + (sub ? '<span class="s">' + sub + '</span>' : '');
  return href ? '<a class="stat" href="' + esc(href) + '">' + b + '</a>' : '<div class="stat">' + b + '</div>';
}

export const Shell = { esc, tag, card, stat };
