import { cellName, groups, type Cell, type Group } from '../../config/menu.ts';

/* 통계 코드표 — 페이지 · 메뉴 · 단추의 코드값은 모두 여기서 나옵니다(track.js 는 vite.config.ts 가 이 표를 넣어 줌)
 *
 *   페이지         묶음.화면              exam.quiz        menu.ts 에서 저절로
 *   메뉴           menu.묶음.화면         menu.exam.quiz   저절로 (영역 띠는 menu.exam)
 *   머리줄         top.동작               top.back
 *   본문 단추      묶음.화면.body.동작    exam.quiz.body.start
 *   본문 안 이동   묶음.화면.body.to.화면  me.home.body.to.time.time   저절로
 *
 * 단추에 코드 매기기 — 아래 BUTTONS 의 그 화면 줄에 [동작, 이름] 을 적고 단추에 data-track="동작" 을 답니다.
 * React 밖의 화면(계산기 · 옛 스크립트)은 단추를 고치지 않고 셋째 칸에 CSS 선택자를 적습니다(위에서부터 먼저 맞는 것).
 * ★한 번 쓴 코드는 바꾸지 않습니다. 바꾸면 그날부터 다른 단추로 셉니다. 이름(한글)은 언제든 고쳐도 됩니다.
 * 코드는 누구나 볼 수 있으니 뜻이 드러나도 되는 말만 씁니다. */

export type ButtonRule = [key: string, name: string, selector?: string];

/* 화면 이름(slug)이 묶음 이름으로 시작하면 겹치는 앞부분을 뺌 — exam.examdrawing → exam.drawing */
function cellCode(g: Group, c: Cell): string {
  const s = c.slug.startsWith(g.key) && c.slug !== g.key ? c.slug.slice(g.key.length) : c.slug;
  return g.key + '.' + s;
}

/* 주소 → 페이지 코드. 새 창으로 여는 원본(window)과 작업대 판(path)이 둘 다 있으면 작업대 판에 -wb */
export const PAGE_CODES: Record<string, string> = {};
const PAGE_NAMES: Record<string, string> = {};
/* 통계보기의 「메뉴별」 표 — 대메뉴와 그 아래 화면 코드. 메뉴판에 한 줄 늘리면 표에도 저절로 생김 */
export const MENUS: { key: string; title: string; pages: { code: string; name: string; outside: boolean }[] }[] = [];
for (const g of groups) {
  const pages: (typeof MENUS)[number]['pages'] = [];
  for (const c of g.cells) {
    const code = cellCode(g, c), name = `${c.icon} ${cellName(c)}`;
    if (c.window) { PAGE_CODES[c.window] = code; PAGE_NAMES[code] = name; pages.push({ code, name, outside: false }); }
    if (c.path) {
      const own = c.window ? code + '-wb' : code;
      PAGE_CODES[c.path] = own;
      PAGE_NAMES[own] = c.window ? name + ' (작업대 판)' : name;
      pages.push({ code: own, name: PAGE_NAMES[own], outside: false });
    }
    if (c.href && !c.path) { PAGE_CODES[c.href] = code; PAGE_NAMES[code] = name; pages.push({ code, name, outside: true }); }
  }
  MENUS.push({ key: g.key, title: g.title, pages });
}

const TOP: ButtonRule[] = [['fold', '메뉴 접기 · 펼치기'], ['back', '뒤로'], ['fix', '이 화면 고치고 싶어요']];

const SHARE: ButtonRule[] = [
  ['share-copy', '공유 링크 복사', '#share-copy'], ['share-save', '기록에 저장', '#share-save'],
  ['share-load', '최근 기록 불러오기', '.share-load'], ['share-del', '최근 기록 지우기', '.share-del'], ['share-open', '최근 기록 펼치기', '.share-history-head'],
];

