import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CORE = join(import.meta.dirname, '../src/core');
const FORBIDDEN = new Set(
  `window document navigator location localStorage sessionStorage indexedDB globalThis self fetch XMLHttpRequest WebSocket
   requestAnimationFrame setTimeout setInterval queueMicrotask performance crypto Date Intl Audio AudioContext Image
   HTMLElement Worker process require eval Function`.split(/\s+/),
);
const TOKENS = /\/\*[\s\S]*?\*\/|\/\/.*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|(?<![\w$])\.?[A-Za-z_$][\w$]*|[^\s]/g;
const ALLOWED_MATH = /^\.(?!random)/;

/** Token based check: core files may only import siblings and must not touch globals, clock or free randomness. */
function violations(source: string): string[] {
  const tokens = source.match(TOKENS)?.filter((t) => !t.startsWith('//') && !t.startsWith('/*')) ?? [];
  const bad: string[] = [];
  tokens.forEach((token, i) => {
    const next = tokens[i + 1] ?? '';
    if (token === 'import' && next === '(') bad.push('dynamic import');
    if ((token === 'from' || token === 'import') && /^['"]/.test(next) && !/^['"]\.\/(?!.*\.\.)/.test(next)) bad.push(next);
    if (token === 'Math' && !ALLOWED_MATH.test(next === '.' ? next + (tokens[i + 2] ?? '') : next)) bad.push('Math' + next);
    const isKey = next === ':' && tokens[i - 1] !== '?';
    if (FORBIDDEN.has(token) && tokens[i - 1] !== '.' && !isKey) bad.push(token);
    if (token.startsWith('`') && /\$\{[^}]*\b(Date|Math\.random|document|window|globalThis)\b/.test(token)) bad.push(token);
  });
  return bad;
}

describe('core architecture', () => {
  const files = readdirSync(CORE, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));

  it('finds core files', () => expect(files.length).toBeGreaterThan(0));
  it.each(files)('%s stays headless', (f) => expect(violations(readFileSync(join(CORE, f), 'utf8'))).toEqual([]));

  it.each([
    `import { Graphics } from 'pixi.js'`, `import { x } from '../render/viewport'`, `import { x } from './../render/viewport'`,
    `const a = Math.random()`, `Math['random']()`, `const { random } = Math`, `const D = Date; D.now()`,
    `globalThis['document']`, `fetch('x')`, `new Audio()`, `new Image()`, `new Intl.DateTimeFormat().format()`,
    `document.title = 'x'`, `await import('./game')`, 'import(`../app/main`)', `const u = 'http://x'; Math.random()`,
    'const s = `${Date.now()}`',
  ])('detects: %s', (code) => expect(violations(code)).not.toEqual([]));

  it.each([`const m = Math.max(1, 2)`, `// window.x`, `import { Rng } from './rng'`, `const s = 'document'`])(
    'accepts: %s', (code) => expect(violations(code)).toEqual([]));
});
