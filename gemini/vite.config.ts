import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

function resolveBuildNumber(nowIso: string): string {
  const envNum = process.env.BUILD_NUMBER?.trim();
  if (envNum) return envNum;

  try {
    const count = execSync('git rev-list --count HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    const sha = execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    if (count && sha) {
      return `#${count} (${sha})`;
    }
  } catch {
    // Docker builds without .git fall back to compact UTC timestamp build ID
  }

  return `#${nowIso.slice(0, 16).replace(/[-:T]/g, '')}`;
}

const buildDateIso = new Date().toISOString();
const buildNumber = resolveBuildNumber(buildDateIso);

export default defineConfig({
  base: './',
  define: {
    __APP_BUILD_NUMBER__: JSON.stringify(buildNumber),
    __APP_BUILD_DATE__: JSON.stringify(buildDateIso),
  },
  resolve: {
    alias: {
      '@core': resolve(__dirname, 'src/core'),
      '@renderer': resolve(__dirname, 'src/renderer'),
      '@audio': resolve(__dirname, 'src/audio'),
      '@app': resolve(__dirname, 'src/app'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
