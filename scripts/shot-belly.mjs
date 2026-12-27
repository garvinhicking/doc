// Dev helper: node scripts/shot-belly.mjs <outDir> [seed@WIDTHxHEIGHT ...] – screenshots of the tummy practice, all pages in parallel.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, ...args] = process.argv.slice(2);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function shoot(arg) {
  const [seed, size = '1180x820'] = arg.split('@');
  const [width, height] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.error(arg, String(e)));
  page.on('console', (m) => m.type() === 'error' && console.error(arg, m.text()));
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=${seed}`);
  await page.waitForSelector('html[data-ready=true]');
  const snap = async (name) => { await page.waitForTimeout(450); await page.screenshot({ path: `${out}/${seed}-${width}-${name}.png` }); };
  const send = (...commands) => page.evaluate((list) => list.forEach((c) => window.debug.belly.dispatch(c)), commands);
  const have = (id, step, progress = 0) => page.evaluate(([i, s, p]) => { const { state } = window.debug.belly; state.troubles = [{ id: i, step: s, progress: p, spots: i === 'heartburn' ? [1, 0.6, 1, 0.3] : [], solved: false }]; }, [id, step, progress]);
  await page.click('[data-profession=race]');
  await page.click('#start');
  await page.waitForTimeout(900);
  await send({ type: 'help' });
  await snap('1-ankunft');
  await have('swallowed', 0); await send({ type: 'takeTool', tool: 'xray' }, { type: 'pointer', x: 80, y: 490, down: true }); await snap('2-roentgen');
  await have('bloat', 1, 0.2); await send({ type: 'takeTool', tool: 'massage' }, { type: 'pointer', x: 150, y: 420, down: true }); await snap('3-massage');
  await have('heartburn', 1); await send({ type: 'takeTool', tool: 'foam' }, { type: 'pointer', x: 150, y: 520, down: true }); await snap('4-feuer');
  await have('blocked', 1); await send({ type: 'takeTool', tool: 'plum' }, { type: 'pointer', x: 0, y: 260, down: true }); await snap('5-pflaume');
  await have('rumble', 2, 0.3); await send({ type: 'takeTool', tool: 'bottle' }, { type: 'pointer', x: 160, y: 600, down: true }); await snap('6-knurren');
  await page.evaluate(() => Object.assign(window.debug.belly.state, { phase: 'prep', since: window.debug.belly.state.time, prep: { step: 0, progress: 0 } })); await page.waitForTimeout(500); await snap('7-vorhang');
  await page.evaluate(() => { const s = window.debug.belly.state; s.prep = { step: 1, progress: 0.4 }; Object.assign(s.tool, { x: 0, y: 500, down: true }); }); await snap('8-gel');
  await page.close();
}
await Promise.all((args.length ? args : ['1']).map(shoot));
await browser.close();
await server.close();
