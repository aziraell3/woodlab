import { cpSync } from 'node:fs';
import { basename } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/* 아직 React 로 옮기지 않은 옛 화면을 배포본에서도 열리게 dist/ 에 복사합니다 (docs/react-migration.md 6단계에서 지움)
 * calc-dovetail.html 은 calc/ 가 필요하고 /dovetail 로 옮겼으므로 뺍니다 */
const LEGACY_SKIP = new Set(['calc-dovetail.html', '아이콘_시안', '.DS_Store']);

function legacyWorkbench(): Plugin {
  return {
    name: 'legacy-workbench',
    apply: 'build',
    closeBundle() {
      cpSync('workbench', 'dist/workbench', { recursive: true, filter: (src) => !LEGACY_SKIP.has(basename(src)) });
      cpSync('assets/fonts', 'dist/assets/fonts', { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), legacyWorkbench()],
  server: { port: 5173 },
});
