// Dev helper: node scripts/shot-salon.mjs <outDir> [seed@WIDTHxHEIGHT ...] – screenshots of the hair salon, all pages in parallel.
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
  const snap = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${seed}-${width}-${name}.png` }); };
  const send = (...commands) => page.evaluate((list) => list.forEach((c) => window.debug.salon.dispatch(c)), commands);
  await page.click('[data-profession=salon]');
  await snap('0-start');
  await page.click('#start');
  await page.waitForTimeout(1300);
  await snap('1-vorne');
  for (const view of ['left', 'back']) { await send({ type: 'look', view }); await snap(`2-${view}`); }
  // One of everything, straight into the model.
  await page.evaluate(() => {
    const { head } = window.debug.salon.state;
    const styles = ['loose', 'curl', 'braid', 'dread', 'knot'];
    head.locks.forEach((l, i) => {
      l.dirt = 0;
      if (l.row === 'side') l.hairdo = styles[i % 5];
      if (l.row === 'nape') { l.length = 0.06; l.color = 0x2fc46b; }
      if (l.row === 'top') { l.color = [0xff4fa0, 0x2f9bff][i % 2]; l.pin = i % 4 === 0 ? (i / 4) % 5 : null; if (i % 6 === 3) l.roller = true; }
    });
    head.beard.forEach((t) => { t.length = Math.abs(t.angle) < 27 ? 1 : 0; });
    head.eyes.forEach((e) => Object.assign(e, { liner: 1, mascara: 1, shadow: { color: 0x18c5b5, amount: 1 } }));
    head.cheeks.forEach((c) => Object.assign(c, { color: 0xff5f8a, amount: 1 }));
    Object.assign(head.lips, { color: 0xe8174f, amount: 1 });
    ['nose', 'browLeft', 'browRight', 'lip', 'earLeft', 'earRight'].forEach((s, i) => { head.jewels[s] = { kind: i % 2 ? 'stud' : 'ring', style: i % 3 }; });
  });
  await send({ type: 'takeTool', tool: 'dye' }, { type: 'pointer', x: 120, y: 250, down: true }, { type: 'help' });
  for (const view of ['front', 'right', 'back']) { await send({ type: 'look', view }); await snap(`3-${view}`); }
  await send({ type: 'look', view: 'front' }, { type: 'takeTool', tool: 'stencil' }, { type: 'choose', choice: 3 }, { type: 'pointer', x: 0, y: 640, down: true }, { type: 'turnTray', direction: 1 });
  await snap('4-schablone');
  await send({ type: 'takeTool', tool: 'lipstick' }, { type: 'pointer', x: 20, y: 580, down: true }, { type: 'turnTray', direction: 1 });
  await page.waitForTimeout(500);
  await snap('5-schminken');
  await send({ type: 'finish' }, { type: 'finish' });
  await page.waitForTimeout(2300);
  await snap('6-fest');
  await page.close();
}
await Promise.all((args.length ? args : ['1']).map(shoot));
await browser.close();
await server.close();
