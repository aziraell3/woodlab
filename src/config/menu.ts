/* 작업대 지도 — 하나뿐인 지도
 *
 * 메뉴판 · 라우트 · 홈 · 작업대 지도가 모두 이 파일만 읽습니다. 두 군데에 적으면 반드시 어긋납니다.
 * 칸을 하나 늘리려면 — src/pages/ 에 화면을 만들고, 여기 알맞은 묶음에 한 줄, src/pages/registry.ts 에 slug 한 줄.
 *
 * 칸 한 줄에 적는 것
 *   path     React 화면 주소
 *   href     외부 주소. path 가 있으면 무시합니다
 *   window   메뉴에서 누르면 이 주소를 새 창으로 엽니다. path 의 React 화면은 주소로 그대로 남습니다
 *   status   done=다 만듦 · planned=아직
 *   usage    live=실제로 씀 · idle=만들었는데 안 씀  ← 상태와 따로 봅니다. 다 만들고 안 쓰는 칸이 생기기 때문입니다
 *   fill     hand=내가 적음 · auto=화면이 계산함
 *   session  이 칸이 열리는 AI 수업 회차
 * 놀이 규칙 — 쓰이는 칸은 남기고, 안 쓰는 칸(idle)은 접습니다. 칸만 많은 작업대는 창고가 됩니다.
 */

export type CellStatus = 'done' | 'planned';
export type CellUsage = 'live' | 'idle';
export type CellFill = 'hand' | 'auto';

export interface Cell {
  slug: string;
  label: string;
  /** 묶음 안의 소제목 — 같은 이름끼리 이어서 적으면 메뉴판에서 한데 묶임 */
  part?: string;
  icon: string;
  path?: string;
  href?: string;
  window?: string;
  status: CellStatus;
  usage: CellUsage;
  fill: CellFill;
  session: number;
  what: string;
}

export interface Group {
  key: string;
  title: string;
  short: string;
  icon: string;
  cells: Cell[];
}

export const STATUS_LABEL: Record<CellStatus, string> = { done: '다 만듦', planned: '예정' };
export const USAGE_LABEL: Record<CellUsage, string> = { live: '씀', idle: '안 씀' };
export const FILL_LABEL: Record<CellFill, string> = { hand: '내가 적음', auto: '화면이 계산' };