/* 주먹장 모양 탭 — 새 창 원본은 세 가지(A · C · D 자리를 A · B · C형으로 부름), 작업대 판은 네 가지 */
const modes = (names: Record<string, string>): ButtonRule[] => Object.entries(names).map(([m, n]) => ['mode-' + n.toLowerCase(), n + '형', `[data-mode="${m}"]`]);

const DOVETAIL: ButtonRule[] = [
  ['male', '숫장부', '[data-previewrole="male"]'], ['female', '암장부', '[data-previewrole="female"]'],
  ['plan', '평면', '[data-previewview="plan"]'], ['iso', '3축', '[data-previewview="iso"]'],
  ['show-each', '각 구간 표시', '[data-view="each"]'], ['show-sum', '누적 치수 표시', '[data-view="cumulative"]'],
  ['show-diagonal', '대각선 보임', '#diagonal-toggle'], ['show-height', '주먹장 높이 보임', '#height-toggle'], ['show-center', '중심선 보임', '#center-toggle'],
  ['show-joint', '주먹장 보임', '#joint-toggle'], ['show-slope', '경사각 보임', '#slope-toggle'], ['show-edge', '좌/우 경사각 보임', '#edge-vertical-toggle'], ['show-miter', '연귀 보임', '#miter-toggle'],
  ['cad', 'CAD 크게 보기', '#figure-fullscreen-toggle'], ['3d', '3D 보기', '#figure-3d-toggle'],
  ['tab-cad', 'CAD 탭', '[data-viewtab="cad"]'], ['tab-3d', '3D 탭', '[data-viewtab="3d"]'],
  ['cad-top', 'CAD 평면도', '[data-cadview="top"]'], ['cad-front', 'CAD 정면도', '[data-cadview="front"]'], ['cad-side', 'CAD 측면도', '[data-cadview="side"]'],
  ['cad-fit', 'CAD 맞춤', '[data-cad="fit"]'], ['cad-zoom', 'CAD 확대 · 축소', '[data-cad="in"],[data-cad="out"]'], ['cad-real', 'CAD 실척', '[data-cad="real"]'],
  ['save-svg', 'SVG 저장', '[data-cad="svg"]'], ['save-dxf', 'DXF 저장', '[data-cad="dxf"]'], ['cad-close', 'CAD 닫기', '#cad-close'], ['cad-inputs', 'CAD 입력값', '#cad-inputs-toggle'],
  ['3d-mate', '3D 짝 부재', '#d3-mate'], ['3d-spread', '3D 벌려 보기', '#d3-spread'], ['3d-zoom', '3D 확대 · 축소', '#d3-in,#d3-out'], ['3d-home', '3D 처음 각도', '#d3-reset'], ['3d-close', '3D 닫기', '#d3-close'], ['3d-inputs', '3D 입력값', '#d3-inputs-toggle'],
  ['reset', '전체 초기화', '#reset'], ['edu', '교육 모드', '#edu-mode'],
  ['step-width', '부재 가로 ±', '[data-target="width"]'], ['step-length', '부재 길이 ±', '[data-target="board-len"]'],
  ['step-height', '주먹장 높이 ±', '[data-count="thick"]'], ['step-angle', '경사각 ±', '[data-count="angle"]'], ['step-offset', '경사 수치 ±', '[data-count="offset"]'],
  ['step-edge', '좌/우 주먹장 길이 ±', '[data-count="edge-len"]'], ['step-count', '개수 ±', '[data-count="ac"],[data-count="bc"],[data-count="cc"]'],
  ['step-joint', '주먹장 길이 ±', '[data-count="ct"],[data-count="dt"]'], ['step-total', '개수 합계 ±', '[data-dstep="total"]'],
  ['step-side', '좌/우 영역 개수 ±', '[data-dstep="side"]'], ['step-side-gap', '좌/우 영역 간격 ±', '[data-count="dsg"]'],
  ['step-mid', '중앙 영역 개수 ±', '[data-dstep="center"]'], ['step-mid-gap', '중앙 영역 간격 ±', '[data-count="dmg"]'],
  ['slope-angle', '기울기 — 경사각', '#slope-mode-angle'], ['slope-offset', '기울기 — 수치', '#slope-mode-offset'], ['slope-ratio', '기울기 — 비율', '#slope-mode-ratio'], ['ratio', '비율 고르기', '[name="slope-ratio"]'],
  ['edge-ends', '좌/우 주먹장 길이 쓰기', '#edge-ends'], ['miter', '연귀 쓰기', '#miter'], ['edge-slope', '좌/우 경사각 쓰기', '#edge-slope'],
  ['m-calc', '계산하기 (폰)', '.show-preview'], ['m-inputs', '입력값 (폰)', '.mobile-input-group-toggle'], ['m-close', '입력값 닫기 (폰)', '.mobile-input-close,.mobile-input-backdrop'],
  ...SHARE,
];

