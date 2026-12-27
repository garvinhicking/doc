import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const CORE_DIR = resolve(__dirname, '../src/core');

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      results.push(...collectTsFiles(fullPath));
    } else if (entry.endsWith('.ts')) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

const FORBIDDEN_PATTERNS: readonly { readonly name: string; readonly regex: RegExp }[] = [
  { name: 'pixi.js or @pixi import/require', regex: /['"](pixi\.js|@pixi\/[^'"]*)['"]/ },
  { name: 'presentation layer alias import', regex: /['"]@(renderer|audio|app)\// },
  { name: 'relative presentation layer import', regex: /['"](\.\.\/)+(renderer|audio|app)\// },
  {
    name: 'browser/DOM/WebAudio global reference',
    regex:
      /\b(window|document|navigator|localStorage|sessionStorage|requestAnimationFrame|cancelAnimationFrame|performance|AudioContext|HTMLElement|HTMLCanvasElement|Element|PointerEvent|MouseEvent|TouchEvent|ResizeObserver|OffscreenCanvas|CanvasRenderingContext2D|Image|fetch)\b/,
  },
];

describe('Architecture boundary: headless src/core/', () => {
  it('contains TypeScript modules and zero forbidden browser or renderer references', () => {
    const files = collectTsFiles(CORE_DIR);
    expect(files.length).toBeGreaterThan(0);

    const violations: string[] = [];
    for (const file of files) {
      const code = stripComments(readFileSync(file, 'utf8'));
      for (const rule of FORBIDDEN_PATTERNS) {
        if (rule.regex.test(code)) {
          violations.push(`${file}: matched forbidden ${rule.name}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