export const groups: Group[] = [
  { key: 'me', title: '나', short: '나', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6', cells: [
    { slug: 'home', label: '홈 · 이번 주', icon: '🧭', path: '/', status: 'done', usage: 'live', fill: 'auto', session: 2,
      what: '이번 주에 볼 것만 모이는 자리 — 아래 칸들에서 저절로 모인다' },
    { slug: 'map', label: '작업대 지도', icon: '🗺', path: '/map', status: 'done', usage: 'live', fill: 'auto', session: 2,
      what: '내 작업대의 칸 전체 — 무엇이 채워졌고 무엇이 비었나' },
    { slug: 'history', label: '고친 기록', icon: '🌳', path: '/history', status: 'done', usage: 'live', fill: 'hand', session: 5,
      what: '언제 · 무엇을 · 얼마나 고쳤나 — 작업대가 자라는 기록(바오밥 작업대 「병합 현황」의 1인판). 고칠 때마다 클로드가 한 줄 남긴다' },
    { slug: 'skills', label: '스킬 현황', icon: '🧠', path: '/skills', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '클로드 코드에서 부를 수 있는 스킬 한눈에 — 내가 만든 것($짠돌 · $배포) · 묶음별 스킬 수 · 설치된 스킬 이름(src/data/skills.ts 사본)' },
  ] },
  { key: 'time', title: '시간', short: '시간', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', cells: [
    { slug: 'time', label: '시간 집계', icon: '⏱️', path: '/time', status: 'done', usage: 'live', fill: 'hand', session: 2,
      what: '한 주에 내 시간이 어디로 갔나 — 「모르는 시간」은 화면이 계산한다' },
    { slug: 'calendar', label: '내 일정', icon: '📆', path: '/calendar', status: 'done', usage: 'live', fill: 'auto', session: 2,
      what: '구글 캘린더 일정을 월 달력으로 — 클로드가 읽어 온 사본 · 제목 가리기 기본 (2회차에 연결)' },
  ] },
  { key: 'make', title: '만들기', short: '만들기', icon: 'M3 17l12-12 4 4-12 12H3zM7 13l2 2M10 10l2 2', cells: [
    { slug: 'works', label: '만든 가구', icon: '🪑', path: '/works', status: 'done', usage: 'live', fill: 'hand', session: 4,
      what: '내가 만든 가구 · 나무 · 걸린 시간 · 어려웠던 것 — 홈페이지의 재료' },
    { slug: 'proposal', label: '제안서', icon: '📐', path: '/proposal', status: 'done', usage: 'live', fill: 'hand', session: 6,
      what: '서명된 견적에 공간 그림 · 제작 순서와 기간 · 손님이 고를 것을 붙여 링크 하나로 — 바오밥 한집 고객 링크를 줄인 모양' },
  ] },
  { key: 'care', title: '챙길 것', short: '챙길 것', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', cells: [
    { slug: 'dates', label: '챙길 날짜', icon: '📅', path: '/dates', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '놓치면 되돌릴 수 없는 날짜만 — 남은 날(D-day)은 화면이 센다' },
    { slug: 'accounts', label: '내 계정', icon: '🔑', status: 'planned', usage: 'idle', fill: 'hand', session: 3,
      what: '깃허브 · Vercel · 수파베이스 — 가입한 이메일과 날짜만(비밀번호는 적지 않음)' },
  ] },
  { key: 'exam', title: '기능사', short: '기능사', icon: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14L7 21l5-3 5 3-1.5-7', cells: [
    { slug: 'quiz', label: '기능사 문제', icon: '📝', path: '/quiz', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '가구제작기능사 필기 연습 — 과목 고르기 · 한 문제씩 풀고 바로 정답과 해설 · 점수와 틀린 문제 다시 풀기(src/data/quiz.ts, 직접 쓴 문제)' },
    { slug: 'examtools', label: '실기 준비물', icon: '🧰', path: '/exam-tools', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '가구제작기능사 실기에 가져갈 도구 체크 — 큐넷 지참준비물 23가지(2026년 3회) · 금지 항목 탭 · 내 항목 더하기(체크는 이 브라우저에만)' },
    { slug: 'examdrawing', label: '기능사 도면', icon: '📐', path: '/exam-drawing', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '가구제작기능사 공개과제 「소형수납장」 — 평면도 · 정면도 · 측면도 · 문 맞춤 네 가지를 치수대로 · 부재 크기 · CAD 보기 · 3D(벌려 보기 · 부재별)' },
    { slug: 'examschedule', label: '공정표', icon: '⏳', path: '/exam-schedule', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '가구제작기능사 실기 6시간 나누기 — 재단 · 몸통 · 문짝 · 조립 마인드맵 · 계획과 실제 시간 · 누적 · 시간이 다 되면 소리와 알림(이 브라우저에만)' },
  ] },
  { key: 'out', title: '밖으로', short: '밖으로', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', cells: [
    { slug: 'homepage', label: '내 홈페이지', icon: '🌐', href: 'https://ai.baobabgroup.kr/mabeop-demo', status: 'done', usage: 'live', fill: 'auto', session: 3,
      what: '내 계정으로 올린 홈페이지 — 「만든 가구」가 실적으로 저절로 실림' },
    { slug: 'admin', label: '한집 관리자', icon: '🔧', status: 'done', usage: 'live', fill: 'auto', session: 6,
      what: '한집 관리자용 앱(나 · 작업 폰) — 오늘 할 일 · 공정 상태 · 손님 요청 답 · 제작 사진 · 작업 일지. 바꾼 것이 손님 앱에 바로 보임' },
    { slug: 'app', label: '한집 손님', icon: '📱', status: 'done', usage: 'live', fill: 'auto', session: 6,
      what: '한집 손님용 앱 — 맡긴(서명한) 손님이 쓰는 앱 — 공정 · 고르기 · 요청 · 사진. 작업대에서 눌러 손님 화면을 그대로 봅니다(손님이 보낸 요청은 「제안서」 칸 「손님 요청」으로)' },
    { slug: 'search', label: '검색 현황', icon: '🔍', path: '/search', status: 'done', usage: 'live', fill: 'auto', session: 4,
      what: '구글에서 내 홈페이지가 얼마나 보이고 어떤 검색어로 눌렸나 — 서치콘솔 「실적」을 옮겨 온 칸(합계 · 클릭률 · 평균 순위는 화면이 계산)' },
    { slug: 'stats', label: '통계보기', icon: '📈', path: '/stats', status: 'done', usage: 'live', fill: 'auto', session: 8,
      what: '어느 화면에 얼마나 들어오고 무엇을 눌렀나 — 진입 · 클릭 · 머문 시간 · 들어온 곳을 저절로 모음(src/features/stats/track.js). 입력한 글과 숫자는 모으지 않음' },
    { slug: 'mail', label: '메일함', icon: '✉️', path: '/mail', status: 'done', usage: 'live', fill: 'auto', session: 2,
      what: '지메일을 이 화면에서 바로 읽는다 — 읽기만 · 답장 · 보내기는 지메일에서. 연결 권한은 이 탭의 메모리에만 (서버에 저장 안 함)' },
    { slug: 'inbox', label: '문의함', icon: '📨', path: '/inbox', status: 'done', usage: 'live', fill: 'auto', session: 5,
      what: '홈페이지 「견적 요청」으로 들어온 문의 — 단계 · 답장 초안 · 현장 확인표 · 하루 넘게 방치 경고. 지금은 맛보기(이 브라우저), 수파베이스에서 가져오는 법은 3 · 4회차' },
  ] },
  { key: 'calc', title: '계산기', short: '계산기', icon: 'M6 3h12v18H6zM9 7h6M9 11h1M12 11h1M15 11h0M9 14h1M12 14h1M9 17h1M12 17h1M15 14v3', cells: [
    { slug: 'dovetail', label: '주먹장', icon: '🪚', path: '/dovetail', window: '/calc/dovetail.html', status: 'done', usage: 'live', fill: 'auto', session: 8,
      what: '주먹장 계산기 — 개수 · 간격 · 경사(경사각 · 수치 · 비율 1:8~1:5)로 대각선 분할 · 누적 치수 · 작도 · CAD(SVG/DXF)' },
    { slug: 'material', label: '자재계산', icon: '🪵', window: '/calc/material.html', status: 'done', usage: 'live', fill: 'auto', session: 8,
      what: '자재 계산기 — 원판 크기 · 부재 치수 · 개수로 일자 재단 배치 · 톱날 두께 · 가재단 여유 · 가재단 치수 · PNG/DXF' },
  ] },
  { key: 'sim', title: '시뮬레이터', short: '시뮬레이터', icon: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', cells: [
    { slug: 'simhistory', label: '히스토리', icon: '🗂️', path: '/sim-history', status: 'done', usage: 'live', fill: 'auto', session: 8,
      what: '시뮬레이터에서 저장한 것 모두 — 작품별로 묶어 새것부터 · 단계마다 적음 표시 · 불러오면 그 가구의 화면으로 넘어가 이어 쓰기' },
    { slug: 'mychair', label: '의자', part: '나만의 가구', icon: '🪑', path: '/my-chair', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '앉을 사람의 몸에 맞춰 의자 하나를 설계 — 아이디어 · 스케치(실제 크기 사람 위에 그리기) · 사이즈(휴먼스케일 추천 치수와 맞음 확인) · 구조 · 짜임(굵기 · 맞춤을 고르면 부재 재단 치수) · 조립(부재가 순서대로 맞물리는 3D). 이 브라우저에만 저장' },
    { slug: 'mytable', label: '테이블', part: '나만의 가구', icon: '🍽️', path: '/my-table', status: 'done', usage: 'live', fill: 'hand', session: 8,
      what: '식탁 · 책상 · 소파 테이블 · 작업대를 설계 — 아이디어(쓰임 · 사람 수 · 키) · 스케치 · 사이즈(팔꿈치 높이와 무릎 자리로 추천 치수) · 구조 · 짜임(상판 고정 · 부재 재단 치수) · 조립(3D). 이 브라우저에만 저장' },
    { slug: 'mynightstand', label: '협탁', part: '나만의 가구', icon: '🛏️', status: 'planned', usage: 'idle', fill: 'hand', session: 8, what: '나만의 협탁 설계 — 준비 중' },
    { slug: 'myavcabinet', label: 'AV장', part: '나만의 가구', icon: '📺', status: 'planned', usage: 'idle', fill: 'hand', session: 8, what: '나만의 AV장 설계 — 준비 중' },
  ] },
  { key: 'money', title: '돈', short: '돈', icon: 'M3 7h18v12H3zM3 11h18M7 15h3', cells: [
    { slug: 'money', label: '돈 칸', icon: '💰', path: '/money', status: 'done', usage: 'live', fill: 'hand', session: 7,
      what: '돈 묶음의 첫 칸 — 견본 숫자 한눈에(누르면 아래 칸으로) · 통장 나누기 규칙 · 내가 넘어질 곳 하나 · 습관 하나' },
    { slug: 'cash', label: '자금일보', icon: '📅', path: '/cash', status: 'done', usage: 'live', fill: 'hand', session: 7,
      what: '매일 아침 숫자 셋(잔액 · 이번 주 나갈 돈 · 받을 돈) · 클로브로 자동으로 받는 길 · 다음 달 돈 길(날짜순) · 새는 돈 네 갈래' },
    { slug: 'receive', label: '받을 돈', icon: '📥', path: '/receive', status: 'done', usage: 'live', fill: 'hand', session: 7,
      what: '계약서 대금 단계(계약금 · 잔금)에서 오는 받을 돈 · 늦은 돈 독촉 문자(초안 → 고침 → 내가 보내기)' },
    { slug: 'pl', label: '손익', icon: '📊', path: '/pl', status: 'done', usage: 'live', fill: 'hand', session: 7,
      what: '현장별 손익(매출 · 제작원가 · 매출총이익 · 판관비 · 영업이익) · 공구 닳는 값(감가상각)' },
    { slug: 'bs', label: '재무상태', icon: '⚖️', path: '/bs', status: 'done', usage: 'live', fill: 'hand', session: 7,
      what: '자산(통장 · 받을 돈 · 공구) · 부채(카드값 · 할부 · 낼 부가세) · 자본(진짜 내 몫)' },
    { slug: 'vat', label: '부가세', icon: '🏛', path: '/vat', status: 'done', usage: 'live', fill: 'hand', session: 7,
      what: '매출세액 − 매입세액 = 낼 부가세 · 못 받은 돈의 부가세도 낸다' },
    { slug: 'asset', label: '내 자산', icon: '🏠', path: '/asset', status: 'done', usage: 'live', fill: 'hand', session: 7,
      what: '우리 집 순자산 한 숫자 · 추세(마감 안 한 달) · 세 숫자 신호등 · 무엇으로 · 누구 이름으로 · 매달 30분 마감 · 가림 단추 — 건축반 2기 「내 자산」 수업. 진짜 숫자는 내 컴퓨터에만' },
    { slug: 'quote', label: '견적', icon: '🧾', path: '/quote', status: 'done', usage: 'live', fill: 'hand', session: 5,
      what: '문의 한 건을 재료비 · 노무비 · 운영비 · 사업이윤 + 부가세로 쌓고(로스율 · 불량은 내 몫), 고객이 링크에서 「계약 진행」(견적 확정)하면 금액이 잠긴다 — 바오밥 작업대 견적을 줄인 모양' },
    { slug: 'contract', label: '계약서', icon: '✍️', path: '/contract', status: 'done', usage: 'live', fill: 'hand', session: 6,
      what: '견적이 확정되면 계약서(제작 · 설치 기간 · 대금 · 하자 · 특약)를 만들어 한집 앱으로 보내고, 손님은 앱에서 읽고 손 서명한다 — 금액은 확정한 견적 그대로' },
  ] },
];

export function allCells(): Cell[] {
  return groups.flatMap((g) => g.cells);
}

export function findCell(slug: string): { group: Group; cell: Cell } | null {
  for (const group of groups) {
    const cell = group.cells.find((c) => c.slug === slug);
    if (cell) return { group, cell };
  }
  return null;
}

export function findCellByPath(path: string): { group: Group; cell: Cell } | null {
  for (const group of groups) {
    const cell = group.cells.find((c) => c.path && (c.path === path || (c.path !== '/' && path.startsWith(c.path + '/'))));
    if (cell) return { group, cell };
  }
  return null;
}

/* 화면 밖에서 부르는 이름 — 「의자」만으로는 어느 칸인지 모르므로 소제목을 붙임 */
export const cellName = (c: Cell): string => (c.part ? `${c.part} › ${c.label}` : c.label);

export function isOpen(cell: Cell): boolean {
  return cell.status === 'done' && Boolean(cell.path || cell.href || cell.window);
}