const MATERIAL: ButtonRule[] = [
  ['save-png', 'PNG 저장', '#save-png'], ['save-dxf', 'DXF 저장', '#save-dxf'], ['print', '인쇄', '#save-print'],
  ['mode-material', '자재 효율', '[data-mode="material"]'], ['mode-offcut', '자투리 효율', '[data-mode="offcut"]'],
  ['part-add', '부재 추가', '#add-part'], ['part-reset', '부재 리셋', '#reset-parts'], ['part-del', '부재 지우기', '.part-del'], ['part-swap', '가로세로 바꾸기', '.part-swap'], ['part-grain', '결 방향', '[data-k="grain"]'],
  ['rough-same', '가재단 여유 같게', '#rough-same'], ['inputs', '입력값 열기 · 닫기', '#inputs-toggle,#inputs-backdrop'], ['jogak', '조각컷 열기', '.tool-link'],
  ...SHARE,
];

/* 돈 묶음 공용 부품(money-parts.js) */
const MONEY: ButtonRule[] = [
  ['no-income', '들어올 돈 빼고 보기', '#noIn'], ['sms-draft', '문자 초안', '[data-sms]'], ['got', '받음 표시', '[data-got]'], ['sms-send', '문자 보내기', '#smsSend'],
  ['tax-view', '부가세 보기 바꾸기', '#taxView'], ['job-all', '현장 모두 합', '[data-job="all"]'], ['job', '현장 고르기', '[data-job]'],
  ['tool-del', '공구 빼기', '[data-del]'], ['tool-add', '공구 한 줄 더하기', '#toolAdd'], ['tool-reset', '공구 처음 견본으로', '#toolReset'],
  ['deduct', '공제 고르기', '[data-ded]'], ['risk', '넘어질 곳 고르기', '[name="risk"]'], ['more', '펼치기', 'summary'],
];

const DEMO: ButtonRule[] = [['demo-reset', '처음 모양으로 되돌리기', '#resetDemo'], ['guide', '수업안내문 열기', 'a[href*="session"]']];
const APPS: ButtonRule[] = [['app-customer', '손님 앱 열기', 'a[href*="손님앱"]'], ['app-admin', '관리자 앱 열기', 'a[href*="관리자앱"]']];
const PICK: ButtonRule = ['pick', '건 고르기', 'a[href^="#"]'];

const DOORS: ButtonRule[] = ['가', '나', '다', '라'].map((t, i): ButtonRule => ['door-' + (i + 1), `문 맞춤 ${t}형`]);
const VIEWS: ButtonRule[] = [['view-top', '평면도'], ['view-front', '정면도'], ['view-side', '측면도'], ['view-joint', '문 맞춤']];

