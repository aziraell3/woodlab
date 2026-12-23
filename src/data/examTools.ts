/* 가구제작기능사 실기 준비물
 *
 * no 가 있는 품목 = 큐넷 「수험자 지참준비물」 2026년 기능사 3회 · 가구제작기능사 목록 그대로(번호 · 규격 · 수량).
 * no 가 없는 품목 = 그 목록에 없는 것. 시험 볼 때 따로 챙기면 좋은 것을 더한 것.
 * 회차가 바뀌면 큐넷에서 다시 확인해 EXAM_TOOLS_SOURCE 와 함께 고칩니다. id 는 체크 저장에 쓰이므로 바꾸지 않습니다.
 */

export interface ExamTool {
  id: string;
  no?: number;
  name: string;
  spec?: string;
  qty?: string;
  note?: string;
}

export interface ExamToolGroup {
  title: string;
  items: ExamTool[];
}

export const EXAM_TOOLS_SOURCE = {
  round: '2026년 기능사 3회',
  checked: '2026-12-24',
  listUrl: 'https://www.q-net.or.kr/rcv013.do?id=rcv01312&gSite=Q&gId=',
  problemUrl: 'https://www.q-net.or.kr/cst006.do?id=cst00602&gSite=Q&brdId=Q006&code=1204&artlSeq=5011121',
};

export const examToolGroups: ExamToolGroup[] = [
  { title: '재기 · 금긋기', items: [
    { id: 'caliper', no: 1, name: '버니어캘리퍼스', spec: '200(1/10~1/20)mm', qty: '1개' },
    { id: 'bevel', no: 2, name: '자유자, 자유각도자', spec: '목공용', qty: '1개' },
    { id: 'square', no: 3, name: '조합자, 직각자, 연귀직각자', spec: '목공용', qty: '1개' },
    { id: 'steel-rule', no: 4, name: '철자(눈금형)', spec: '150/300/600mm', qty: '1개' },
    { id: 'tape', no: 5, name: '줄자', spec: '2m', qty: '1개' },
    { id: 'template', no: 6, name: '템플릿', spec: 'Ø3~60mm', qty: '1개' },
    { id: 'compass', no: 7, name: '컴퍼스', spec: '제도용', qty: '1개' },
    { id: 'gauge', no: 15, name: '그무개', spec: '목공용', qty: '1개' },
  ] },
  { title: '톱 · 끌 · 대패', items: [
    { id: 'back-saw', no: 11, name: '등대기톱', spec: '240mm', qty: '1개' },
    { id: 'ryoba-saw', no: 12, name: '양날톱', spec: '240mm', qty: '6개', note: '큐넷 목록에 수량이 6으로 적혀 있음 — 수량은 임의' },
    { id: 'coping-saw', no: 14, name: '실톱', spec: '실톱날, 실톱대 포함', qty: '1개' },
    { id: 'chisels', no: 10, name: '평끌 세트', spec: '3~24mm', qty: '1개' },
    { id: 'planes', no: 13, name: '평대패', spec: '대, 중, 소', qty: '1개' },
  ] },
  { title: '조립', items: [
    { id: 'hammer', no: 16, name: '망치', spec: '목공용', qty: '1개' },
    { id: 'tightener', no: 17, name: '조임쇠', spec: '목공용', qty: '1개' },
    { id: 'clamp', no: 18, name: '클램프', spec: '목공용', qty: '1개' },
    { id: 'screwdriver', no: 19, name: '손 드라이버', spec: '경첩 나사못 체결용', qty: '1개' },
  ] },
  { title: '전동공구', items: [
    { id: 'router', no: 8, name: '루터, 트리머', spec: '루터, 트리머 비트 포함', qty: '1개', note: '안전장치와 집진장치가 달려 있어야 함' },
    { id: 'drill', no: 9, name: '충전드릴, 전동드릴', spec: '드릴, 드라이버 비트 포함', qty: '1개', note: '안전장치와 집진장치가 달려 있어야 함' },
    { id: 'outlet', no: 23, name: '콘센트', spec: '220V, 5m 내외', qty: '1개' },
  ] },
  { title: '안전 · 복장', items: [
    { id: 'mask', no: 20, name: '방진마스크', spec: '산업안전용', qty: '1개' },
    { id: 'goggles', no: 21, name: '보안경', spec: '안전보호용', qty: '1개' },
    { id: 'workwear', no: 22, name: '작업복', spec: '작업용', qty: '1착' },
  ] },
  { title: '큐넷 목록 밖 — 따로 챙길 것', items: [
    { id: 'id-card', name: '신분증' },
    { id: 'ticket', name: '수험표' },
    { id: 'pencil', name: '연필 · 지우개', note: '금긋기와 도면 보기용' },
    { id: 'shoes', name: '안전화', note: '발등을 덮는 신발' },
  ] },
];

