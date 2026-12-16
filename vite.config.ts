import { cpSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/* 원본 주먹장 계산기(calc/dovetail.html)와 자재 계산기(calc/material.html)는 React 밖의 단독 페이지입니다.
 * 메뉴 「계산기 › 주먹장」이 새 창으로 여므로, 빌드 결과(dist)에도 그대로 복사합니다.
 * 개발 서버는 루트 파일을 그대로 내주므로 따로 할 일이 없습니다. */
function copyDovetailPage(): Plugin {
  return {
    name: 'copy-dovetail-page',
    apply: 'build',
    closeBundle() {
      for (const dir of ['calc/css', 'calc/js']) cpSync(dir, 'dist/' + dir, { recursive: true });
      for (const page of ['dovetail.html', 'material.html']) cpSync('calc/' + page, 'dist/calc/' + page);
      for (const f of ['favicon.svg', 'favicon.png']) cpSync('assets/' + f, 'dist/assets/' + f);
    },
  };
}

export default defineConfig({
  plugins: [react(), copyDovetailPage()],
  server: { port: 5173 },
});
