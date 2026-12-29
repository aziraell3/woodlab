import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { legacyPages } from './legacyPages';

/* slug → 화면. menu.ts 에 path 가 있는 칸은 여기에도 반드시 한 줄 있어야 합니다 */
export const pages: Record<string, LazyExoticComponent<ComponentType>> = {
  home: lazy(() => import('./HomePage')),
  map: lazy(() => import('./MapPage')),
  mail: lazy(() => import('./MailPage')),
  dovetail: lazy(() => import('./DovetailPage')),
  history: lazy(() => import('./HistoryPage')),
  time: lazy(() => import('./TimePage')),
  calendar: lazy(() => import('./CalendarPage')),
  works: lazy(() => import('./WorksPage')),
  dates: lazy(() => import('./DatesPage')),
  search: lazy(() => import('./SearchPage')),
  stats: lazy(() => import('./StatsPage')),
  skills: lazy(() => import('./SkillsPage')),
  quiz: lazy(() => import('./QuizPage')),
  examtools: lazy(() => import('./ExamToolsPage')),
  examdrawing: lazy(() => import('./ExamDrawingPage')),
  examschedule: lazy(() => import('./ExamSchedulePage')),
  simhistory: lazy(() => import('./SimHistoryPage')),
  mychair: lazy(() => import('./MyChairPage')),
  mytable: lazy(() => import('./MyTablePage')),
  ...legacyPages,
};
