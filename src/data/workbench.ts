/* 내 작업대 — 자료 파일
 *
 * 이 파일 하나가 작업대의 「자료」 전부입니다. 화면(홈 · 시간 집계 · 만든 가구 · 챙길 날짜)은 모두 여기를 읽습니다.
 * 「태중」은 가상 인물입니다. 실제 사람 · 금액과 관계없습니다.
 * 숫자를 두 곳에 적지 않습니다. 「모르는 시간」 · 「D-day」처럼 계산할 수 있는 것은 적지 않고 화면이 셉니다.
 */

export interface Owner { name: string; workbenchName: string; intro: string }
export interface Area { name: string; description: string; color: string }
/* hours 의 키는 areas 의 name 과 같아야 합니다 */
export interface TimeLog { week: string; hours: Record<string, number> }
/* photo 는 public/images 아래 파일 이름 (예: 'images/트레이.jpg'). 비워 두면 자리만 보입니다 */
export interface Work { name: string; wood: string; finishedOn: string; duration: string; hardPart: string; photo: string }
export interface SearchQuery { query: string; impressions: number; clicks: number; position: number }
export interface SearchStats { basis: string; queries: SearchQuery[] }
/* example 은 「예시 날짜」 표시 — 내 것으로 바꿀 때 지웁니다 */
export interface DueDate { date: string; what: string; ifMissed: string; example?: boolean }
/* cells = 손댄 칸의 slug · newCells = 이번에 처음 만든 칸 · added/removed = 바뀐 줄 수 */
export interface ChangeLogEntry { date: string; what: string; why: string; cells: string[]; newCells: string[]; added: number; removed: number }
export interface WeeklyReviewItem { item: string; where: string }

export interface WorkbenchData {
  owner: Owner;
  awakeHoursPerDay: number;
  areas: Area[];
  timeLogs: TimeLog[];
  works: Work[];
  searchStats: SearchStats;
  dueDates: DueDate[];
  changeLog: ChangeLogEntry[];
  weeklyReview: WeeklyReviewItem[];
}

