import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { trackTable } from './src/features/stats/codes.ts';

const TRACK_TAG = '<script src="/track.js" defer></script>';

/* 원본 주먹장 계산기(calc/dovetail.html)와 자재 계산기(calc/material.html)는 React 밖의 단독 페이지입니다.
 * 메뉴 「계산기 › 주먹장」이 새 창으로 여므로, 빌드 결과(dist)에도 그대로 복사합니다.
 * 개발 서버는 루트 파일을 그대로 내주므로 따로 할 일이 없습니다. */
function copyDovetailPage(): Plugin {
  return {
    name: 'copy-dovetail-page',
    apply: 'build',
    closeBundle() {
      for (const dir of ['calc/css', 'calc/js']) cpSync(dir, 'dist/' + dir, { recursive: true });
      for (const page of ['dovetail.html', 'material.html']) writeFileSync('dist/calc/' + page, readFileSync('calc/' + page, 'utf8').replace('</head>', TRACK_TAG + '\n</head>'));
      for (const f of ['favicon.svg', 'favicon.png']) cpSync('assets/' + f, 'dist/assets/' + f);
    },
  };
}

/* 통계 수집 스크립트(src/features/stats/track.js)를 /track.js 로 내주고 모든 페이지에 붙입니다.
 * calc/ 원본 파일은 고치지 않습니다 — 개발 서버는 내줄 때, 빌드는 위에서 복사할 때 한 줄을 끼웁니다. */
function trackScript(): Plugin {
  let env: Record<string, string> = {};
  const source = () => readFileSync('src/features/stats/track.js', 'utf8')
    .replace("'__STAT_URL__'", () => JSON.stringify(env.VITE_SUPABASE_URL ?? ''))
    .replace("'__STAT_CODES__'", () => JSON.stringify(trackTable))
    .replace("'__STAT_KEY__'", () => JSON.stringify(env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''));
  return {
    name: 'track-script',
    configResolved(c) { env = loadEnv(c.mode, c.root, 'VITE_'); },
    configureServer(server) {
      server.middlewares.use('/track.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(source());
      });
    },
    transformIndexHtml: () => [{ tag: 'script', attrs: { src: '/track.js', defer: true }, injectTo: 'head' }],
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'track.js', source: source() }); },
  };
}

export default defineConfig({
  plugins: [react(), copyDovetailPage(), trackScript()],
  server: { port: 5173 },
});
