import type { ReactNode } from 'react';

/* 상태 꼬리표 — tone: done · live · planned · idle · auto · ex */
export function Tag({ tone, children }: { tone?: string; children: ReactNode }) {
  return <span className={'tag' + (tone ? ' ' + tone : '')}>{children}</span>;
}