export const workbench: WorkbenchData = {
  owner: { name: '태중', workbenchName: '태중 작업대', intro: '가구 PBL 14기 훈련생 — 가상 인물입니다' },

  /* 하루에 깨어 있는 시간 — 「모르는 시간」을 셀 때 씁니다 (하루 × 7일 − 영역 합계) */
  awakeHoursPerDay: 16,

  /* 내 시간이 가는 곳 — 이번 주에 실제로 시간을 쓴 것만. 처음엔 3개 */
  areas: [
    { name: '훈련', description: '실습 · 수업', color: '#3A8FB7' },
    { name: '자기공부', description: '기능사 필기 · 도면', color: '#C67B3C' },
    { name: '주말 알바', description: '카페 주말 근무', color: '#3f7a52' },
  ],

  /* 시간 집계 — 한 주에 한 줄. 최근 주를 맨 위에 */
  timeLogs: [
    { week: '10/26~11/1', hours: { 훈련: 40, 자기공부: 3, '주말 알바': 12 } },
    { week: '10/19~10/25', hours: { 훈련: 40, 자기공부: 1, '주말 알바': 12 } },
  ],

  works: [
    { name: '원목 트레이', wood: '오크', finishedOn: '2026-10-08', duration: '6시간', hardPart: '손잡이 홈 깊이를 맞추기', photo: '' },
    { name: '사이드 테이블', wood: '월넛', finishedOn: '2026-10-24', duration: '14시간', hardPart: '장부 맞춤이 헐거워 다시 깎음', photo: '' },
    { name: '짜맞춤 연습 — 주먹장', wood: '라왕', finishedOn: '2026-10-30', duration: '4시간', hardPart: '톱질 선을 끝까지 지키기', photo: '' },
  ],

  /* 검색 현황 — 구글 서치콘솔 「실적」에서 검색어 표를 내려받아 옮겨 적습니다(합계 · 클릭률 · 평균 순위는 화면이 계산). 모두 가상 숫자 */
  searchStats: { basis: '가상 마법 · 서치콘솔 실적(지난 28일) 모양 · 구글은 2~3일 늦게 확정', queries: [
    { query: '안성 원목 가구', impressions: 360, clicks: 5, position: 10.8 },
    { query: '평택 주문제작 가구', impressions: 210, clicks: 8, position: 6.9 },
    { query: '짜맞춤 식탁', impressions: 150, clicks: 6, position: 8.2 },
    { query: '원목 책장 제작', impressions: 130, clicks: 3, position: 11.5 },
    { query: '마법 가구', impressions: 90, clicks: 11, position: 1.9 },
  ] },

  /* 챙길 날짜 — 놓치면 되돌릴 수 없는 날짜만. 자격시험 날짜는 큐넷(q-net.or.kr)에서 확인 */
  dueDates: [
    { date: '2027-02-24', what: '과정 수료 — 출석률 유지', ifMissed: '수료 불가 · 장려금 정산' },
    { date: '2026-11-20', what: '가구제작기능사 원서 접수', ifMissed: '다음 회차까지 몇 달 기다림', example: true },
    { date: '2026-11-07', what: '다음 실습 목재 주문 마감', ifMissed: '실습 재료 없음', example: true },
  ],

  /* 고친 기록 — 작업대를 고칠 때마다 한 줄(오래된 것부터 아래로 쌓음) */
  changeLog: [
    { date: '2026-11-03', what: '작업대 처음 만들기 — 홈 · 작업대 지도 · 시간 집계 · 내 일정 · 일 메일', why: '내 시간과 일을 한곳에서 보려고', cells: ['home', 'map', 'time', 'calendar', 'mail'], newCells: ['home', 'map', 'time', 'calendar', 'mail'], added: 640, removed: 0 },
    { date: '2026-11-05', what: '시간 집계에 「모르는 시간」 막대 넣기', why: '한 주에 어디로 가는지 모르는 시간이 많아서', cells: ['time'], newCells: [], added: 42, removed: 12 },
    { date: '2026-11-10', what: '내 홈페이지 「마법」을 작업대에 연결', why: '홈페이지와 작업대를 오가려고', cells: ['homepage', 'map'], newCells: ['homepage'], added: 36, removed: 2 },
    { date: '2026-11-17', what: '만든 가구 칸 만들기 — 가구 · 나무 · 걸린 시간 · 어려웠던 것', why: '홈페이지 소개글 재료를 모으려고', cells: ['works'], newCells: ['works'], added: 180, removed: 0 },
    { date: '2026-11-17', what: '검색 현황 칸 만들기 — 서치콘솔 검색어 표', why: '손님이 어떤 말로 찾아오는지 보려고', cells: ['search'], newCells: ['search'], added: 210, removed: 0 },
    { date: '2026-11-19', what: '만든 가구에 사진 자리 넓히기', why: '사진이 작아 잘 안 보여서', cells: ['works'], newCells: [], added: 25, removed: 8 },
    { date: '2026-11-24', what: '문의함 · 견적 칸 만들기 — 홈페이지 주문 신청이 문의함으로', why: '문의 → 견적 → 서명을 한 줄로 이으려고', cells: ['inbox', 'quote', 'homepage'], newCells: ['inbox', 'quote'], added: 740, removed: 30 },
    { date: '2026-11-24', what: '고친 기록 칸 만들기(이 칸)', why: '작업대가 자라는 모습을 보려고', cells: ['history', 'map'], newCells: ['history'], added: 150, removed: 0 },
    { date: '2026-12-08', what: '돈 칸을 하위 칸으로 나누기 — 자금일보 · 받을 돈 · 손익 · 재무상태 · 부가세', why: '한 장에 다 있어 찾기 어려워서 — 바오밥 작업대 「경영 · 자금」처럼', cells: ['money', 'cash', 'receive', 'pl', 'bs', 'vat'], newCells: ['cash', 'receive', 'pl', 'bs', 'vat'], added: 0, removed: 0 },
    { date: '2026-12-08', what: '돈 칸 점검 — 부가세는 부가세 통장에서 · 운영비는 공구 대장에서 계산 · 과태료 · 수수료는 공제 잠금', why: '수업의 통장 나누기 · 감가상각과 숫자가 어긋나서', cells: ['cash', 'pl', 'vat'], newCells: [], added: 0, removed: 0 },
    { date: '2026-12-08', what: '「내 자산」 칸 — 순자산 · 추세 · 세 숫자 신호등 · 매달 마감 · 가림 단추', why: '건축반 2기에서 한 개인 자산 수업을 7회차 선택 가지로 — 견본부터', cells: ['asset'], newCells: ['asset'], added: 0, removed: 0 },
    { date: '2026-12-14', what: '계산기 묶음 만들기 — 주먹장 계산기를 작업대에서 열기', why: '만든 주먹장 계산기를 작업대 메뉴에서 바로 쓰려고', cells: ['dovetail', 'map'], newCells: ['dovetail'], added: 40, removed: 0 },
    { date: '2026-12-14', what: '작업대를 React로 옮기기 시작 — 틀 · 홈 · 작업대 지도', why: 'Vercel · 수파베이스에 올리고 화면을 부품으로 관리하려고', cells: ['home', 'map'], newCells: [], added: 0, removed: 0 },
    { date: '2026-12-14', what: '「일 메일」을 「메일함」으로 — 지메일을 화면에서 바로 읽기(읽기만)', why: '클로드가 옮겨 적은 사본 대신 진짜 메일을 보려고', cells: ['mail'], newCells: [], added: 0, removed: 0 },
    { date: '2026-12-14', what: '주먹장 계산기를 React 화면으로 옮기기 · 아직 안 옮긴 옛 화면도 배포본에 넣기', why: '배포본에서 「계산기 › 주먹장」이 「없는 화면」으로 나와서', cells: ['dovetail'], newCells: [], added: 0, removed: 0 },
    { date: '2026-12-15', what: '주먹장 개수 상한(19개) 없애기', why: 'D형에서 19개보다 많이 넣을 수 없어서', cells: ['dovetail'], newCells: [], added: 0, removed: 0 },
    { date: '2026-12-15', what: '주먹장 부재 가로 입력줄 — ±버튼을 양쪽 묶음으로 붙이고 입력칸 화살표를 없애 숫자가 잘 보이게', why: '±버튼이 자리를 차지해 가운데 숫자가 거의 안 보여서', cells: ['dovetail'], newCells: [], added: 0, removed: 0 },
    { date: '2026-12-15', what: '남은 칸을 모두 React 화면으로 — 시간 · 날짜 · 가구 · 고친 기록 · 검색 · 일정은 새로 쓰고, 돈 묶음 · 문의 · 견적 · 제안서 · 계약서는 옛 스크립트를 담아 옮김', why: '메뉴를 누르면 옛 html 파일이 열려서', cells: ['time', 'dates', 'works', 'history', 'search', 'calendar', 'money', 'cash', 'receive', 'pl', 'bs', 'vat', 'asset', 'inbox', 'quote', 'proposal', 'contract'], newCells: [], added: 0, removed: 0 },
    { date: '2026-12-17', what: '「기능사 문제」 칸 — 가구제작기능사 필기 연습 30문항 · 과목 고르기 · 바로 정답과 해설 · 틀린 문제 다시 풀기', why: '기능사 필기 공부를 작업대에서 하려고', cells: ['quiz', 'map'], newCells: ['quiz'], added: 282, removed: 0 },
    { date: '2026-12-24', what: '「실기 준비물」 칸 — 큐넷 지참준비물 23가지 체크 · 챙길 것 · 금지 항목 탭 · 내 항목 더하기', why: '실기 시험에 가져갈 도구를 빠뜨리지 않으려고', cells: ['examtools', 'map'], newCells: ['examtools'], added: 309, removed: 0 },
    { date: '2026-12-24', what: '「기능사 도면」 칸 — 공개과제 소형수납장을 치수대로 다시 그림 · 문 맞춤 가 · 나 · 다 · 라형 · 부재 크기 · CAD 보기 · 3D 벌려 보기 · 부재별 보기', why: '실기 도면의 치수를 확대해 가며 확인하려고', cells: ['examdrawing', 'map'], newCells: ['examdrawing'], added: 1479, removed: 0 },
    { date: '2026-12-24', what: '「공정표」 칸 — 실기 6시간을 공정마다 계획 · 실제 시간 재기 · 누적 · 만료 알림. 「기능사」 묶음을 새로 만들어 기능사 문제 · 실기 준비물 · 기능사 도면을 옮김', why: '시험 시간을 공정별로 관리하고 기능사 화면을 한곳에 모으려고', cells: ['examschedule', 'quiz', 'examtools', 'examdrawing', 'map'], newCells: ['examschedule'], added: 501, removed: 0 },
    { date: '2026-12-24', what: '왼쪽 메뉴 접기 — 영역 띠는 남기고 화면 목록만 숨김 · 영역을 누르면 목록이 잠깐 뜸 · 접은 상태 기억', why: '메뉴가 화면을 많이 차지해서', cells: ['map'], newCells: [], added: 70, removed: 6 },
    { date: '2026-12-24', what: '로고 바꿈 — 가운데 중(中)을 화이트오크 · 월넛 두 색으로 엮은 모양, 메뉴에서 52 → 40px', why: '눈에 덜 띄고 짜맞춤처럼 보이게', cells: ['map'], newCells: [], added: 6, removed: 8 },
    { date: '2026-12-29', what: '「통계보기」 칸 — 화면 · 메뉴마다 진입 · 클릭 · 머문 시간을 저절로 모아 기간별로 보기(계산기 새 창 포함) · 페이지 · 메뉴 · 단추 코드값', why: '어느 화면을 실제로 쓰는지 알려고', cells: ['stats', 'map'], newCells: ['stats'], added: 880, removed: 84 },
    { date: '2026-12-29', what: '「시뮬레이터」 묶음과 「나만의 의자」 칸 — 아이디어 · 스케치(실제 크기 사람 위에 그리기) · 사이즈(몸 치수로 추천값과 맞는 범위 계산)', why: '내 몸에 맞는 의자를 아이디어부터 치수까지 이어서 설계하려고', cells: ['mychair', 'map'], newCells: ['mychair'], added: 739, removed: 0 },
    { date: '2026-12-29', what: '「나만의 의자」 저장과 히스토리 — 한 단계만 적어도 저장 · 불러와 이어 쓰기 · 단계 메모. 다음에 만들 협탁 · 테이블도 함께 쓰는 공용 기능', why: '모든 단계를 한 번에 적지 않고 기억나는 대로 적어 두었다가 더하려고', cells: ['mychair'], newCells: [], added: 260, removed: 20 },
    { date: '2026-12-29', what: '「나만의 의자」 4단계 구조 · 짜임 — 굵기 · 버팀대 · 등받이 모양을 정하고 장부 · 연귀 장부 · 목심을 고르면 부재별 재단 치수가 나옴', why: '몸에 맞춘 치수를 실제로 만들 부재로 이어 가려고', cells: ['mychair'], newCells: [], added: 582, removed: 0 },
    { date: '2026-12-29', what: '「시뮬레이터 › 히스토리」 칸 — 저장한 것을 메뉴 하나로 모음 · 불러오면 그 가구의 화면으로 전환', why: '의자 · 협탁 · 테이블을 한곳에서 찾아 바로 이어 쓰려고', cells: ['simhistory', 'mychair', 'map'], newCells: ['simhistory'], added: 100, removed: 50 },
    { date: '2026-12-29', what: '저장 메모를 이름처럼 — 불러오면 메모가 그대로 들어옴 · 그대로 저장하면 덮어쓰기 · 바꾸면 새로 저장', why: '불러온 저장이 어느 것인지 보이고, 같은 저장을 이어서 고치려고', cells: ['mychair', 'simhistory'], newCells: [], added: 30, removed: 15 },
    { date: '2026-12-29', what: '「나만의 의자」 5단계 조립 — 부재가 순서대로 맞물리는 3D · 단계별 재생 · 돌려 보기. 팔걸이 짜임과 부딪히던 등받이 가로대는 비켜 놓음', why: '만들기 전에 끼우는 순서와 짜임이 들어가는 방향을 눈으로 확인하려고', cells: ['mychair'], newCells: [], added: 566, removed: 15 },
    { date: '2026-12-29', what: '「나만의 의자」 밑그림 다시 그림 — 사람은 마네킹 외곽선으로, 의자는 구조 · 짜임의 실제 부재 모양으로 · 500mm 진한 눈금', why: '밑그림이 막대 사람처럼 조잡해 그 위에 의자를 그리기 어려워서', cells: ['mychair'], newCells: [], added: 140, removed: 85 },
    { date: '2026-12-29', what: '「나만의 의자」를 「나만의 가구」로 바꾸고 의자 · 테이블 · 협탁 · AV장 카테고리로 나눔 — 의자만 열림, 나머지는 준비 중', why: '의자 말고 다른 가구도 같은 자리에서 설계하려고', cells: ['mychair', 'map'], newCells: [], added: 50, removed: 12 },
    { date: '2026-12-29', what: '「나만의 가구 › 테이블」 — 식탁 · 책상 · 소파 테이블 · 작업대를 다섯 단계로 설계 · 팔꿈치 높이와 무릎 자리로 추천 치수 · 상판 고정 방법 · 3D 조립. 의자와 화면 틀을 함께 씀', why: '의자에 맞는 테이블도 몸에서 시작해 설계하려고', cells: ['mytable', 'simhistory'], newCells: ['mytable'], added: 900, removed: 250 },
  ],

  /* 이번 주 검토 — 주 1회 10분. 「이번 주에 무엇을 바꿀까」 하나만 */
  weeklyReview: [
    { item: '자기공부가 1시간 → 3시간으로 늘었지만, 기능사 필기까지 넉넉하지 않다', where: '시간 집계' },
    { item: '모르는 시간이 한 주 50시간이 넘는다 — 어디로 가는지 하루만 적어 보기', where: '시간 집계' },
  ],
};
