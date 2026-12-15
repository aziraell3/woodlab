/* 옛 workbench/receive.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { MP } from '../money-parts.js';

export const title = "받을 돈";
export const sub = "계약서 대금 단계에서 오는 돈 — <b>통장에 찍혀야 「받음」</b>입니다.";

export function mount(app) {
  app.innerHTML = MP.render(['receive']);
  MP.wire(app);
}