/* 가져가면 안 되는 것 — 큐넷 지참공구목록 안내문(2026년 3회)과 공개문제 PDF(2023.02.28 등록),
 * 큐넷 「원서접수시 유의사항」(전자기기 · 부정행위, 2026-12-24 확인)을 근거로 함.
 * 순간접착제는 이름이 나오지 않지만, 접착제(초산비닐수지)가 지급재료이고 지급된 것 말고 다른 재료를 쓰면 채점에서 빠지므로 넣음 */
export const examBanGroups: ExamToolGroup[] = [
  { title: '목공기계', items: [
    { id: 'no-table-saw', name: '둥근톱 기계', note: '목공기계는 시험장에 있는 것만 씀' },
    { id: 'no-planer', name: '자동대패' },
    { id: 'no-trimmer-table', name: '트리머 테이블', note: '손에 들고 쓰는 트리머는 가져가도 됨' },
    { id: 'no-router-table', name: '루터 테이블', note: '손에 들고 쓰는 루터는 가져가도 됨' },
    { id: 'no-bench-machine', name: '작업대에 설치하거나 만들어 온 휴대용 목공기계' },
  ] },
  { title: '지그 · 보조도구', items: [
    { id: 'no-fixture', name: '과제 치수에 맞춘 보조도구', note: '직접 만든 것도, 산 것도 안 됨' },
    { id: 'no-holder', name: '과제의 특정 가공용으로 만든 고정물' },
    { id: 'no-jig', name: '특정 각도 · 치수로 고정된 지그', note: '45도 · 90도 지그는 가져가도 됨. 다만 쓰기 전에 감독위원에게 확인' },
  ] },
  { title: '재료 · 접착제', items: [
    { id: 'no-material', name: '따로 가져온 재료', note: '목재 · 경첩 · 나사 · 손잡이 · 다보 모두 시험장에서 줌. 다른 재료를 쓰면 채점에서 빠짐' },
    { id: 'no-super-glue', name: '순간접착제', note: '접착제는 시험장에서 줌(초산비닐수지). 목공본드도 가져갈 필요 없음' },
    { id: 'no-filler', name: '눈메움제(우드필러)', note: '홈 · 틈새 · 흠집을 메우면 채점에서 빠짐' },
  ] },
  { title: '연마도구', items: [
    { id: 'no-sanding', name: '사포 · 샌더 등 연마도구', note: '연마도구는 일절 못 씀. 마감은 손대패로' },
  ] },
  { title: '조건에 안 맞는 공구', items: [
    { id: 'no-unsafe', name: '안전장치나 집진장치가 없는 전동공구' },
    { id: 'no-jigsaw', name: '직소기', note: '지참공구목록에 없음. 허용한 시험장도 있었지만 막은 곳도 있어(2023년 보도) 곡선은 실톱으로' },
    { id: 'no-unlisted', name: '그 밖에 지참공구목록에 없는 공구', note: '예: 비스킷조이너, 도미노, 타카. 작업은 목록의 공구로만. 목록에 있는 공구는 규격과 수량을 더 가져가도 됨' },
  ] },
  { title: '전자기기 · 메모', items: [
    { id: 'no-phone', name: '휴대폰 · 스마트워치 등 전자 · 통신기기', note: '시험 중 갖고 있기만 해도 퇴실 · 시험 무효. 가져왔으면 시작 전에 끄고 제출' },
    { id: 'no-memo', name: '과제 치수나 만드는 법을 적은 메모 · 도면', note: '시험 내용과 관련된 물건을 쓰면 부정행위(3년 응시 정지)' },
  ] },
  { title: '시험 중 하면 안 되는 것', items: [
    { id: 'do-borrow', name: '다른 사람 공구 빌려 쓰기', note: '채점에서 빠짐' },
    { id: 'do-power-joint', name: '주먹장맞춤 · 사개맞춤 · 대패마감에 전동공구나 기계 쓰기', note: '이 세 가지는 수공구로만' },
    { id: 'do-no-mark', name: '마름질 뒤 감독위원 확인 표시 없이 작업하기', note: '재료나 작품에 확인 표시가 없으면 채점에서 빠짐' },
    { id: 'do-early-glue', name: '중간채점 전에 조립하기', note: '내부 맞춤은 조립하기 전에 채점받음' },
    { id: 'do-jig', name: '승인받지 않은 지그 쓰기', note: '채점에서 빠짐' },
  ] },
];
