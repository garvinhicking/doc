// Dev helper: node scripts/shot.mjs <outDir> [seed...] – screenshots of key moments, one page per seed in parallel.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, ...seedArgs] = process.argv.slice(2);
const seeds = seedArgs.length ? seedArgs : ['1'];
const [width, height] = (process.env.SIZE ?? '1180x820').split('x').map(Number);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function shoot(seed) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.error(seed, String(e)));
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=${seed}`);
  await page.waitForSelector('html[data-ready=true]');
  const snap = async (name) => { await page.waitForTimeout(250); await page.screenshot({ path: `${out}/${seed}-${name}.png` }); };
  const send = (...commands) => page.evaluate((list) => list.forEach((c) => window.debug.game.dispatch(c)), commands);
  const skip = (seconds) => page.evaluate((s) => { for (let i = 0; i < s * 120; i++) window.debug.game.tick(); }, seconds);
  /** Holds a tool on a tooth until the step is done or the time is over. */
  const work = (tooth, tool, seconds) => page.evaluate(([i, t, s]) => {
    const g = window.debug.game;
    const col = i % 8, rank = col < 4 ? 3 - col : col - 4, side = col < 4 ? -1 : 1;
    const xs = [31, 89, 139, 183], up = [571, 571, 583, 603], low = [735, 735, 725, 709];
    g.dispatch({ type: 'order', order: 'aah' });
    for (let k = 0; k < 60; k++) g.tick();
    g.dispatch({ type: 'takeTool', tool: t });
    g.dispatch({ type: 'pointer', x: side * xs[rank] * (i < 8 ? 1 : 0.9), y: i < 8 ? up[rank] : low[rank], down: true });
    for (let k = 0; k < s * 120; k++) g.tick();
  }, [tooth, tool, seconds]);
  await page.click('#start');
  await page.waitForTimeout(900);
  await send({ type: 'toggleLamp', lamp: 0 });
  await snap('1-lampen');
  await send(...[0, 1, 2].flatMap((lamp) => [...(lamp ? [{ type: 'toggleLamp', lamp }] : []), { type: 'aimLamp', lamp, x: 0, y: 625 }, { type: 'releaseLamp', lamp }]));
  await page.waitForTimeout(500);
  await snap('2-mund-zu');
  await send({ type: 'order', order: 'aah' });
  await skip(0.8);
  await snap('3-mund-auf');
  const sick = await page.evaluate(() => window.debug.game.state.teeth.flatMap((t, i) => (t.problem ? [i] : [])));
  await work(sick[0], 'drill', 1);
  await snap('4-bohren');
  await send({ type: 'pointer', x: -118, y: 318, down: true });
  await skip(0.4);
  await snap('5-autsch');
  await send({ type: 'returnTool' }, { type: 'order', order: 'tongueOut' });
  await skip(3);
  await send({ type: 'help' });
  await snap('6-zunge');
  for (const tooth of sick) for (const [tool, s] of [['drill', 2.6], ['shower', 1.8], ['dryer', 1.8], ['filling', 2.2]]) await work(tooth, tool, s);
  await skip(1.2);
  await page.waitForTimeout(3600);
  await snap('7-party');
  const phase = await page.evaluate(() => window.debug.game.state.phase);
  if (phase !== 'party') console.error(seed, 'party not reached:', phase);
  await page.close();
}
await Promise.all(seeds.map(shoot));
await browser.close();
await server.close();
