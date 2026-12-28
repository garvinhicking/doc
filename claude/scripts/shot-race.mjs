// Dev helper: node scripts/shot-race.mjs <outDir> [seed@WIDTHxHEIGHT ...] – screenshots of "Ass Zero" and the time of a frame, all pages in parallel.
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
  const snap = async (name) => { await page.waitForTimeout(120); await page.screenshot({ path: `${out}/${seed}-${width}-${name}.png` }); };
  await page.click('[data-profession=race]');
  await snap('0-start');
  await page.click('#start');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const { belly } = window.debug; Object.assign(belly.state, { phase: 'prep', prep: { step: 2, progress: 0 } }); belly.dispatch({ type: 'pointer', x: 0, y: 760, down: true }); });
  await page.waitForFunction(() => window.debug.racing());
  await page.waitForTimeout(300);
  await snap('1-tor');
  // The test driver keeps to the free line until just before a place, then the picture is taken.
  const upTo = (z) => page.evaluate((goal) => {
    const { race } = window.debug;
    const { track } = race.state;
    for (let i = 0; i < 40000 && race.state.run.z < goal && race.state.phase !== 'party'; i++) {
      const { run } = race.state;
      const k = Math.min(track.line.length - 1, Math.floor((run.z + 7) / 10));
      const [p, b] = [track.line[k], track.pieces[k]];
      race.dispatch({ type: 'steer', x: (p.x - run.x) * 5 - run.vx * 0.7 + b.bendX * 0.74 + p.x * 0.48, y: (p.y - run.y) * 5 - run.vy * 0.7 + b.bendY * 0.74 + p.y * 0.48 });
      race.tick();
    }
  }, z);
  await page.waitForTimeout(3400);
  const near = (kind, from, before) => page.evaluate(([k, f, b]) => (window.debug.race.state.track.obstacles.find((o) => o.kind === k && o.z > f)?.z ?? f) - b, [kind, from, before]);
  const { length } = await page.evaluate(() => window.debug.race.state.track);
  await upTo(await near('polyp', 150, 22)); await snap('2-polyp');
  await upTo(await near('puddle', length * 0.4, 24)); await snap('3-duenndarm');
  await upTo(length * 0.7); await snap('4-magen');
  await page.evaluate(() => { const { run } = window.debug.race.state; run.smearUntil = run.time + 2; run.blinkUntil = run.time + 1; });
  await snap('5-linse');
  await upTo(await near('polyp', length * 0.84, 16));
  await page.evaluate(() => window.debug.race.dispatch({ type: 'snare' })); await snap('6-schlinge');
  const cost = await page.evaluate(() => new Promise((resolve) => { const at = performance.now(); let n = 0; const f = () => (++n === 40 ? resolve((performance.now() - at) / 40) : requestAnimationFrame(f)); requestAnimationFrame(f); }));
  console.log(arg, `${cost.toFixed(1)} ms je Bild (Software-Grafik)`);
  await upTo(length - 45); await snap('7-ziel');
  await upTo(length + 1);
  await page.waitForTimeout(1900);
  await snap('8-fest');
  await page.close();
}
await Promise.all((args.length ? args : ['1']).map(shoot));
await browser.close();
await server.close();
