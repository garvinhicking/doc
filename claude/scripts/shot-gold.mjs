// Dev helper: node scripts/shot-gold.mjs <outDir> [WIDTHxHEIGHT] – the finger in the nose while it really digs, step by step.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, size = '1180x820'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.log(String(e)));
await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=3`);
await page.waitForSelector('html[data-ready=true]');
await page.click('#open-puzzles');
await page.click('#puzzlebar .more');
await page.locator('#puzzles .rows button', { hasText: 'Goldgrab' }).first().click();
await page.waitForTimeout(700);
let n = 0;
const snap = () => page.screenshot({ path: `${out}/g${width}-${String(++n).padStart(2, '0')}.png` });
const to = async (x, y) => { const p = await page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]); await page.mouse.move(p.x, p.y); };
const hint = () => page.evaluate(() => { const h = window.debug.clinic.next(); return h && { at: h.at, way: h.move?.way, to: h.move?.to?.[h.index], step: window.debug.clinic.current?.step }; });
await page.evaluate(() => { const { clinic } = window.debug; clinic.dispatch({ type: 'enter', zone: 'nose' }); });
await page.waitForTimeout(1200);
{ const h = await hint(); await to(h.at.x, h.at.y); await page.mouse.down(); await page.mouse.up(); }
await page.waitForTimeout(700);
await snap();
for (let k = 0; k < 6; k++) {
  const h = await hint();
  if (h?.way !== 'dig') break;
  await to(h.at.x + 56, h.at.y);
  await page.mouse.down();
  for (let i = 0; i < 26; i++) { await to(h.at.x + Math.cos(i * 0.7) * 58, h.at.y + Math.sin(i * 0.7) * 58); await page.waitForTimeout(24); if (k < 3 && i === [4, 7, 9][k]) await snap(); }
  await to((h.at.x + h.to.x) / 2, (h.at.y + h.to.y) / 2);
  await page.waitForTimeout(260);
  if (k === 0 || k > 3) await snap();
  await to(h.to.x, h.to.y);
  await page.mouse.up();
  await page.waitForTimeout(500);
}
await snap();
{ const h = await hint(); if (h?.way === 'pull') { await to(h.at.x, h.at.y); await page.mouse.down(); await to(h.to.x, h.to.y); await page.waitForTimeout(1300); await snap(); await page.waitForTimeout(1900); await snap(); await page.mouse.up(); } }
await browser.close();
await server.close();
