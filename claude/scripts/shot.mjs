// Dev helper: [QUICK=1] [SIZE=1180x820] node scripts/shot.mjs <outDir> [seed...] – screenshots of key moments, one page per seed in parallel.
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
    const box = window.debug.spotBox(i, 1);
    g.dispatch({ type: 'order', order: i === 16 ? 'tongueOut' : 'aah' });
    for (let k = 0; k < 60; k++) g.tick();
    g.dispatch({ type: 'takeTool', tool: t });
    g.dispatch({ type: 'pointer', x: box.x, y: box.y, down: true });
    for (let k = 0; k < s * 120; k++) g.tick();
  }, [tooth, tool, seconds]);
  await page.click('#start');
  await page.waitForTimeout(900);
  await send({ type: 'toggleLamp', lamp: 0 });
  await snap('1-lampen');
  await send(...[0, 1, 2].flatMap((lamp) => [...(lamp ? [{ type: 'toggleLamp', lamp }] : []), { type: 'aimLamp', lamp, x: 0, y: 625 }, { type: 'releaseLamp', lamp }]), { type: 'wearBib' });
  await page.waitForTimeout(900);
  await snap('2-mund-zu');
  await send({ type: 'order', order: 'aah' });
  await skip(0.8);
  await snap('3-mund-auf');
  if (process.env.QUICK) return page.close();
  const sick = await page.evaluate(() => window.debug.game.state.teeth.flatMap((t, i) => (t.problem ? [[i, t.problem]] : [])).sort((a, b) => a[1].localeCompare(b[1])));
  await work(sick[0][0], 'drill', 1);
  await snap('4-bohren');
  await page.evaluate(() => { const g = window.debug.game; const e = window.debug.eyeAreas(g.state.patient.look)[0]; g.dispatch({ type: 'pointer', x: e.x, y: e.y, down: true }); });
  await skip(0.4);
  await snap('5-autsch');
  await page.waitForTimeout(400);
  await snap('5b-gefuehl');
  await send({ type: 'returnTool' }, { type: 'order', order: 'tongueOut' });
  await skip(3);
  await send({ type: 'help' });
  await snap('6-zunge');
  let first = true;
  for (const [tooth, problem] of sick) {
    const chain = await page.evaluate((p) => window.debug.problems[p], problem);
    for (const [tool, s] of chain.map((c) => [c.tool, c.tool === 'dryer' || c.tool === 'filling' ? c.seconds * 2.6 : c.seconds + 0.2])) {
      await work(tooth, tool, s);
      if (first && tool === 'drill') { await page.waitForTimeout(350); await snap('6b-keim'); }
      if (tool === 'brush') await snap('6c-buerste');
      first = false;
    }
  }
  await skip(1.2);
  await page.waitForTimeout(3600);
  await snap('7-party');
  const phase = await page.evaluate(() => window.debug.game.state.phase);
  if (phase !== 'party') console.error(seed, 'party not reached:', phase);
  await send({ type: 'nextPatient' });
  await snap('8-wechsel');
  await page.close();
}
await Promise.all(seeds.map(shoot));
await browser.close();
await server.close();
