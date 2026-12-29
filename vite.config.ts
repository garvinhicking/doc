import { defineConfig } from 'vitest/config';
import { buildInfo } from './scripts/build-info.ts';
import { spaceObstacles } from './scripts/obstacles.ts';
import { offline } from './scripts/offline.ts';

export default defineConfig({
  define: { __BUILD__: JSON.stringify(buildInfo()) },
  base: './',
  plugins: [spaceObstacles(), offline()],
  build: { target: 'es2023', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', isolate: false, testTimeout: 20000, maxWorkers: 8 },
});
