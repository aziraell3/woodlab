/* 옛 workbench/money.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { MP } from '../money-parts.js';

export const title = "돈 칸";
export const sub = "내가 사업자를 낸다면 매일 보는 돈 첫 화면입니다. 숫자는 <b>견본(가상)</b> — 타일을 누르면 그 칸으로 갑니다. 발표 때는 <b>내 진짜 금액은 빼고 틀만</b> 보여 줍니다.";

export function mount(app) {
  app.innerHTML = MP.render(['hub', 'rule', 'risk', 'habit', 'show']);
  MP.wire(app);
}
