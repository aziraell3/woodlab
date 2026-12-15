/* 옛 workbench/cash.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { MP } from '../money-parts.js';

export const title = "자금일보";
export const sub = "매일 아침 볼 숫자 셋과 다음 달 돈 길 — <b>현금흐름</b>. 이익이 나도 돈이 마를 수 있습니다.";

export function mount(app) {
  app.innerHTML = MP.render(['three', 'flow', 'leak']);
  MP.wire(app);
}
