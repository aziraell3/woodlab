/* 옛 workbench/vat.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { MP } from '../money-parts.js';

export const title = "부가세";
export const sub = "1월 · 7월 25일에 낼 돈 — <b>받은 돈의 1/11은 남의 돈</b>입니다.";

export function mount(app) {
  app.innerHTML = MP.render(['vat']);
  MP.wire(app);
}
