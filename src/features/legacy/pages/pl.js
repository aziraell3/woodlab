/* 옛 workbench/pl.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { MP } from '../money-parts.js';

export const title = "손익";
export const sub = "주문마다 <b>얼마 벌었나</b> — 손익계산서. 내 일당은 제작원가(직접노무비)에 넣습니다.";

export function mount(app) {
  app.innerHTML = MP.render(['pl', 'dep']);
  MP.wire(app);
}
