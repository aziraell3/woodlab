/* 옛 workbench/bs.html 의 화면 스크립트를 모듈로 옮긴 것 — src/components/layout/LegacyPage.tsx 가 들어올 때 mount 를 부릅니다 */
import { MP } from '../money-parts.js';

export const title = "재무상태";
export const sub = "지금 <b>무엇을 갖고, 얼마 빚졌나</b> — 재무상태표.";

export function mount(app) {
  app.innerHTML = MP.render(['bs']);
  MP.wire(app);
}
