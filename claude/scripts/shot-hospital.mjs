// Dev helper: [SIZE=1180x820] node scripts/shot-hospital.mjs <outDir> – start page folded and unfolded, waiting room with all doctors.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out] = process.argv.slice(2);
const size = process.env.SIZE ?? '1180x820';
const [width, height] = size.split('x').map(Number);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.error(String(e)));
page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=${process.env.SEED ?? 1}&place=hospital`);
await page.waitForSelector('html[data-ready=true]');
const snap = (name) => page.screenshot({ path: `${out}/${size}-${name}.png` });
const skip = (ms) => page.evaluate((t) => window.debug.skip(t), ms);
await snap('menu-1');
await page.click('[data-place=specialist]');
await page.waitForTimeout(450);
await snap('menu-2');
await page.click('[data-place=hospital]');
await page.waitForTimeout(350);
await page.click('#start');
await skip(1800);
await snap('raum-1');
const met = new Set();
for (let i = 2; i < 7 && met.size < 7; i++) {
  for (const c of await page.evaluate(() => window.debug.hospital.cards.map((card) => card.doctor))) met.add(c);
  if (met.size === 7) break;
  const at = await page.evaluate(() => { const r = window.debug.everybodyOut(); return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.mouse.click(at.x, at.y);
  await skip(5600);
  await snap(`raum-${i}`);
}
if (process.env.EXITS) {
  await page.evaluate(() => { window.debug.lobby.exits = ['crawl', 'hop', 'angel', 'rocket', 'crawl']; });
  const at = await page.evaluate(() => { const r = window.debug.everybodyOut(); return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.mouse.click(at.x, at.y);
  for (let i = 1; i <= 8; i++) { await skip(400); await snap(`raus-${i}`); }
}
await browser.close();
await server.close();
