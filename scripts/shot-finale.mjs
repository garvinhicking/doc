// Dev helper: node scripts/shot-finale.mjs <outDir> <profession/finale> [WIDTHxHEIGHT] [seconds,...] – a little game at the end of a visit, played by the script behind PLAY, and its last picture.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, id, size = '1180x820', at = '1,6,20'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await preview({ ...(process.env.DIST && { build: { outDir: process.env.DIST } }), preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.error(String(e)));
page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=5`);
await page.waitForSelector('html[data-ready=true]');
await page.click('#open-puzzles');
await page.click('#puzzlebar .more');
await page.locator('#puzzles .rows button', { hasText: id }).last().click();
await page.waitForFunction(() => window.debug.playing?.());
let gone = 0;
for (const second of [...at.split(',').map(Number), 'end']) {
  if (second === 'end') await page.evaluate(() => { for (let i = 0; i < 120 && !window.debug.over(); i++) window.debug.skip(1000); });
  else { await page.evaluate(([ms, play]) => { if (play) new Function(play)(); window.debug.skip(ms); }, [(second - gone) * 1000, process.env.PLAY ?? '']); gone = second; }
  await page.waitForTimeout(second === 'end' ? 1600 : 250);
  await page.screenshot({ path: `${out}/finale-${width}-${second}.png` });
}
await browser.close();
await server.close();