/* 시뮬레이터 공용 저장 줄(features/sim) */
const WORKS: ButtonRule[] = [['save', '히스토리에 저장'], ['new', '새로 시작']];
/* 「나만의 가구」 화면들이 함께 쓰는 단추 */
const MAKER: ButtonRule[] = [
  ...WORKS,
  ['step-idea', '아이디어 단계'], ['step-sketch', '스케치 단계'], ['step-size', '사이즈 단계'], ['step-build', '구조 · 짜임 단계'], ['step-assemble', '조립 단계'], ['next', '다음 단계로'],
  ['use', '쓰임 고르기'], ['mood', '느낌 고르기'], ['height', '키 막대'], ['measure', '직접 잰 치수 펼치기'],
  ['view-side', '스케치 옆모습'], ['view-front', '스케치 앞모습'], ['pen', '펜 굵기'], ['guide-person', '사람 보기'],
  ['undo', '한 획 되돌리기'], ['clear', '스케치 모두 지우기'], ['clear-yes', '스케치 지우기 확인'], ['clear-no', '스케치 지우기 취소'],
  ['size-step', '치수 ±'], ['size-slide', '치수 막대'], ['size-reset', '치수 하나 추천값으로'], ['size-reset-all', '치수 모두 추천값으로'], ['overlay', '내 스케치 겹쳐 보기'],
  ['build-step', '굵기 ±'], ['build-slide', '굵기 막대'], ['build-reset', '굵기 하나 추천값으로'], ['build-reset-all', '굵기 모두 추천값으로'], ['stretcher', '버팀대 넣기 · 빼기'],
  ['frame-tenon', '다리 짜임 — 장부'], ['frame-miter', '다리 짜임 — 연귀 장부'], ['frame-dowel', '다리 짜임 — 목심'], ['part', '부재 고르기'],
  ['asm-play', '조립 재생 · 멈춤'], ['asm-prev', '조립 이전 단계'], ['asm-next', '조립 다음 단계'], ['asm-scrub', '조립 진행 막대'], ['asm-step', '조립 순서 고르기'], ['asm-zoom', '조립 확대 · 축소'], ['asm-home', '조립 처음 각도'],
];

