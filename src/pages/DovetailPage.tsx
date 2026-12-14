import { useEffect, useRef } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { initDovetail } from '../features/dovetail/dovetail.js';
import markup from '../features/dovetail/markup.html?raw';
import '../styles/dovetail.css';

/* 주먹장 계산기 — 계산기가 DOM 을 직접 다루므로, 들어올 때마다 마크업을 새로 넣고 나갈 때 비웁니다 */
export default function DovetailPage() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    el.innerHTML = markup;
    const dispose = initDovetail();
    return () => {
      dispose();
      el.innerHTML = '';
    };
  }, []);

  /* 입력값 sticky 가 작업대 머리줄 바로 아래에 붙도록 머리줄 높이를 --wb-top 으로 넘김 */
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.topbar');
    if (!bar) return;
    const root = document.documentElement;
    const setTop = () => root.style.setProperty('--wb-top', bar.offsetHeight + 'px');
    setTop();
    const ro = new ResizeObserver(setTop);
    ro.observe(bar);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--wb-top');
    };
  }, []);

  return (
    <>
      <PageHeader title="주먹장 계산기" sub="주먹장 개수 · 간격 · 경사(경사각 · 수치 · 비율)를 넣으면 대각선 분할 · 누적 치수 · 작도를 그려 줍니다. 결과에만 의존하지 말고 익숙해질 때까지 반복 · 실습하십시오." />
      <div ref={host} />
    </>
  );
}
