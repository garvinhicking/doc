// Pictures of the five games in the laboratory: node scripts/shot-lab.mjs <folder> [games]
import { chromium } from 'playwright';
import { preview } from 'vite';
const [folder, only] = process.argv.slice(2);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const GAMES = ['count', 'stain', 'clump', 'safari', 'net', 'filter', 'swim'];
const jobs = [[1180, 820], [667, 375]].flatMap(([width, height]) => (only ? only.split(',') : GAMES).map((game) => ({ width, height, game })));
await Promise.all([0, 1, 2].map(async () => { for (let job = jobs.shift(); job; job = jobs.shift()) {
  const { width, height, game } = job;
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log(game, e.message));
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  // The order of the games depends on the seed; the first one is always the count.
  await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=4&cases=lipid`);
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#open-puzzles');
  await page.click('#puzzlebar .more');
  const name = { count: 'Zellen zählen', stain: 'Farben mischen', clump: 'Klumpen-Party', safari: 'Zellen-Safari', net: 'Flickennetz', filter: 'Filter-Station', swim: 'Zappel-Angeln' }[game];
  await page.locator('#puzzles .rows button', { hasText: name }).first().click();
  await page.waitForFunction((g) => window.debug.playing?.() && window.debug.gameName() === g, game);
  await page.evaluate(() => window.debug.skip(500));
  await page.screenshot({ path: `${folder}/lab-${width}-${game}-1.png` });
  // Half way, the finger still down
  await page.evaluate(() => {
    const lab = window.debug.lab();
    const steps = { count: 5, stain: 170, clump: 7, safari: 85, net: 4, filter: 34, swim: 34 }[lab.kind];
    for (let i = 0; i < steps; i++) { const h = lab.next(); if (!h) lab.dispatch({ type: 'lift' }); else { lab.dispatch({ type: 'touch', x: h.x, y: h.y }); if (!h.hold) lab.dispatch({ type: 'lift' }); } lab.tick(); }
  });
  await page.evaluate(() => window.debug.skip(120));
  await page.screenshot({ path: `${folder}/lab-${width}-${game}-2.png` });
  await page.close();
} }));
await browser.close();
await server.close();
