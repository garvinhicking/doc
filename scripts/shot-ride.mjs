// Pictures of the five rides: node scripts/shot-ride.mjs <folder> [rides] – all obstacles, on the way, damaged, spinning, the arrival and the angel.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [folder, only] = process.argv.slice(2);
const server = await preview({ build: { outDir: process.env.DIST ?? 'dist' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const NAMES = { ambulance: 'Krankenwagen', boat: 'Rettungsboot', helicopter: 'Rettungshubschrauber', sled: 'Rettungsschlitten', spaceship: 'Rettungsraumschiff' };
const jobs = [[1180, 820], [667, 375]].flatMap(([width, height]) => (only ? only.split(',') : Object.keys(NAMES)).map((kind) => ({ width, height, kind })));
await Promise.all([0, 1, 2].map(async () => { for (let job = jobs.shift(); job; job = jobs.shift()) {
  const { width, height, kind } = job;
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log(kind, e.message));
  page.on('console', (m) => m.type() === 'error' && console.log(kind, m.text()));
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=4`);
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#open-puzzles');
  await page.click('#puzzlebar .more');
  await page.locator('#puzzles .rows button', { hasText: NAMES[kind] }).first().click();
  await page.waitForFunction((k) => window.debug.riding?.() && window.debug.gameName() === k, kind);
  const shot = async (name, act) => { await page.evaluate(act); await page.waitForTimeout(250); await page.screenshot({ path: `${folder}/ride-${kind}-${width}-${name}.png` }); };
  // All twelve in two pictures, four on every lane.
  if (width > 1000) for (const part of kind === 'spaceship' ? [0, 1, 2] : [0, 1]) await shot(`all${part}`, `(() => { const s = window.debug.ride().state; const { hurdles } = s; window.kept ??= hurdles.splice(0); const kinds = [...new Set(window.kept.map((h) => h.kind))].slice(${part * 6}, ${part * 6 + 6}); hurdles.splice(0, 99, ...Array.from({ length: ${part * 6} }, () => ({ kind: kinds[0], lane: 0, at: 999, hit: true })), ...kinds.map((kind, i) => ({ kind, lane: i % 3, at: s.way + 0.95 + Math.floor(i / 3) * 0.8 + (i % 3) * 0.12, hit: true }))); s.speed = 0; })()`);
  await shot('way', () => { const s = window.debug.ride().state; if (window.kept) s.hurdles.splice(0, 99, ...window.kept.map((h) => ({ ...h, hit: false }))); s.way = 21; s.safeUntil = 1e9; s.lane = s.pos = 0; s.hits = 0; });
  await shot('hurt', () => { const s = window.debug.ride().state; s.way = 40; s.lane = s.pos = 2; s.hits = 3; });
  await shot('spin', () => { const s = window.debug.ride().state; s.spinUntil = s.time + 1.1; });
  await shot('home', () => { const s = window.debug.ride().state; s.spinUntil = -1; s.hits = 1; s.way = 60; s.hurdles.splice(0); });
  await page.waitForFunction(() => { const s = window.debug.ride().state; return s.phase === 'arrive' && s.time - s.since > 2.7; });
  await shot('ouch', () => undefined);
  await page.waitForFunction(() => window.debug.ride().state.phase === 'done');
  await page.waitForTimeout(1200);
  await shot('end', () => undefined);
  await page.evaluate(() => { const s = window.debug.ride().state; s.hits = 4; s.phase = 'lost'; s.since = s.time; });
  await page.waitForFunction(() => { const s = window.debug.ride().state; return s.time - s.since > 2.6; });
  await shot('angel', () => undefined);
  await page.close();
} }));
await browser.close();
await server.close();
