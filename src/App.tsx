import { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { allCells } from './config/menu';
import { pages } from './pages/registry';
import { Shell } from './components/layout/Shell';
import NotFoundPage from './pages/NotFoundPage';

const routes = allCells().flatMap((c) => {
  const Page = c.path ? pages[c.slug] : undefined;
  if (c.path && !Page) console.warn(`menu.ts 의 「${c.slug}」 칸에 path 가 있지만 registry.ts 에 화면이 없습니다`);
  return c.path && Page ? [{ path: c.path, Page }] : [];
});

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route element={<Shell />}>
            {routes.map(({ path, Page }) => <Route key={path} path={path} element={<Page />} />)}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
