// Plays the built game in a real browser and fails on any console error.
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = server.resolvedUrls.local[0] + '?debug&seed=1';
const errors = [];
const check = (ok, text) => ok || errors.push(text);

async function open(name, init, query = '', begin = (page) => page.click('#start')) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  if (init) await page.addInitScript(init);
  await page.goto(url + query);
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  await begin(page);
  await page.waitForSelector('#title', { state: 'hidden', timeout: 5000 });
  return page;
}

/** Plays with real touch events only: lamps, "aah", drilling one tooth, returning the tool. */
async function treatment() {
  const page = await open('treatment');
  const cdp = await page.context().newCDPSession(page);
  const client = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const drag = async (from, to) => {
    const [a, b] = [await client(...from), await client(...to)];
    await touch('touchStart', a);
    for (let i = 1; i <= 8; i++) await touch('touchMove', { x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 });
  };
  const tap = async (x, y) => { await touch('touchStart', await client(x, y)); await touch('touchEnd'); };
  const until = (test) => page.waitForFunction(`(${test})(window.debug.game.state)`, null, { timeout: 8000 });
  const layout = await page.evaluate(() => window.debug.layout());
  const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];

  for (const lamp of layout.lamps) {
    await tap(...mid(layout.switches[layout.lamps.indexOf(lamp)]));
    await drag([lamp.x, lamp.y], [0, 625]);
    await touch('touchEnd');
  }
  await drag(mid(layout.bib), [0, 760]);
  await touch('touchEnd');
  await until(`(s) => s.phase === 'treat'`);
  await tap(...mid(layout.orders.find((o) => o.order === 'aah').rect));
  await until('(s) => s.patient.mouthOpen === 1');
  // The finger goes right onto the first cavity, as a child would do it.
  const [tooth, x, y] = await page.evaluate(() => {
    const i = window.debug.game.state.teeth.findIndex((t) => t.problem === 'cavity');
    const box = window.debug.toothBox(i, 1);
    return [i, box.x, box.y];
  });
  const drill = layout.slots.find((s) => s.tool === 'drill').rect;
  await drag(mid(drill), [x, y]);
  await until(`(s) => s.teeth[${tooth}].progress > 0.2`);
  await touch('touchEnd');
  await until('(s) => !s.tool.working && s.tool.active === "drill"');
  await tap(...mid(drill));
  await until('(s) => s.tool.active === null');
  // Carry a tool to another tray and put it down there.
  await tap(...mid(drill));
  await until('(s) => s.tool.active === "drill"');
  await tap(...mid(layout.trayNext));
  await page.waitForFunction(() => window.debug.layout().slots.some((s) => s.tool === 'brush'), null, { timeout: 5000 });
  await tap(...mid(layout.sign));
  await until('(s) => s.tool.active === null');
}

/** Pulls a lollipop out with a finger. */
async function lollipop() {
  const page = await open('lollipop', undefined, '&obstacle=lollipop');
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => { const g = window.debug.game; g.dispatch({ type: 'wearBib' }); for (const lamp of [0, 1, 2]) { g.dispatch({ type: 'toggleLamp', lamp }); g.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); } });
  const [a, b] = await page.evaluate(() => [window.debug.toClient(0, 580), window.debug.toClient(230, 700)]);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.debug.game.state.obstacle === null, null, { timeout: 5000 });
}

/** Two players: names, the call for each turn, photo and wall. */
async function pair() {
  const page = await open('pair', undefined, '&problems=stuck', async (p) => {
    await p.click('#pair');
    await p.fill('.one input', 'Mia');
    await p.click('#go');
  });
  const tap = async (key) => { const at = await page.evaluate((k) => { const r = window.debug.layout()[k]; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); }, key); await page.touchscreen.tap(at.x, at.y); };
  const state = (test) => page.waitForFunction(`(${test})(window.debug.game.state)`, null, { timeout: 8000 });
  await state("(s) => s.announcing && s.players.join() === 'Mia,Dr. Zahnfee'");
  await page.touchscreen.tap(590, 400);
  await state('(s) => !s.announcing && s.player === 0');
  await page.evaluate(() => {
    const { game, toothBox } = window.debug;
    const s = game.state;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    game.dispatch({ type: 'order', order: 'aah' });
    const i = s.teeth.findIndex((t) => t.problem);
    for (const tool of ['pick', 'floss']) {
      game.dispatch({ type: 'takeTool', tool });
      for (let k = 0; k < 330; k++) { const b = toothBox(i, s.patient.mouthOpen); game.dispatch({ type: 'pointer', x: b.x + s.patient.head.x, y: b.y + s.patient.head.y, down: true }); game.tick(); }
    }
  });
  await state('(s) => s.canContinue && s.photos.length === 1');
  await tap('wall');
  await state('(s) => s.wallOpen');
  await tap('wallClose');
  await state('(s) => !s.wallOpen');
  await tap('next');
  await state('(s) => s.announcing && s.player === 1');
}

async function main() {
  const page = await open('main');
  await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 5000 });
  await page.evaluate(() => document.exitFullscreen());
  await page.waitForSelector('#fullscreen', { state: 'visible' });
  await page.setViewportSize({ width: 820, height: 1180 });
  check(await page.isVisible('#rotate'), 'rotate hint missing in portrait');
  await page.setViewportSize({ width: 1280, height: 800 });
  check(!(await page.isVisible('#rotate')), 'rotate hint still visible in landscape');
  await page.waitForFunction(() => document.querySelector('canvas').clientWidth === 1280, null, { timeout: 5000 });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 600, 300);
  for (let y = 300; y <= 700; y += 50) await touch('touchMove', 600, y);
  await touch('touchEnd');
  check(await page.evaluate(() => scrollY === 0 && visualViewport.scale === 1), 'page moved while dragging');
}

const denied = () => open('denied', () => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('no')); });
const missing = () => open('missing', () => { Element.prototype.requestFullscreen = undefined; });

const results = await Promise.allSettled([main(), treatment(), lollipop(), pair(), denied(), missing()]);
for (const r of results) if (r.status === 'rejected') errors.push(String(r.reason));
await browser.close();
await server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('smoke ok');