const BUTTONS: Record<string, ButtonRule[]> = {
  'me.skills': [['group', '묶음으로 가기']],
  'time.calendar': [['prev', '지난달'], ['today', '오늘'], ['next', '다음 달'], ['mask', '제목 가림 · 보임']],
  'exam.quiz': [
    ['subject', '과목 고르기'], ['mix', '문제 순서 섞기'], ['start', '문제 풀기 시작'], ['answer', '답 고르기'], ['next', '다음 문제'], ['result', '결과 보기'], ['stop', '그만 풀기'],
    ['retry-wrong', '틀린 문제만 다시'], ['retry', '처음부터 다시'], ['subjects', '과목 고르기로'],
  ],
  'exam.tools': [
    ['tab-bring', '가져갈 것 탭'], ['tab-ban', '금지 항목 탭'], ['left-only', '체크 안 한 것만 보기'], ['check', '준비물 체크'],
    ['reset', '체크 모두 풀기'], ['reset-yes', '모두 풀기 확인'], ['reset-no', '모두 풀기 취소'], ['add', '내 항목 더하기'], ['del', '내 항목 지우기'],
    ['qnet-list', '큐넷 지참준비물 열기'], ['qnet-exam', '큐넷 공개문제 열기'],
  ],
  'exam.drawing': [
    ...VIEWS, ...DOORS, ['cad', 'CAD 보기'], ['3d', '3D 보기'], ['part', '부재 고르기'], ['part-list', '부재 크기 · 부재별 목록'], ['close', '크게 보기 닫기'], ['qnet-exam', '큐넷 공개문제 열기'],
    ['zoom', '확대 · 축소'], ['fit', 'CAD 맞춤'], ['real', 'CAD 실척'], ['open-door', '3D 문 열어 보기'], ['spread', '3D 벌려 보기'], ['names', '3D 이름 보기'],
    ['home', '3D 처음 각도'], ['behind', '3D 뒤에서'], ['reveal', '3D 숨긴 부재 다시 보기'], ['reveal-all', '3D 부재 전체 보기'], ['part-group', '3D 부재 묶음 켜고 끄기'], ['part-toggle', '3D 부재 켜고 끄기'], ['part-only', '3D 이 부재만'],
  ],
  'exam.schedule': [
    ['run', '시간 재기 · 일시정지'], ['reset-real', '공정 하나 실제 시간 초기화'], ['rename', '이름 고치기'], ['remove', '공정 삭제'], ['undo', '삭제 · 초기화 되돌리기'], ['add-open', '세부 공정 칸 열기'], ['add', '세부 공정 더하기'],
    ['sound', '소리 알림'], ['notify', '브라우저 알림'], ['sound-test', '소리 들어보기'],
    ['clear-real', '실제 시간 지우기'], ['clear-all', '시간 모두 지우기'], ['restore', '처음 공정으로'], ['ask-yes', '지우기 확인'], ['ask-no', '그대로 두기'],
  ],
  'out.stats': [['menu-open', '메뉴별 펼치기 · 접기'], 
    ['range-1', '기간 — 오늘'], ['range-7', '기간 — 7일'], ['range-30', '기간 — 30일'], ['range-90', '기간 — 90일'], ['refresh', '새로고침'], ['exclude', '이 브라우저 빼기'],
    ['bar', '추이 막대'], ['table', '표로 보기'], ['page', '화면 고르기'], ['page-all', '모든 화면 보기'],
  ],
  'out.mail': [
    ['connect', 'Google 계정 연결'], ['disconnect', '연결 끊기'], ['refresh', '새로고침'], ['filter-primary', '받은편지함'], ['filter-unread', '안 읽음'], ['filter-starred', '별표'], ['filter-all', '전체'],
    ['find', '메일 찾기'], ['open', '지메일에서 열기'], ['more', '더 보기'],
  ],
  'out.inbox': [
    ['quote-new', '견적 만들기', '[data-q]'], ['del', '문의 지우기', '[data-del]'], ['photo', '사진 받음 체크', '[data-f]'], ['more', '답장 초안 · 현장 확인표 펼치기', 'summary'], ...DEMO,
  ],
  'make.proposal': [
    ...DEMO, ...APPS,
    ['requests', '확인 안 한 손님 요청', '[data-goreq]'], ['sample', '견본 그림 넣기', '[data-dimg],[data-demo],[data-phdemo]'], ['row-del', '줄 빼기', '[data-rdel],[data-sdel],[data-cdel],[data-odel]'],
    ['row-add', '줄 더하기', '[data-radd],[data-sadd],[data-cadd],[data-oadd]'], ['way', '추천 방식 고르기', '[data-way]'], ['photo-public', '사진 공개', '[data-phpub]'], ['photo-del', '사진 빼기', '[data-phdel]'],
    ['reply', '손님 요청 답 저장', '[data-rqsave]'], PICK, ['preview', '손님 화면 · 홈페이지 보기', 'a[target="_blank"]'],
  ],
  'money.quote': [
    ...DEMO, ...APPS,
    ['add-material', '재료 더하기', '[data-add="재료"]'], ['add-labor', '노무 더하기', '[data-add="노무"]'], ['add-expense', '경비 더하기', '[data-add="경비"]'], ['add-actual', '실비 더하기', '[data-add="실비"]'], ['row-del', '줄 지우기', '[data-rm]'],
    ['send', '고객 앱으로 견적 보내기', '[data-send]'], ['unsend', '초안으로 되돌리기', '[data-unsend]'], ['del', '견적 지우기', '[data-del]'], ['estimate', '고객용 견적 화면 열기', 'a[href*="#/estimate/"]'],
    ['cost-tab', '원가 탭 바꾸기', '[data-ctab]'], ['cost-close', '원가 기록 닫기', '[data-sel=""]'], ['cost-open', '원가 기록 열기', '[data-sel]'], ['cost-add', '원가 줄에 넣기', '[data-addcost]'], ['cost-edit', '원가 바꾸기', '[data-edit]'], ['cost-void', '원가 취소', '[data-void]'], ['cost-fix', '원가 확정', '[data-fin]'],
    ['pay', '입금 기록', '[data-pay]'], PICK,
  ],
  'money.contract': [
    ...DEMO, ...APPS, ['pay-add', '대금 한 줄 더하기', '#padd'], ['pay-del', '대금 줄 빼기', '[data-pdel]'], ['save', '초안 저장', '#save'], ['send', '한집 앱으로 보내기', '#send'], ['unsend', '초안으로 되돌리기', '#unsend'], PICK,
  ],
  'money.asset': [['hide', '숫자 가림', '.hidebtn'], ['reset', '처음 견본으로', '#reset'], ...MONEY],
  'calc.dovetail': [...modes({ A: 'A', C: 'B', D: 'C' }), ...DOVETAIL],
  'calc.dovetail-wb': [...modes({ A: 'A', B: 'B', C: 'C', D: 'D' }), ...DOVETAIL],
  'calc.material': MATERIAL,
  'sim.history': [
    ['load', '저장 불러오기'], ['history-more', '이전 저장 더 보기'], ['save-del', '저장 지우기'], ['save-del-yes', '저장 지우기 확인'], ['save-del-no', '저장 지우기 취소'],
  ],
  'sim.mychair': [
    ...MAKER, ['arms', '팔걸이 넣기 · 빼기'], ['guide-chair', '추천 의자 밑그림 보기'], ['back-slats', '등받이 세로 살'], ['back-rails', '등받이 가로대'],
    ['seat-button', '앉는 판 — 나무 단추'], ['seat-screw', '앉는 판 — 나사'], ['seat-glue', '앉는 판 — 본드'], ['rail-tenon', '등받이 짜임 — 장부'], ['rail-dowel', '등받이 짜임 — 목심'], ['asm-back', '조립 뒤에서'],
  ],
  'sim.mytable': [
    ...MAKER, ['people', '앉는 사람 수'], ['guide-table', '추천 테이블 밑그림 보기'], ['leg-straight', '다리 곧게'], ['leg-taper', '다리 아래로 가늘게'],
    ['top-button', '상판 — 나무 단추'], ['top-clip', '상판 — Z 철물'], ['top-screw', '상판 — 나사'], ['asm-under', '조립 아래에서'],
  ],
};
for (const p of ['money', 'cash', 'receive', 'pl', 'bs', 'vat']) BUTTONS['money.' + p] = MONEY;

/* track.js 에 넣을 표 — 주소별 코드와, 선택자로 찾는 단추 */
export const trackTable = {
  pages: PAGE_CODES,
  rules: Object.fromEntries(Object.entries(BUTTONS).map(([p, list]) => [p, list.filter((b) => b[2]).map(([key, , selector]) => [key, selector])]).filter(([, l]) => l.length)),
};

export const pageCodeName = (code: string): string | undefined => PAGE_NAMES[code];

/* 클릭 코드 → 한글 이름. 표에서 사라진 옛 코드는 undefined */
export function clickName(code: string): string | undefined {
  if (code.startsWith('menu.')) {
    const rest = code.slice(5);
    return PAGE_NAMES[rest] ?? groups.find((g) => g.key === rest)?.title.concat(' 묶음 열기');
  }
  if (code.startsWith('top.')) return TOP.find((b) => b[0] === code.slice(4))?.[1];
  const [page, key] = code.split('.body.');
  if (!key) return undefined;
  if (key.startsWith('to.')) { const n = PAGE_NAMES[key.slice(3)]; return n && `${n} 화면으로`; }
  return BUTTONS[page]?.find((b) => b[0] === key)?.[1];
}
