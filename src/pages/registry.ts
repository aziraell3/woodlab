import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/* slug → 화면. menu.ts 에 path 가 있는 칸은 여기에도 반드시 한 줄 있어야 합니다 */
export const pages: Record<string, LazyExoticComponent<ComponentType>> = {
  home: lazy(() => import('./HomePage')),
  map: lazy(() => import('./MapPage')),
  mail: lazy(() => import('./MailPage')),
  dovetail: lazy(() => import('./DovetailPage')),
};
