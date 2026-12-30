// Dev helper: [SIZE=1180x820] node scripts/shot-recall.mjs <outDir> – the brain game from lid to end, and the changelog.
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
await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=${process.env.SEED ?? 1}&cases=feel`);
await page.waitForSelector('html[data-ready=true]');
const snap = (name) => page.screenshot({ path: `${out}/${size}-${name}.png` });
const skip = (ms) => page.evaluate((t) => window.debug.skip(t), ms);
await page.click('button[data-profession=neuro]');
if (process.env.LEVEL) await page.click(`[data-level=${process.env.LEVEL}]`);
await snap('titel');
await page.click('#build');
await snap('neu');
await page.click('#changes .close');
await page.click('#start');
await skip(1500);
await page.evaluate(() => { const { clinic } = window.debug; clinic.state.cases.forEach((c) => { c.solved = true; }); clinic.state.phase = 'near'; clinic.state.leaveAt = clinic.state.time; });
await skip(1800);
const next = await page.evaluate(() => { const r = window.debug.clinicLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
await page.mouse.click(next.x, next.y);
await skip(400);
await snap('1-deckel');
const press = (hold) => page.evaluate((h) => { const r = window.debug.recall(); const at = r.next(); if (at) r.dispatch({ type: 'touch', x: at.x, y: at.y }); for (let i = 0; i < h; i++) r.tick(); }, hold);
const lift = () => page.evaluate(() => window.debug.recall().dispatch({ type: 'lift' }));
await press(40); await skip(30); await snap('2-schraube'); await press(40); await lift();
for (let i = 0; i < 3; i++) { await press(80); await lift(); }
await skip(250); await snap('3-auf'); await skip(900);
for (let i = 0; i < 30; i++) {
  if (await page.evaluate(() => window.debug.recall().state.phase) !== 'play') break;
  await press(2); await lift(); await skip(260);
  if (i === 1 || i === 6) await snap(`4-spiel-${i}`);
  if (await page.evaluate(() => window.debug.recall().state.open.length === 2)) await skip(1700);
}
await snap('5-alle'); await skip(3200); await snap('6-ende');
await browser.close();
await server.close();
