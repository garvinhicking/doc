// Plays the built game in a real browser and fails on any console error.
import { AsyncLocalStorage } from 'node:async_hooks';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
/** What a test has opened, to be closed when it is done; pages left open go on drawing. */
const opened = new AsyncLocalStorage();
const newContext = browser.newContext.bind(browser);
browser.newContext = async (options) => { const context = await newContext(options); opened.getStore()?.push(context); return context; };
const url = server.resolvedUrls.local[0] + '?debug&seed=1';
const errors = [];
const check = (ok, text) => ok || errors.push(text);

/** The clock of the page runs ahead by whatever was skipped, so that everything measured in real time fits as well. */
const CLOCK = () => { const real = performance.now.bind(performance); let ahead = 0; performance.now = () => real() + ahead; window.runAhead = (ms) => { ahead += ms; }; const stamp = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp').get; Object.defineProperty(Event.prototype, 'timeStamp', { get() { return stamp.call(this) + ahead; } }); };
/**
 * Time in the game only passes when a test waits, and then at once: long animations do not hold up the tests, and a busy
 * computer does not change what happens. `page.real(ms)` waits for things outside the game, such as storage.
 */
function skipTime(page) {
  const [wait, forFunction, forSelector, click] = ['waitForTimeout', 'waitForFunction', 'waitForSelector', 'click'].map((key) => page[key].bind(page));
  // Only the last picture is painted, and none at all between two moves of a finger.
  // The clock moves along picture by picture, for whoever looks at it in between.
  // The browser hands on the last move of a finger with its own next picture; nothing is skipped before that.
  let moved = false;
  const skip = async (ms) => { const late = moved; moved = false; return page.evaluate(async ([time, late]) => { const { skip } = window.debug ?? {}; if (!skip) return false; if (late) await new Promise((ok) => requestAnimationFrame(ok)); for (let left = time; left > 0; left -= 100) { const part = Math.min(left, 100); window.runAhead(part); skip(part, left <= 100 && time > 30); } return true; }, [ms, late]); };
  page.real = wait;
  page.waitForTimeout = async (ms) => { if (!(await skip(ms))) await wait(ms); };
  page.waitForFunction = async (test, arg, options = {}) => {
    const { timeout = 30000 } = options;
    const from = Date.now();
    for (let gone = 0; gone < timeout || Date.now() - from < Math.min(timeout, 5000); gone += 50) {
      const value = await page.evaluate(test, arg);
      if (value) return { jsonValue: async () => value };
      await skip(50);
      if (gone > 1000) await wait(5);
    }
    return forFunction(test, arg, { ...options, timeout: 100 });
  };
  /** Goes on until something in the page has happened. */
  const meanwhile = async (promise) => {
    let open = true;
    const done = promise.finally(() => { open = false; });
    done.catch(() => {});
    while (open) { await Promise.race([done.catch(() => {}), wait(40)]); if (open) await skip(50).catch(() => {}); }
    return done;
  };
  // Between two touches a picture passes, as with a real finger.
  const picture = () => page.evaluate(() => { if (!window.debug?.skip) return; window.runAhead(16); window.debug.skip(16, false); }).catch((e) => { if (!/context was destroyed/.test(e)) throw e; });
  const context = page.context();
  const newSession = context.newCDPSession.bind(context);
  context.newCDPSession = async (target) => {
    const cdp = await newSession(target);
    const send = cdp.send.bind(cdp);
    cdp.send = async (method, params) => { const result = await send(method, params); if (method === 'Input.dispatchTouchEvent') { moved = params.type === 'touchMove'; await picture(); } return result; };
    return cdp;
  };
  // The browser tells about a new size with its own next picture.
  const resize = page.setViewportSize.bind(page);
  page.setViewportSize = async (size) => { await resize(size); await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())))); };
  const tap = page.touchscreen.tap.bind(page.touchscreen);
  page.touchscreen.tap = async (x, y) => { await tap(x, y); await picture(); };
  page.waitForSelector = (...args) => meanwhile(forSelector(...args));
  page.click = (...args) => meanwhile(click(...args));
}

/** `live`: with the real clock, as on a tablet. */
async function open(name, init, query = '', begin = (page) => page.click('#start'), live = false) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('console', (m) => /deprecat/i.test(m.text()) && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  if (init) await page.addInitScript(init);
  await page.addInitScript(CLOCK);
  // Visits to the emergency room only begin with a ride where that is what is tested.
  await page.goto(url + query + (query.includes('ride=') ? '' : '&ride=0'));
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  if (!live) skipTime(page);
  await begin(page);
  await page.waitForSelector('#title', { state: 'hidden', timeout: 5000 });
  return page;
}

/** Plays with real touch events only: lamps, "aah", drilling one tooth, returning the tool. */
async function treatment() {
  const page = await open('treatment', undefined, '', undefined, true);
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
  // Under the loupe the finger goes from one brown spot to the next.
  for (const from = Date.now(); Date.now() - from < 20000;) {
    const [p, next] = await page.evaluate((i) => { const a = window.debug.fineAim(); const p = a && window.debug.camera.toScreen(a); return [window.debug.game.state.teeth[i].progress, p && window.debug.toClient(...window.debug.fingerFor(p.x, p.y))]; }, tooth);
    if (p > 0.2) break;
    if (next) await touch('touchMove', next);
    await page.waitForTimeout(16);
  }
  await until(`(s) => s.closeup === ${tooth} && s.teeth[${tooth}].progress > 0.2`);
  await touch('touchEnd');
  await until('(s) => !s.tool.working && s.tool.active === "drill"');
  await tap(...mid(drill));
  await until('(s) => s.tool.active === null');
  // Carry a tool to another tray and put it down there.
  await tap(...mid(drill));
  await until('(s) => s.tool.active === "drill"');
  await tap(...mid(layout.trayNext));
  await page.waitForFunction(() => window.debug.layout().slots.some((s) => s.tool === 'brush'), null, { timeout: 5000 });
  // The tray slides in first; on a busy computer that takes a while.
  await page.waitForTimeout(900);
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
  const page = await open('pair', undefined, '&problems=plaque', async (p) => {
    await p.click('#pair');
    await p.fill('.one input', 'Mia');
    await p.press('.one input', 'Enter');
    check(await p.evaluate(() => document.activeElement.matches('.two input')), 'enter does not lead to the second name');
    await p.press('.two input', 'Enter');
  });
  const tap = async (key) => { const at = await page.evaluate((k) => { const r = window.debug.layout()[k]; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); }, key); await page.touchscreen.tap(at.x, at.y); };
  const state = (test) => page.waitForFunction(`(${test})(window.debug.game.state)`, null, { timeout: 8000 });
  await state("(s) => s.announcing && s.players.join() === 'Mia,Dr. Zahnfee'");
  await state('(s) => s.time > s.announcedAt + 0.9');
  await page.touchscreen.tap(590, 400);
  await state('(s) => !s.announcing && s.player === 0');
  await page.evaluate(() => {
    const { game, toothBox } = window.debug;
    const s = game.state;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    game.dispatch({ type: 'order', order: 'aah' });
    const i = s.teeth.findIndex((t) => t.problem);
    for (const tool of ['toothpaste', 'brush', 'shower']) {
      game.dispatch({ type: 'takeTool', tool });
      const { step } = s.teeth[i];
      for (let k = 0; k < 9000 && s.teeth[i].step === step && !s.teeth[i].healed; k++) {
        if (!s.patient.mouthWanted || s.patient.tongueWanted) game.dispatch({ type: 'order', order: 'aah' });
        const b = toothBox(i, s.patient.mouthOpen);
        const rest = window.debug.fineAim();
        game.dispatch({ type: 'pointer', x: (rest ? rest.x : b.x + s.patient.head.x) + ((k >> 3) % 2 ? 9 : -9), y: rest ? rest.y : b.y + s.patient.head.y, down: true });
        game.tick();
      }
      game.dispatch({ type: 'pointer', x: 0, y: 300, down: false });
    }
    // Clean teeth for everybody at the end.
    const last = s.teeth[18];
    game.dispatch({ type: 'takeTool', tool: last.problem === 'dull' ? 'brush' : 'whitener' });
    for (let k = 0; k < 9000 && !last.healed; k++) {
      if (!s.patient.mouthWanted || s.patient.tongueWanted) game.dispatch({ type: 'order', order: 'aah' });
      const hint = window.debug.gameHint();
      const p = hint ? { x: (hint.to ?? hint.at).x, y: (hint.to ?? hint.at).y + 490 } : { x: s.patient.head.x, y: 600 + s.patient.head.y };
      game.dispatch({ type: 'pointer', ...p, down: k % 240 > 4 });
      game.tick();
    }
  });
  await state('(s) => s.canContinue && s.photos.length === 1');
  await tap('wall');
  await state('(s) => s.wallOpen');
  await tap('finish');
  await tap('wallClose');
  await state('(s) => !s.wallOpen');
  await tap('next');
  await callIn(page, 'pair');
  await state('(s) => s.announcing && s.player === 1');
}

/** A finger resting on the sign keeps the tool, a tap puts it away. */
async function sign() {
  const page = await open('sign', undefined, '&problems=stuck');
  await page.evaluate(() => {
    const { game } = window.debug;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    game.dispatch({ type: 'takeTool', tool: 'drill' });
    game.dispatch({ type: 'turnTray', direction: 1 });
  });
  const at = await page.evaluate(() => { const r = window.debug.layout().sign; return window.debug.toClient(r.x + r.w / 2, r.y + r.h * 0.3); });
  const active = () => page.evaluate(() => window.debug.game.state.tool.active);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.waitForTimeout(700);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check((await active()) === 'drill', 'resting on the sign takes the tool away');
  await page.touchscreen.tap(at.x, at.y);
  check((await active()) === null, 'tapping the sign does not put the tool away');
}

/** On a phone the tools are on a shelf at the right edge: swiping scrolls, a tap or pulling sideways takes. */
async function shelf() {
  const page = await open('shelf', () => { Element.prototype.requestFullscreen = undefined; }, '&problems=cavity,plaque&inset=59,59,21&angle=90');
  await page.setViewportSize({ width: 852, height: 340 });
  await page.waitForFunction(() => window.debug.layout().rail, null, { timeout: 5000 });
  await page.evaluate(() => {
    const { game } = window.debug;
    game.state.greetings.length = 0;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
  });
  await page.waitForFunction(() => window.debug.layout().lit);
  await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page);
  const active = () => page.evaluate(() => window.debug.game.state.tool.active);
  const place = (tool) => page.evaluate((id) => { const r = window.debug.layout().slots.find((s) => s.tool === id)?.rect; return r && window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); }, tool);
  const swipe = async (from, dx, dy) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (dx * i) / 8, y: from.y + (dy * i) / 8 }] }); await page.waitForTimeout(16); }
    await page.waitForTimeout(200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const drill = await place('drill');
  await swipe({ x: drill.x, y: 290 }, 0, -270);
  await page.waitForTimeout(500);
  check((await active()) === null, 'scrolling takes a tool');
  const tray = await page.evaluate(() => window.debug.game.state.tray);
  check(tray > 0 && !(await place('drill')), `shelf did not scroll, tray ${tray}`);
  const brush = await place('brush');
  await page.touchscreen.tap(brush.x, brush.y);
  check((await active()) === 'brush', 'tapping the shelf takes nothing');
  await swipe({ x: drill.x, y: 60 }, 0, 260);
  await page.waitForTimeout(300);
  const sign = await page.evaluate(() => { const r = window.debug.layout().sign; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  if (!(await place('brush'))) { await page.touchscreen.tap(sign.x, sign.y); check((await active()) === null, 'the sign does not take the tool back'); }
  // A bent swipe of the thumb scrolls and takes nothing.
  const held = await active();
  await swipe({ x: drill.x, y: 200 }, -50, -100);
  await page.waitForTimeout(400);
  check((await active()) === held, 'a bent swipe takes a tool');
  await swipe({ x: drill.x, y: 100 }, 0, 200);
  await page.waitForTimeout(400);
  // The camera is close now; the tip must still land on the tooth under the finger.
  check(await page.evaluate(() => window.debug.camera.zoom > 1.1), 'camera did not come closer');
  await page.evaluate(() => window.debug.game.dispatch({ type: 'order', order: 'aah' }));
  await page.waitForFunction(() => window.debug.game.state.patient.mouthOpen === 1);
  const from = await place('drill');
  const to = await page.evaluate(() => { const { game, toothBox, camera, toClient } = window.debug; const s = game.state; const b = toothBox(s.teeth.findIndex((t) => t.problem === 'cavity'), 1); const p = camera.toScreen({ x: b.x + s.patient.head.x, y: b.y + s.patient.head.y }); return toClient(...window.debug.fingerFor(p.x, p.y)); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let i = 1; i <= 40; i++) { const k = Math.min(1, i / 12); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * k + (i % 2), y: from.y + (to.y - from.y) * k }] }); await page.waitForTimeout(16); }
  check((await active()) === 'drill', 'pulling a tool off the shelf fails');
  await page.waitForFunction(() => window.debug.game.state.closeup !== null, null, { timeout: 5000 }).catch(() => check(false, 'the tip misses the tooth under the finger'));
  // Drills on under the glass; the finger keeps more distance on small screens.
  const drilled = () => page.evaluate(() => window.debug.game.state.teeth.find((t) => t.problem === 'cavity').progress);
  const before = await drilled();
  for (let k = 0; k < 150 && (await drilled()) < before + 0.15; k++) {
    const at = await page.evaluate(() => { const { fineAim, camera, toClient, layout, game } = window.debug; const a = fineAim(); if (!a) return null; const p = camera.toScreen(a); return toClient(p.x, p.y + game.state.tool.lift * camera.zoom); });
    if (at) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at] });
    await page.waitForTimeout(16);
  }
  check((await drilled()) >= before + 0.15, 'drilling under the glass gets nowhere on a phone');
  // A resting finger keeps the tip while the camera moves back.
  const off = async () => page.evaluate(() => { const { game, camera } = window.debug; const p = camera.toScreen(game.state.tool.tip); return [p.x, p.y + game.state.tool.lift * camera.zoom]; });
  // Browsers hand over the last move with the next picture.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const rest = await off();
  await page.evaluate(() => { const l = window.debug.game.state.lamps[0]; l.on = false; l.level = 0; });
  await page.waitForFunction(() => window.debug.camera.zoom === 1, null, { timeout: 5000 });
  const now = await off();
  check(Math.hypot(now[0] - rest[0], now[1] - rest[1]) < 2, `tip slides ${rest} to ${now} while the camera moves`);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** Every panel can be put elsewhere by its grip, works there, is remembered and goes back on a double tap. */
async function panels() {
  const page = await open('panels', undefined, '&problems=cavity');
  const ready = () => page.evaluate(() => {
    const { game } = window.debug;
    game.state.greetings.length = 0;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
  }).then(() => page.waitForFunction(() => window.debug.layout().lit)).then(() => page.waitForTimeout(700));
  await ready();
  const cdp = await page.context().newCDPSession(page);
  const shownGrip = () => page.evaluate(() => window.debug.shownGrip());
  /** The grip comes once the background of the box is tapped. */
  const grip = async (panel) => {
    const bare = await page.evaluate((p) => {
      const { layout, boxAt, toClient } = window.debug;
      const l = layout();
      const r = { tools: l.tray, orders: l.bubble, note: l.caption, pins: { x: l.pins[0].rect.x, y: l.pins[0].rect.y, w: l.pins.at(-1).rect.x + l.pins.at(-1).rect.w - l.pins[0].rect.x, h: l.pins.at(-1).rect.y + l.pins.at(-1).rect.h - l.pins[0].rect.y } }[p];
      for (let y = r.y - 14; y < Math.min(996, r.y + r.h + 14); y += 5) for (let x = r.x - 14; x < r.x + r.w + 14; x += 5) if (boxAt(l, x, y, true) === p) return toClient(x, y);
      return null;
    }, panel);
    check(bare, `no background of ${panel} to tap`);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [bare] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    check((await shownGrip()) === panel, `tapping the background of ${panel} shows the grip of ${await shownGrip()}`);
    return page.evaluate((p) => { const h = window.debug.layout().handles.find((e) => e.panel === p); return window.debug.toClient(h.x, h.y); }, panel);
  };
  const drag = async (from, dx, dy) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (dx * i) / 6, y: from.y + (dy * i) / 6 }] }); await page.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const places = () => page.evaluate(() => { const l = window.debug.layout(); return { tools: l.tray.y, orders: l.bubble.y, note: l.caption.y, pins: l.pins[0].rect.y }; });
  const active = () => page.evaluate(() => window.debug.game.state.tool.active);
  const start = await places();
  for (const panel of ['pins', 'note', 'orders', 'tools']) await drag(await grip(panel), 0, -60);
  const moved = await places();
  for (const panel of ['pins', 'note', 'orders', 'tools']) check(start[panel] - moved[panel] > 40, `${panel} did not move: ${start[panel]} to ${moved[panel]}`);
  check((await active()) === null, 'moving a panel takes a tool');
  const middle = (find) => page.evaluate((f) => { const r = new Function('l', `return ${f}`)(window.debug.layout()).rect; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); }, find);
  for (const [find, tool] of [["l.pins.find((p) => p.tool === 'suction')", 'suction'], ["l.slots.find((p) => p.tool === 'drill')", 'drill']]) {
    const at = await middle(find);
    await page.touchscreen.tap(at.x, at.y);
    check((await active()) === tool, `${tool} cannot be taken from a moved panel`);
  }
  const aah = await middle("l.orders.find((o) => o.order === 'aah')");
  await page.touchscreen.tap(aah.x, aah.y);
  check(await page.evaluate(() => window.debug.game.state.patient.mouthWanted), 'moved orders do nothing');
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  check(/^Build \S+ (· )?\d\d\.\d\d\.\d{4}, \d\d:\d\d$/.test(await page.textContent('#build')) && await page.isVisible('#build'), `build info says ${await page.textContent('#build')}`);
  await page.click('#start');
  await ready();
  check(JSON.stringify(await places()) === JSON.stringify(moved), 'panels are not remembered');
  // The system may take the finger away in the middle of it.
  const from = await grip('orders');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (const k of [30, 60, 90]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x - k, y: from.y + k }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  check(JSON.stringify(await places()) === JSON.stringify(moved), 'an aborted drag moves the panel');
  // During a blackout everything makes room for the switches.
  await page.evaluate(() => { const l = window.debug.game.state.lamps[0]; l.on = false; l.level = 0; });
  await page.waitForFunction((y) => window.debug.layout().tray.y === y, start.tools, { timeout: 5000 });
  await page.evaluate(() => window.debug.game.dispatch({ type: 'toggleLamp', lamp: 0 }));
  await page.waitForFunction((y) => window.debug.layout().tray.y === y, moved.tools, { timeout: 5000 });
  const at = await grip('pins');
  await page.touchscreen.tap(at.x, at.y);
  await page.touchscreen.tap(at.x, at.y);
  check((await places()).pins === start.pins, 'double tap does not put the panel back');
}

/** The finger rests beside the tooth on the chosen side, the tip still works on it; the game waits while options are open. */
async function handOffset() {
  const page = await open('handOffset', undefined, '&problems=cavity', async (p) => {
    await p.click('#open-options');
    await p.click('[data-offset=left]');
    await p.click('#options .close');
    await p.click('#start');
  });
  await page.evaluate(() => {
    const { game } = window.debug;
    game.state.greetings.length = 0;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    game.dispatch({ type: 'order', order: 'aah' });
    game.dispatch({ type: 'takeTool', tool: 'drill' });
  });
  await page.waitForFunction(() => window.debug.game.state.patient.mouthOpen === 1);
  const cdp = await page.context().newCDPSession(page);
  const client = (dx, dy) => page.evaluate(([a, b]) => { const { game, toothBox, camera, toClient } = window.debug; const s = game.state; const t = toothBox(s.teeth.findIndex((e) => e.problem === 'cavity'), 1); const p = camera.toScreen({ x: t.x + s.patient.head.x, y: t.y + s.patient.head.y }); const c = toClient(p.x, p.y); return { x: c.x + a, y: c.y + b }; }, [dx, dy]);
  for (const [offset, dx, dy] of [['left', 94, 0], ['right', -94, 0], ['up', 0, 94], ['down', 0, -94]]) {
    const time = await page.evaluate(() => window.debug.game.state.time);
    await page.click('#gear');
    const paused = await page.evaluate(() => window.debug.game.state.time);
    await page.click(`[data-offset=${offset}]`);
    await page.waitForTimeout(150);
    check(paused >= time && Math.abs((await page.evaluate(() => window.debug.game.state.time)) - paused) < 0.1, 'game runs on behind the options');
    await page.click('#options .close');
    const at = await client(dx, dy);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await page.waitForFunction(() => window.debug.game.state.closeup !== null, null, { timeout: 4000 }).catch(() => check(false, `tip misses the tooth with offset ${offset}`));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.evaluate(() => { const { game } = window.debug; game.dispatch({ type: 'returnTool' }); game.dispatch({ type: 'takeTool', tool: 'drill' }); });
    await page.waitForFunction(() => window.debug.game.state.closeup === null);
  }
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  check(await page.getAttribute('[data-offset=down]', 'aria-checked') === 'true', 'hand offset is not remembered');
}

/** Aim with one finger, set the tool off with another one, in every kind of profession. */
async function aiming(profession, width, height) {
  const name = `aiming ${profession} ${width}`;
  const settings = `if (!localStorage.getItem('wackelzahn.options')) localStorage.setItem('wackelzahn.options', '{"trigger":true,"fullscreen":false}'); Element.prototype.requestFullscreen = undefined;`;
  const page = await open(name, settings, `&seed=3${profession === 'dentist' ? '&problems=cavity' : ''}`, async (p) => { await p.setViewportSize({ width, height }); await p.click(`button[data-profession=${profession}]`); await p.click('#start'); });
  await page.waitForTimeout(900);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const button = async () => { await page.waitForSelector('#trigger:not([hidden])', { timeout: 3000 }).catch(() => check(false, `${name}: no button`)); const b = await page.locator('#trigger').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height * 0.6, id: 2 }; };
  /** Finger, so that the tip is here. */
  const under = async (x, y) => ({ ...(await page.evaluate(([a, b]) => window.debug.toClient(...window.debug.fingerFor(a, b)), [x, y])), id: 1 });
  check(!(await page.isVisible('#trigger')), `${name}: button without a tool`);
  // What tells that the tool has done something, and where it wants to be.
  const job = {
    salon: () => { const { salon } = window.debug; Object.assign(salon.state.head, { jewels: {} }); salon.dispatch({ type: 'turnTray', direction: 1 }); salon.dispatch({ type: 'turnTray', direction: 1 }); salon.dispatch({ type: 'takeTool', tool: 'ring' }); return window.debug.nose(); },
    ent: () => { const { clinic } = window.debug; const s = clinic.state; s.cases = [{ ...s.cases[0], id: 'thing', zone: 'nose', step: 0, parts: [0], tray: ['torch', 'hook'], solved: false }]; clinic.dispatch({ type: 'enter', zone: 'nose' }); clinic.dispatch({ type: 'takeTool', tool: 'torch' }); return { x: 70, y: 290 }; },
    race: () => { const { belly } = window.debug; belly.state.troubles = [{ id: 'bloat', step: 0, progress: 0, spots: [], solved: false }]; belly.dispatch({ type: 'takeTool', tool: 'stethoscope' }); return { x: -150, y: 540 }; },
    dentist: () => {
      const { game, toothBox } = window.debug;
      game.state.greetings.length = 0;
      game.state.obstacle = null;
      game.dispatch({ type: 'wearBib' });
      for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
      game.dispatch({ type: 'order', order: 'aah' });
      game.dispatch({ type: 'takeTool', tool: 'drill' });
      const s = game.state;
      const b = toothBox(s.teeth.findIndex((t) => t.problem === 'cavity'), 1);
      return { x: b.x + s.patient.head.x, y: b.y + s.patient.head.y };
    },
  }[profession];
  const at = await page.evaluate(job);
  await page.waitForTimeout(profession === 'dentist' ? 1800 : 500);
  const done = () => page.evaluate((who) => { const d = window.debug; return who === 'salon' ? Object.values(d.salon.state.head.jewels).filter(Boolean).length : who === 'ent' ? d.clinic.state.cases[0].step + d.clinic.state.cases[0].parts[0] : who === 'race' ? d.belly.state.troubles[0].step + d.belly.state.troubles[0].progress : d.game.state.closeup === null ? 0 : 1; }, profession);
  // The test begins with a mouse, which needs no button.
  await touch('touchStart', await under(at.x, at.y));
  await touch('touchEnd');
  const fire = await button();
  const f = await under(at.x, at.y);
  await touch('touchStart', { ...f, x: f.x + 30 });
  await touch('touchMove', f);
  await page.waitForTimeout(700);
  check((await done()) === 0, `${name}: works without the button`);
  await touch('touchStart', f, fire);
  await page.waitForTimeout(700);
  check((await done()) > 0, `${name}: the button does nothing`);
  check(await page.evaluate(() => document.getElementById('trigger').classList.contains('held')), `${name}: the button does not show that it is held`);
  await touch('touchEnd', fire);
  const down = () => page.evaluate(() => { const d = window.debug; return (d.clinic ?? d.salon ?? d.belly ?? d.game).state.tool.down; });
  await page.waitForTimeout(80);
  check(!(await down()), `${name}: works on after the button`);
  await touch('touchEnd');
  if (profession !== 'salon') return;
  // One hand after the other: the ring comes off again where it was aimed.
  await touch('touchStart', fire);
  await touch('touchEnd');
  await page.waitForTimeout(80);
  check((await done()) === 0, `${name}: the tool did not stay where it was aimed`);
  // Another tool in the hand wants a press of its own, and nothing stays pressed behind the options.
  await touch('touchStart', fire);
  await page.evaluate(() => { const { salon } = window.debug; salon.state.head.jewels = {}; salon.dispatch({ type: 'takeTool', tool: 'stud' }); });
  await page.waitForTimeout(80);
  await touch('touchStart', fire, f);
  await page.waitForTimeout(80);
  check((await done()) === 0, `${name}: a new tool works without a new press`);
  await touch('touchEnd');
  await touch('touchStart', fire);
  await page.evaluate(() => document.getElementById('gear').click());
  await page.waitForSelector('#trigger', { state: 'hidden', timeout: 2000 }).catch(() => check(false, `${name}: the button stays behind the options`));
  check(!(await down()), `${name}: the button stays pressed behind the options`);
  await touch('touchEnd');
  await page.evaluate(() => document.querySelector('#options .close').click());
  await page.evaluate(() => { const { salon } = window.debug; salon.state.head.jewels = {}; });
  // The button goes where it is dragged and lies there after a reload.
  // It comes back with the next picture after the options.
  await button();
  const grip = await page.locator('#trigger .grip').boundingBox();
  const from = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
  await touch('touchStart', from);
  for (let i = 1; i <= 8; i++) await touch('touchMove', { x: from.x + (width * 0.7 * i) / 8, y: from.y });
  await touch('touchEnd');
  check((await done()) === 0, `${name}: dragging the button sets off the tool`);
  const moved = await button();
  check(moved.x > width * 0.6, `${name}: the button cannot be moved: ${moved.x}`);
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  await page.click('button[data-profession=salon]');
  await page.click('#start');
  await page.waitForTimeout(700);
  await page.evaluate(() => window.debug.salon.dispatch({ type: 'takeTool', tool: 'scissors' }));
  // The mouse of the test hides the button until a finger comes.
  await touch('touchStart', { x: width / 2, y: height / 2 });
  await touch('touchEnd');
  const again = await button();
  check(Math.abs(again.x - moved.x) < 3, `${name}: the place is forgotten`);
}

/** With an offset the finger may land on tools or helpers; if the tip is where the tool is needed, it works. */
async function reach() {
  const cases = [
    ['up', 1180, 820, 'coatedTongue', 16, 'tongueCleaner'], ['up', 1180, 820, 'dryLips', 17, 'lipBalm'], ['up', 667, 331, 'dryLips', 17, 'lipBalm'],
    ['left', 667, 331, 'cavity', 7, 'drill'], ['left', 852, 340, 'cavity', 15, 'drill', true], ['right', 852, 340, 'cavity', 8, 'drill', true],
  ];
  await Promise.all(cases.map(async ([offset, width, height, problem, spot, tool, pair]) => {
    const name = `reach ${offset} ${width} ${problem} ${spot}`;
    const page = await open(name, `localStorage.setItem('wackelzahn.options', '{"handOffset":"${offset}","fullscreen":false}'); Element.prototype.requestFullscreen = undefined;`, '', async (p) => {
      await p.setViewportSize({ width, height });
      if (pair) { await p.click('#pair'); await p.click('#go'); } else await p.click('#start');
    });
    if (pair) await page.waitForFunction(() => window.debug.game.state.time > window.debug.game.state.announcedAt + 0.9);
    await page.evaluate(([p, i]) => {
      const { game } = window.debug;
      const s = game.state;
      game.dispatch({ type: 'beginTurn' });
      s.greetings.length = 0;
      s.obstacle = null;
      s.teeth.forEach((t, k) => { t.problem = k === i ? p : null; });
      game.dispatch({ type: 'wearBib' });
      for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
      game.dispatch({ type: 'order', order: 'aah' });
      if (i === 16) game.dispatch({ type: 'order', order: 'tongueOut' });
    }, [problem, spot]);
    await page.waitForTimeout(1800);
    // The needed step of the cavity is drilling, that of the others their own tool.
    const at = await page.evaluate(([i, t]) => {
      const { game, spotBox, camera, aim, toClient } = window.debug;
      const s = game.state;
      game.dispatch({ type: 'takeTool', tool: t });
      const b = spotBox(i, 1);
      const p = camera.toScreen({ x: b.x + s.patient.head.x, y: b.y + s.patient.head.y });
      let y = 0;
      while (y < 1100 && y + aim(y).y < p.y) y += 1;
      return toClient(p.x - aim(y).x, y);
    }, [spot, tool]);
    check(at.y < height, `${name}: finger leaves the screen at ${at.y}`);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await page.waitForFunction((i) => { const s = window.debug.game.state; return s.tool.down && (s.closeup === i || (s.tool.contact.kind === 'tooth' && s.tool.contact.tooth === i)); }, spot, { timeout: 3000 })
      .catch(async () => check(false, `${name}: ${await page.evaluate(() => { const s = window.debug.game.state; return JSON.stringify([s.tool, s.closeup, s.helpers, s.patient.mouthOpen]); })}`));
    check(await page.evaluate(() => window.debug.game.state.tool.active) === tool, `${name}: another tool was taken`);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    // A short tap at the same place still means the button.
    if (width === 1180 && spot === 16) {
      const other = await page.evaluate(([x, y]) => window.debug.layout().slots.find(({ rect: r }) => { const [a, b] = [window.debug.toClient(r.x, r.y), window.debug.toClient(r.x + r.w, r.y + r.h)]; return x > a.x && x < b.x && y > a.y && y < b.y; })?.tool, [at.x, at.y]);
      await page.touchscreen.tap(at.x, at.y);
      if (other) check(await page.evaluate(() => window.debug.game.state.tool.active) === other, `${name}: a tap on ${other} does not take it`);
    }
    await page.close();
  }));
}

/** Pulls off a hat, strokes the head and gives a high five with a finger. */
async function greetings() {
  const page = await open('greetings');
  await page.evaluate(() => window.debug.game.state.greetings.push(...['hat', 'shades', 'pat', 'highfive'].map((id) => ({ id, style: 1, progress: 0, pull: { x: 0, y: 0 }, done: false }))));
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [await page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y])] });
  const swipe = async (...points) => { await touch('touchStart', ...points[0]); for (const p of points.slice(1)) await touch('touchMove', ...p); await touch('touchEnd'); };
  await swipe([0, 115], [80, 115], [200, 115]);
  await swipe([-105, 330], [-200, 340], [-300, 340]);
  await swipe(...Array.from({ length: 14 }, (_, i) => [i % 2 ? 110 : -110, 225]));
  await swipe([405, 500], [406, 500]);
  const open_ = await page.evaluate(() => window.debug.game.state.greetings.filter((g) => !g.done).map((g) => g.id));
  check(open_.length === 0, `greetings left: ${open_}`);
}

/** Chooses the tricky level, brushes with a rubbing finger and taps a crown on. */
async function techniques() {
  const page = await open('techniques', undefined, '&problems=plaque,goldTooth', async (p) => { await p.click('[data-level=tricky]'); await p.click('#start'); });
  check(await page.evaluate(() => window.debug.game.state.level) === 'tricky', 'level not taken over');
  await page.evaluate(() => {
    const g = window.debug.game;
    g.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { g.dispatch({ type: 'toggleLamp', lamp }); g.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    g.dispatch({ type: 'order', order: 'aah' });
    for (const t of g.state.teeth) { if (t.problem === 'plaque') t.step = 1; if (t.problem === 'goldTooth') t.step = 2; }
  });
  await page.waitForTimeout(700);
  const cdp = await page.context().newCDPSession(page);
  const spot = (problem) => page.evaluate((id) => { const s = window.debug.game.state; const i = s.teeth.findIndex((t) => t.problem === id); const b = window.debug.toothBox(i, s.patient.mouthOpen); return { i, ...window.debug.toClient(b.x + s.patient.head.x, b.y + s.patient.head.y) }; }, problem);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const step = (i) => page.evaluate((k) => window.debug.game.state.teeth[k].step, i);
  // A bare finger asks the patient what hurts.
  const asked = await spot('goldTooth');
  await touch('touchStart', asked.x, asked.y);
  await touch('touchEnd');
  check(await page.evaluate((i) => window.debug.game.state.examined === i, asked.i), 'tapping a tooth did not examine it');
  await page.evaluate(() => window.debug.game.dispatch({ type: 'takeTool', tool: 'brush' }));
  const plaque = await spot('plaque');
  const at = plaque;
  await touch('touchStart', plaque.x, plaque.y);
  for (let k = 0; k < 500 && await step(plaque.i) === 1; k++) {
    // Under the loupe the finger follows the rests; the tip is above it.
    const rest = await page.evaluate(() => { const a = window.debug.fineAim(); const p = a && window.debug.camera.toScreen(a); return p && window.debug.toClient(...window.debug.fingerFor(p.x, p.y)); });
    if (rest) Object.assign(at, rest);
    await touch('touchMove', at.x + (k % 2 ? 12 : -12), at.y);
    await page.waitForTimeout(16);
  }
  await touch('touchEnd');
  check(await step(plaque.i) === 2, 'rubbing did not finish the brush step');
  await page.evaluate(() => window.debug.game.dispatch({ type: 'takeTool', tool: 'crown' }));
  const broken = await spot('goldTooth');
  for (let k = 0; k < 20 && await step(broken.i) === 2; k++) { await touch('touchStart', broken.x, broken.y); await page.waitForTimeout(90); await touch('touchEnd'); await page.waitForTimeout(60); }
  check(await step(broken.i) === 3, 'tapping did not finish the crown');
}

/** Two children at once: the teddy comes first, then the drill works beside it. */
async function assistant() {
  const page = await open('assistant', undefined, '&problems=cavity', async (p) => { await p.click('#pair'); await p.click('#go'); });
  await page.waitForFunction(() => window.debug.game.state.time > window.debug.game.state.announcedAt + 0.9);
  await page.evaluate(() => {
    const g = window.debug.game;
    g.dispatch({ type: 'beginTurn' });
    g.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { g.dispatch({ type: 'toggleLamp', lamp }); g.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    g.dispatch({ type: 'order', order: 'aah' });
    g.dispatch({ type: 'takeTool', tool: 'drill' });
  });
  await page.waitForTimeout(700);
  const at = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const [home, cheek] = [{ ...await at(-318, 770), id: 1 }, { ...await at(-210, 480), id: 1 }];
  const tooth = await page.evaluate(() => { const s = window.debug.game.state; const b = window.debug.toothBox(s.teeth.findIndex((t) => t.problem), s.patient.mouthOpen); return { ...window.debug.toClient(b.x + s.patient.head.x, b.y + s.patient.head.y), id: 2 }; });
  await touch('touchStart', home);
  await touch('touchMove', cheek);
  await touch('touchStart', cheek, tooth);
  // The teddy only helps while it is moved, so it goes on until the loupe is open as well.
  const both = () => page.evaluate(() => { const s = window.debug.game.state; return s.closeup !== null && s.tool.down && s.helpers[0].working; });
  let together = false;
  for (let k = 0; k < 150 && !together; k++) { await touch('touchMove', { ...cheek, x: cheek.x + (k % 2) * 20 }, tooth); await page.waitForTimeout(20); together = await both(); }
  check(together, `both at once: ${await page.evaluate(() => { const s = window.debug.game.state; return JSON.stringify([s.phase, s.tool, s.helpers, s.closeup]); })}`);
  // Only the finger with the drill lifts.
  await touch('touchEnd', tooth);
  await page.waitForFunction(() => { const s = window.debug.game.state; return !s.tool.down && s.helpers[0].held; }, null, { timeout: 5000 });
  await touch('touchEnd');
  await page.waitForFunction(() => !window.debug.game.state.helpers[0].held, null, { timeout: 5000 });
}

/** One finger drills, another one catches germs. */
async function germs() {
  const page = await open('germs', undefined, '&problems=cavity,plaque&surprise=germs');
  await page.evaluate(() => {
    const g = window.debug.game;
    g.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { g.dispatch({ type: 'toggleLamp', lamp }); g.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    g.dispatch({ type: 'order', order: 'aah' });
    g.state.surprise.steps = 0;
    g.dispatch({ type: 'takeTool', tool: 'drill' });
  });
  await page.waitForFunction(() => window.debug.game.state.surprise.stage === 'running', null, { timeout: 5000 });
  await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page);
  const tooth = await page.evaluate(() => { const s = window.debug.game.state; const b = window.debug.toothBox(s.teeth.findIndex((t) => t.problem === 'cavity'), s.patient.mouthOpen); return { ...window.debug.toClient(b.x + s.patient.head.x, b.y + s.patient.head.y), id: 1 }; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tooth] });
  await page.waitForFunction(() => window.debug.game.state.closeup !== null, null, { timeout: 5000 });
  const total = await page.evaluate(() => window.debug.game.state.surprise.germs.length);
  for (let k = 0; k < 20; k++) {
    const at = await page.evaluate(() => { const { game, germAt, toClient } = window.debug; const s = game.state; const g = s.surprise?.germs.find((x) => !x.caught); if (!g) return null; const p = germAt(g, s.time - s.surprise.startedAt + 0.05); return { ...toClient(p.x + s.patient.head.x, p.y + s.patient.head.y), id: 2 }; });
    if (!at) break;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tooth, at] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [at] });
  }
  const { caught, down } = await page.evaluate(() => { const s = window.debug.game.state; return { caught: s.surprise.germs.filter((g) => g.caught).length, down: s.tool.down }; });
  check(caught === total && down, `germs caught ${caught} of ${total}, drill down: ${down}`);
}

/** Turned phone: the browser first reports a height that is too tall and corrects it without an event. */
async function rotation() {
  // The browser reports new sizes in its own time, so this one really waits.
  // iPhones have no fullscreen for pages.
  const page = await open('rotation', () => { Element.prototype.requestFullscreen = undefined; });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.real(200);
  await page.addStyleTag({ content: '#stage.tall { bottom: auto !important; height: 664px !important; }' });
  await page.evaluate(() => document.getElementById('stage').classList.add('tall'));
  await page.setViewportSize({ width: 844, height: 340 });
  await page.real(200);
  await page.evaluate(() => document.getElementById('stage').classList.remove('tall'));
  await page.real(600);
  const [w, h, tray] = await page.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return [c.width, c.height, window.debug.toClient(0, 1000).y]; });
  check(w === 844 && h === 340 && tray <= 341, `after turning the canvas is ${w}x${h}, the tray ends at ${tray}`);
}

/** Ending the round needs a second tap and leads back to the title. */
async function finish() {
  const page = await open('finish');
  await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); g.dispatch({ type: 'openWall' }); });
  await page.waitForFunction(() => window.debug.game.state.wallOpen);
  await page.waitForTimeout(150);
  const at = await page.evaluate(() => { const r = window.debug.layout().finish; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.touchscreen.tap(at.x, at.y);
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForTimeout(1200);
  check(await page.evaluate(() => window.debug.game.state.wallOpen), 'a double tap already ends the round');
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForSelector('#title', { state: 'visible', timeout: 8000 });
}

/** Photos are kept only on request, survive a reload and can be wiped. */
async function album() {
  const page = await open('album');
  const wall = () => page.evaluate(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); });
  const keep = async () => { const at = await page.evaluate(() => { const r = window.debug.layout().keep; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); }); await page.touchscreen.tap(at.x, at.y); };
  const count = () => page.evaluate(() => new Promise((resolve) => { const r = indexedDB.open('wackelzahn', 1); r.onsuccess = () => { const q = r.result.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => { r.result.close(); resolve(q.result.map((e) => Object.keys(e).sort().join())); }; }; }));
  await wall();
  await page.waitForTimeout(300);
  check((await count()).length === 0, 'photo kept without being asked');
  await page.evaluate(() => window.debug.game.dispatch({ type: 'openWall' }));
  await page.waitForFunction(() => window.debug.game.state.wallOpen);
  await page.waitForTimeout(150);
  // Saving takes as long as it takes, on a busy computer longer.
  const saved = async () => { for (let i = 0; i < 50 && (await count()).length === 0; i++) await page.waitForTimeout(100); };
  await keep();
  await saved();
  await keep();
  await keep();
  await page.waitForTimeout(500);
  await saved();
  const kept = await count();
  check(kept.length === 1 && kept[0] === 'background,id,image,name,problems,time', `album holds ${JSON.stringify(kept)}`);
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#open-album');
  await page.waitForFunction(() => document.querySelector('.photo img')?.naturalWidth > 100, null, { timeout: 5000 });
  await page.click('.photo');
  check(await page.isVisible('.photo li'), 'photo does not show what was healed');
  await page.click('.wipe');
  await page.waitForTimeout(1100);
  await page.click('.photo');
  await page.click('.wipe');
  await page.click('.wipe');
  check(await page.isVisible('#album'), 'a double tap wipes the album');
  await page.waitForTimeout(1100);
  await page.click('.wipe');
  await page.waitForSelector('#album', { state: 'hidden' });
  // The button goes once the empty album has been counted.
  await page.waitForSelector('#open-album', { state: 'hidden', timeout: 3000 }).catch(() => undefined);
  check(!(await page.isVisible('#open-album')) && (await count()).length === 0, 'album not empty after wiping');
  check(await page.evaluate(() => localStorage.getItem('wackelzahn.keep') === null), 'still keeping after wiping');
}

/** A fruit hops through the menu and a recorded voice greets; another voice speaks at the end of a treatment. */
async function fruit() {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`fruit: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`fruit: ${e}`));
  // This browser cannot decode the recordings, so every one becomes two seconds of silence.
  await page.addInitScript(() => {
    window.voices = []; window.loaded = [];
    const load = window.fetch;
    window.fetch = async (...args) => { const answer = await load(...args); if (String(args[0]).includes('voice-')) window.loaded.push(answer.status); return answer; };
    BaseAudioContext.prototype.decodeAudioData = async function (data) { if (data.byteLength < 10000) throw new Error('no recording'); return this.createBuffer(1, this.sampleRate * 2, this.sampleRate); };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) { if (this.buffer?.duration === 2) window.voices.push(args[0]); return start.apply(this, args); };
  });
  const ids = [];
  const menu = async () => {
    await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
    await page.waitForFunction(() => window.voices.length === 1, null, { timeout: 5000 });
    ids.push(await page.evaluate(() => document.querySelector('.fruit')?.dataset.fruit));
  };
  await page.goto(url);
  await menu();
  const under = await page.evaluate(() => { const r = document.querySelector('.fruit').getBoundingClientRect(); return document.elementsFromPoint(r.x + r.width / 2, Math.max(1, r.y + r.height / 2)).some((e) => e.closest('.fruit')); });
  check(!under, 'fruit: it catches fingers');
  await page.waitForFunction(() => !document.querySelector('.fruit'), null, { timeout: 15000 });
  await page.reload();
  await menu();
  check(ids[0] && ids[1] && ids[0] !== ids[1], `fruit: ${ids}`);
  await page.click('#start');
  await page.waitForSelector('#title', { state: 'hidden', timeout: 5000 });
  check(await page.evaluate(() => window.voices.length === 1), 'fruit: the greeting comes twice');
  await page.waitForFunction(() => !document.querySelector('.fruit'), null, { timeout: 5000 });
  await page.evaluate(() => { const s = window.debug.game.state; s.obstacle = null; for (const t of s.teeth) if (t.problem) t.healed = true; s.phase = 'treat'; s.partyAt = s.time; });
  await page.waitForFunction(() => window.voices.length === 2, null, { timeout: 10000 });
  await page.waitForTimeout(2500);
  check(await page.evaluate(() => window.voices.length === 2 && window.loaded.every((s) => s === 200)), 'fruit: not exactly one voice at the end');
  // Silence means silence.
  await page.evaluate(() => localStorage.setItem('wackelzahn.options', JSON.stringify({ tone: 'off' })));
  await page.reload();
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  await page.waitForTimeout(800);
  check(await page.evaluate(() => window.voices.length === 0 && document.querySelector('.fruit') !== null), 'fruit: a voice although the sound is off');
}

/** Hints are read by a voice on the device, never by an online one. */
const fakeVoice = (local, late = false) => `(() => {
  const spoken = (window.spoken = []);
  window.lateUntil = Infinity;
  const synth = Object.assign(new EventTarget(), { getVoices: () => ${late} && performance.now() < window.lateUntil ? [] : [{ lang: 'de-DE', localService: ${local}, voiceURI: 'x', name: 'x' }], speak(u) { if (u.volume > 0) spoken.push(u.text); setTimeout(() => u.onend?.(), 300); }, cancel() {} });
  Object.defineProperty(window, 'speechSynthesis', { value: synth });
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; this.volume = 1; } };
})()`;
async function voice() {
  const page = await open('voice', fakeVoice(true), '', undefined, true); // A voice speaks in real time.
  await page.waitForFunction(() => window.spoken.length > 0, null, { timeout: 5000 });
  const before = await page.evaluate(() => window.spoken.length);
  const at = await page.evaluate(() => { const r = window.debug.layout().caption; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.waitForTimeout(400);
  await page.touchscreen.tap(at.x, at.y);
  check(await page.evaluate((n) => window.spoken.length === n + 1 && window.spoken[n] === window.spoken[n - 1], before), 'tapping the note does not read it again');
  await page.click('#gear');
  const tones = await page.locator('[data-tone]:visible').evaluateAll((all) => all.map((e) => e.dataset.tone).join());
  check(tones === 'all,quiet,effects,off', `tones with a voice: ${tones}`);
  // The game stands still behind the options, so only the choice counts.
  await page.click('[data-tone=quiet]');
  await page.click('#options .close');
  await page.waitForTimeout(700);
  const silent = await page.evaluate(() => window.spoken.length);
  await page.touchscreen.tap(at.x, at.y);
  check(await page.evaluate(() => window.spoken.length) === silent + 1, 'a tap on the note must still read it');
}
/** Some tablets deliver their voices late and do not tell. */
async function lateVoice() {
  const page = await open('lateVoice', fakeVoice(true, true));
  check(await page.evaluate(() => window.spoken.length === 0), 'spoke without a voice');
  await page.evaluate(() => { window.lateUntil = 0; });
  await page.touchscreen.tap(5, 400);
  await page.waitForFunction(() => window.spoken.length > 0, null, { timeout: 5000 });
}
async function onlineVoice() {
  const page = await open('onlineVoice', fakeVoice(false));
  await page.waitForTimeout(1500);
  check(await page.evaluate(() => window.spoken.length === 0), 'an online voice was used');
}

/** The game goes on if the browser refuses to store anything. */
async function collection() {
  const page = await open('collection', undefined, '&guise=pirate&problems=goldTooth,cavity');
  await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; for (const t of s.teeth) if (t.problem) t.healed = true; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); });
  await page.waitForFunction(() => localStorage.getItem('wackelzahn.book'), null, { timeout: 5000 });
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  check((await page.textContent('#open-book')).includes('3/35'), `book says ${await page.textContent('#open-book')}`);
  await page.click('#open-book');
  await page.waitForFunction(() => { const all = [...document.querySelectorAll('#book img')]; return all.length === 13 && all.every((i) => i.naturalWidth > 100); }, null, { timeout: 20000 });
  check(await page.locator('#book .unknown').count() === 32, 'wrong number of unknown entries');
  await page.click('#book button.case');
  check(await page.isVisible('#book .turned li'), 'no fact on the back');
  await page.click('#book .close');
}

/** After one visit the game starts without a network, fonts included. */
async function withoutNet() {
  const page = await open('withoutNet');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 });
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  check(await page.evaluate(async () => (await document.fonts.load("20px 'Bangers'")).length > 0), 'no fonts offline');
  await page.click('#start');
  await page.waitForSelector('#title', { state: 'hidden', timeout: 5000 });
}

/** The start page tells whether everything is stored; everything can be fetched again, and nothing is lost without a network. */
async function freshLoad() {
  const context = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true });
  const page = await context.newPage();
  const saved = () => page.waitForFunction(() => document.getElementById('offline').textContent.includes('Bereit für offline'), null, { timeout: 15000 });
  await page.goto(url);
  await saved();
  const covered = await page.evaluate(() => { const a = document.getElementById('offline').getBoundingClientRect(); return [...document.querySelectorAll('#title button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; }).map((b) => b.id); });
  check(covered.length === 0, `the offline note touches ${covered}`);
  // One file is lost, another one is broken.
  const spoil = (lose) => page.evaluate(async (lose) => { const cache = await caches.open((await caches.keys())[0]); const all = await cache.keys(); if (lose) await cache.delete(all.find((r) => r.url.endsWith('icon-512.png'))); await cache.put(all.find((r) => r.url.endsWith('icon-180.png')), new Response('broken')); localStorage.setItem('keep', 'me'); }, lose);
  const stored = () => page.evaluate(async () => { const cache = await caches.open((await caches.keys())[0]); const size = async (name) => { const hit = await cache.match(name); return hit ? (await hit.blob()).size : 0; }; return [await size('./icon-512.png'), await size('./icon-180.png')]; });
  await spoil(true);
  await page.reload();
  await saved();
  let [lost, broken] = await stored();
  check(lost > 1000 && broken === 6, `missing files are not fetched alone: ${lost}, ${broken}`);
  await context.setOffline(true);
  await page.click('#build');
  await page.click('#changes .fresh button');
  await page.waitForFunction(() => document.querySelector('#changes .fresh p').textContent.includes('Kein Internet'), null, { timeout: 15000 });
  await page.reload();
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  await context.setOffline(false);
  // Whoever goes on while it loads is not interrupted.
  await page.evaluate(() => { window.same = true; });
  await page.click('#build');
  await page.evaluate(() => { document.querySelector('#changes .fresh button').click(); document.querySelector('#changes .close').click(); });
  await page.waitForFunction(() => !document.querySelector('#changes .fresh button').disabled, null, { timeout: 20000 });
  check(await page.evaluate(() => window.same === true), 'loading again interrupts the game');
  await spoil(false);
  await page.click('#build');
  await Promise.all([page.waitForNavigation({ timeout: 20000 }), page.click('#changes .fresh button')]);
  await saved();
  [lost, broken] = await stored();
  check(lost > 1000 && broken > 1000, `not everything was fetched again: ${lost}, ${broken}`);
  check(await page.evaluate(() => localStorage.getItem('keep')) === 'me', 'fetching again forgets the collection');
  // On a plain address of the home network there is no worker.
  const plain = await browser.newContext({ viewport: { width: 667, height: 375 } });
  await plain.addInitScript(() => { delete Navigator.prototype.serviceWorker; });
  const other = await plain.newPage();
  await other.goto(url);
  await other.waitForFunction(() => document.getElementById('offline').textContent.includes('Nur mit Internet'), null, { timeout: 15000 });
  // After a new release the old files are gone.
  await other.route(/\.js$/, (route) => route.fulfill({ status: 404 }), { times: 1 });
  await other.click('#build');
  await Promise.all([other.waitForNavigation({ timeout: 20000 }), other.click('#changes .fresh button')]);
}

async function noStorage() {
  const page = await open('noStorage', () => { IDBFactory.prototype.open = () => { throw new Error('blocked'); }; Storage.prototype.setItem = () => { throw new Error('blocked'); }; });
  await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); g.dispatch({ type: 'openWall' }); });
  await page.waitForTimeout(200);
  const at = await page.evaluate(() => { const r = window.debug.layout().keep; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForTimeout(300);
  check(await page.evaluate(() => window.debug.game.state.wallOpen), 'wall closed without storage');
}

/** Renders every sound without a loudspeaker: audible, not clipping, no two tools alike. */
async function sounds() {
  const page = await open('sounds');
  const result = await page.evaluate(async () => {
    const { Sound, TOOL_SOUNDS } = window.debug;
    const RATE = 24000;
    const render = async (seconds, play) => {
      const ctx = new OfflineAudioContext(1, RATE * seconds, RATE);
      const sound = new Sound();
      sound.unlock(ctx);
      play(sound);
      return (await ctx.startRendering()).getChannelData(0);
    };
    const level = (data) => ({ rms: Math.sqrt(data.reduce((a, v) => a + v * v, 0) / data.length), peak: data.reduce((a, v) => Math.max(a, Math.abs(v)), 0) });
    const normal = (v) => { const sum = v.reduce((a, b) => a + b, 0) || 1; return v.map((x) => x / sum); };
    const power = (data, from, n, k) => {
      let [re, im] = [0, 0];
      for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); re += data[from + i] * w * Math.cos((2 * Math.PI * k * i) / n); im += data[from + i] * w * Math.sin((2 * Math.PI * k * i) / n); }
      return re * re + im * im;
    };
    // Colour: energy in sixth-octave steps. Rhythm: how the loudness swings.
    const print = (data) => {
      const colour = Array.from({ length: 44 }, (_, b) => Math.round((55 * 2 ** (b / 6) * 1200) / RATE)).map((k) => { let p = 0; for (let f = 4800; f + 1200 < data.length; f += 1200) p += power(data, f, 1200, k); return Math.sqrt(p); });
      const loud = Array.from({ length: Math.floor(data.length / 240) }, (_, i) => level(data.subarray(i * 240, i * 240 + 240)).rms);
      const mean = loud.reduce((a, b) => a + b, 0) / loud.length;
      const swing = loud.map((v) => v / mean - 1);
      const rhythm = Array.from({ length: 30 }, (_, k) => Math.sqrt(power(swing, 20, swing.length - 20, k + 2)) / swing.length);
      return { colour: normal(colour), rhythm };
    };
    const distance = (a, b) => a.colour.reduce((s, v, i) => s + Math.abs(v - b.colour[i]), 0) + 2 * a.rhythm.reduce((s, v, i) => s + Math.abs(v - b.rhythm[i]), 0);
    const tools = await Promise.all(Object.keys(TOOL_SOUNDS).map(async (id) => { const data = await render(1.6, (s) => s.tool(id, 1)); return { id, ...level(data), print: print(data) }; }));
    const pairs = tools.flatMap((a, i) => tools.slice(i + 1).map((b) => ({ pair: `${a.id}/${b.id}`, d: distance(a.print, b.print) }))).sort((a, b) => a.d - b.d);
    const once = { aah: [220], mumble: [220], ouch: [220], giggle: [220], relief: [220], boing: [], squeak: [], clink: [], fanfare: [], shutter: [], roar: [], purr: [], sniff: [], snore: [], clap: [], powerCut: [], hic: [], tweet: [], pant: [], arr: [110], hiss: [], arrive: [220], ready: [], plop: [], slurp: [], bang: [], germ: [], gulp: [], click: [true], snap: [], swish: [], pop: [], put: [], snip: [], fart: [], nope: [], step: [], healed: [], party: [], siren: [], heart: [true], key: [0], sneeze: [220], drum: [], animal: [1], funnyVoice: [0, 220], plopAt: [3], staple: [], twang: [], rip: [] };
    const effects = await Promise.all(Object.entries(once).map(async ([id, args]) => ({ id, ...level(await render(1, (s) => s[id](...args))) })));
    const music = await Promise.all(['sneak', 'dance', 'race', 'pulse'].map(async (id) => ({ id, ...level(await render(6, (s) => s.play(id, 6))) })));
    const mute = level(await render(6, (s) => { s.play('sneak', 6); s.setMode('effects'); s.tool(null, 0); })).rms;
    // A steady tone cancels out, what remains is the music behind the tool.
    const [alone, both] = await Promise.all([false, true].map((music) => render(6, (s) => { if (music) s.play('sneak', 6); s.tool('spareTooth', 1); })));
    const ducked = level(both.map((v, i) => v - alone[i])).rms;
    // Changing the mood silences the notes that are already planned.
    const ctx = new OfflineAudioContext(1, RATE * 2, RATE);
    const sound = new Sound();
    sound.unlock(ctx);
    sound.play('sneak', 2);
    ctx.suspend(0.8).then(() => { sound.play(null); ctx.resume(); });
    const cut = (await ctx.startRendering()).getChannelData(0);
    const rest = level(cut.subarray(RATE * 1.2)).peak;
    const loops = sound.loops.size;
    return { tools: tools.map(({ id, rms, peak }) => ({ id, rms, peak })), pairs: pairs.slice(0, 8), effects, music, mute, ducked, rest, loops };
  });
  const { tools, pairs, effects, music, mute, ducked, rest, loops } = result;
  check(tools.length === 71, 'a tool has no sound');
  for (const { id, rms, peak } of [...tools, ...music]) check(rms > 0.004 && peak < 1, `sound ${id}: level ${rms.toFixed(4)}, peak ${peak.toFixed(2)}`);
  // Short sounds are judged by their peak, the mean over a second says nothing about them.
  for (const { id, peak } of effects) check(peak > 0.08 && peak < 1, `sound ${id}: peak ${peak.toFixed(2)}`);
  check(pairs[0].d > 0.4, `two tools sound alike: ${pairs[0].pair}`);
  const quietest = Math.min(...tools.map((t) => t.rms));
  for (const { id, rms } of music) check(rms < quietest, `music ${id} is louder than a tool`);
  check(mute < music[0].rms / 3, 'music does not stop');
  check(ducked < music[0].rms * 0.6, `music does not step back: ${ducked}`);
  check(rest < 0.002, `old music goes on: ${rest}`);
  check(loops === 0, 'silent tools keep running');
  if (process.env.SOUNDS) console.log(JSON.stringify(result, (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v)).replaceAll('},', '},\n'));
  // Without a voice there is nothing to leave out; the choice is remembered.
  await page.click('#gear');
  const tones = await page.locator('[data-tone]:visible').evaluateAll((all) => all.map((e) => e.dataset.tone).join());
  check(tones === 'all,effects,off', `tones without a voice: ${tones}`);
  await page.click('[data-tone=off]');
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  check(await page.getAttribute('[data-tone=off]', 'aria-checked') === 'true', 'tone is not remembered');
}

/** The hair salon with real touches: choose it, drag the shaver to the beard, choose a colour, look behind, finish, next one. */
async function salon(name, width, height) {
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, '', async (p) => {
    await p.setViewportSize({ width, height });
    await p.click('button[data-profession=salon]');
    check((await p.textContent('#slogan')).includes('Wackelschopf'), `${name}: title does not follow the profession`);
    await p.click('#mascot');
    check((await p.textContent('#gag')) === 'Schnipp!', `${name}: wrong mascot`);
    for (const id of ['#mascot', '#start', '#pair', '#profession']) {
      const box = await p.locator(id).boundingBox();
      check(box.y >= -4 && box.y + box.height <= height + 4, `${name}: ${id} is cut off`);
    }
    await p.click('#start');
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const client = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const layout = () => page.evaluate(() => window.debug.salonLayout());
  const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
  const tap = async (r) => { await touch('touchStart', await client(...mid(r))); await touch('touchEnd'); };
  const until = (test) => page.waitForFunction(`(${test})(window.debug.salon.state)`, null, { timeout: 8000 });
  const turnTo = async (tool) => {
    for (let i = 0; i < 4 && !(await layout()).slots.some((s) => s.tool === tool); i++) { await tap((await layout()).trayNext); await page.waitForTimeout(60); }
    return (await layout()).slots.find((s) => s.tool === tool).rect;
  };
  await until('(s) => s.phase === "style" && s.time > 0.8');
  await page.evaluate(() => { window.debug.salon.state.head.beard.forEach((t) => { t.length = 1; }); });
  // One movement: off the shelf and across the chin.
  const [a, b] = [await client(...mid(await turnTo('shaver'))), await client(0, 730)];
  await touch('touchStart', a);
  for (let i = 1; i <= 8; i++) await touch('touchMove', { x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 });
  await until('(s) => s.head.beard.some((t) => t.length === 0)');
  await touch('touchEnd');
  await tap(await turnTo('dye'));
  await until('(s) => s.tool.active === "dye"');
  await tap(await page.evaluate(() => window.debug.choiceCells(window.debug.salonLayout(), 'dye')[1]));
  await until('(s) => s.choices.dye === 1');
  await tap((await layout()).views.find((v) => v.view === 'back').rect);
  await until('(s) => s.view === "back" && s.tool.active === "dye"');
  await touch('touchStart', await client(0, 330));
  await until('(s) => s.head.locks.some((l) => l.color === 0x2f9bff)');
  await touch('touchEnd');
  await tap((await layout()).help);
  await until('(s) => s.helpUntil > s.time');
  await page.click('#gear');
  const time = await page.evaluate(() => window.debug.salon.state.time);
  await page.waitForTimeout(250);
  check((await page.evaluate(() => window.debug.salon.state.time)) - time < 0.05, `${name}: salon runs on behind the options`);
  await page.click('#options .close');
  await tap((await layout()).finish);
  await until('(s) => s.phase === "party" || s.warnedUntil > s.time');
  if (await page.evaluate(() => window.debug.salon.state.phase === 'style')) await tap((await layout()).finish);
  await until('(s) => s.phase === "party" && s.time > s.partyAt + 1.8');
  await tap((await layout()).next);
  await callIn(page, name);
  await until('(s) => s.phase === "style" && s.customer === 2 && s.view === "front"');
}

/** With a hand offset the tip works beside the finger; two players are called one after the other. */
async function salonPair() {
  const page = await open('salonPair', `localStorage.setItem('wackelzahn.options', '{"handOffset":"left","fullscreen":false}')`, '', async (p) => { await p.click('button[data-profession=salon]'); await p.click('#pair'); await p.fill('.one input', 'Mia'); await p.click('#go'); });
  await page.waitForFunction(() => { const s = window.debug.salon.state; return s.announcing && s.players[0] === 'Mia' && s.time > s.announcedAt + 0.9; }, null, { timeout: 5000 });
  check(!(await page.isVisible('#gear')), 'salonPair: gear in front of the call');
  await page.touchscreen.tap(590, 400);
  await page.waitForFunction(() => !window.debug.salon.state.announcing, null, { timeout: 5000 });
  await page.evaluate(() => { const { salon } = window.debug; salon.dispatch({ type: 'takeTool', tool: 'lipstick' }); });
  const at = await page.evaluate(() => { const o = window.debug.aim(570); return window.debug.toClient(-o.x, 566 - o.y); });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.waitForFunction(() => window.debug.salon.state.head.lips.amount > 0.9, null, { timeout: 5000 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** Every profession on a sharp screen that changes its size again and again, in every part of a visit. */
async function sizes(profession) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`sizes ${profession}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`sizes ${profession}: ${e}`));
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  await page.addInitScript(CLOCK);
  await page.goto(url);
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  skipTime(page);
  await page.click(`button[data-profession=${profession}]`);
  await page.click('#start');
  const shake = async (part) => {
    for (const [width, height] of [[844, 390], [1024, 768], [1180, 820]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(120); }
    // A picture that stands still has died.
    const alive = await page.evaluate(() => new Promise((resolve) => { const { salon, race, belly, racing, clinic } = window.debug; const s = (clinic ?? salon ?? (racing() ? race : belly)).state; const at = s.time; window.debug.skip(200); resolve(s.time > at); }));
    check(alive, `sizes ${profession}: stands still after ${part}`);
  };
  await page.waitForTimeout(1800);
  await shake('arrival');
  if (profession === 'salon') {
    await page.evaluate(() => { const { salon } = window.debug; salon.dispatch({ type: 'finish' }); salon.dispatch({ type: 'finish' }); });
    await shake('party');
    return;
  }
  if (profession !== 'race') {
    await page.evaluate(() => { const { clinic } = window.debug; clinic.dispatch({ type: 'enter', zone: clinic.state.cases[0].zone }); });
    await shake('close-up');
    await page.evaluate(() => { const { clinic } = window.debug; clinic.state.cases.forEach((c) => { c.solved = true; }); clinic.state.leaveAt = clinic.state.time; });
    await page.waitForFunction(() => window.debug.clinic.state.phase === 'party', null, { timeout: 5000 });
    return shake('party');
  }
  await toRace(page);
  await page.waitForFunction(() => window.debug.race.state.phase === 'drive', null, { timeout: 9000 });
  await shake('race');
  await page.evaluate(() => { const s = window.debug.race.state; s.run.z = s.track.length - 5; });
  await page.waitForFunction(() => window.debug.race.state.phase === 'party', null, { timeout: 5000 });
  await page.waitForTimeout(300);
  await shake('party');
}

/** The name of the game: always the same, never dressed the same. */
async function gameName() {
  const plain = await (await browser.newContext({ viewport: { width: 1180, height: 820 } })).newPage();
  await plain.goto(url.split('?')[0]);
  await plain.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  await plain.click('[data-place=specialist]');
  // The name stays, what it wears changes with every start and belongs to the doctor.
  const looks = () => plain.evaluate(() => ({ name: document.querySelector('#title h1 .spoken').textContent, tab: document.title, things: [...document.querySelectorAll('#title h1 .motif')].map((e) => e.dataset.motif + e.parentElement.getAttribute('transform').split(' ')[0]).sort().join() }));
  await plain.click('button[data-profession=optics]');
  check(await plain.locator('#title h1 [data-motif=optics]').count() === 1, 'gameName: no glasses for the eye workshop');
  await plain.evaluate(() => localStorage.setItem('wackelzahn.book', JSON.stringify({ guises: { cat: 1 }, problems: {}, stars: {} })));
  let last = '';
  for (let i = 0; i < 4; i++) {
    await plain.reload();
    await plain.waitForSelector('html[data-ready=true]', { timeout: 20000 });
    const now = await looks();
    check(now.name === 'Doktor Sloppy' && now.tab === 'Doktor Sloppy', `gameName: called ${now.name}, ${now.tab}`);
    check(now.things && now.things !== last, `gameName: wears the same as last time, ${now.things}`);
    last = now.things;
  }
  await plain.click('[data-place=specialist]');
  await plain.click('button[data-profession=dentist]');
  check((await plain.textContent('#open-book')).includes('1'), 'gameName: the book is empty after the new name');
}

/** Every profession on the title page of every kind of screen: nothing is cut off, everything is big enough to touch. */
/** What is new opens at the number of the build, marks this build and closes again. */
async function changes() {
  const page = await (await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true })).newPage();
  await page.goto(url);
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  await page.touchscreen.tap(...(await page.evaluate(() => { const r = document.getElementById('build').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })));
  check(await page.isVisible('#changes article'), 'changes: the number of the build opens nothing');
  check(await page.locator('#changes article[data-mine]').count() === 1, 'changes: this build is not marked');
  const wide = await page.evaluate(() => document.getElementById('changes').scrollWidth <= innerWidth + 1);
  check(wide, 'changes: sticks out');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#changes')) && await page.evaluate(() => document.activeElement.id === 'build'), 'changes: Escape does not lead back');
  await page.keyboard.press('Enter');
  check(await page.evaluate(() => document.activeElement.matches('#changes .close') && document.getElementById('title').inert), 'changes: the keyboard stays behind it');
  await page.click('#changes .close');
  check(!(await page.isVisible('#changes')) && await page.isVisible('#title'), 'changes: does not close');
}
async function titles() {
  const page = await (await browser.newContext({ viewport: { width: 1180, height: 820 } })).newPage();
  await page.goto(url);
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  const professions = await page.$$eval('#profession button', (all) => all.map((b) => b.dataset.profession));
  // Without anything chosen it is the hospital, and the doctors are folded up.
  const plain = await (await browser.newContext({ viewport: { width: 1180, height: 820 } })).newPage();
  await plain.goto(url.split('?')[0]);
  await plain.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  check((await plain.getAttribute('[data-place=hospital]', 'aria-checked')) === 'true' && !(await plain.isVisible('button[data-profession=ent]')), 'titles: does not begin with the hospital');
  await plain.click('[data-place=specialist]');
  await plain.click('button[data-profession=ent]');
  await plain.click('[data-place=hospital]');
  await plain.waitForSelector('button[data-profession=ent]', { state: 'hidden', timeout: 5000 });
  check(!(await plain.isVisible('#profession [data-profession=checkup]')) && await plain.locator('button[data-profession=checkup]').count() === 0, 'titles: the doctor for children is offered outside the hospital');
  check(await plain.evaluate(() => { document.querySelector('button[data-profession=ent]').focus(); return document.activeElement === document.body || !document.activeElement.dataset.profession; }), 'titles: folded doctors can be reached');
  await plain.click('[data-place=specialist]');
  check((await plain.getAttribute('button[data-profession=ent]', 'aria-checked')) === 'true', 'titles: the doctor is forgotten');
  for (const [width, height] of [[1180, 820], [1024, 768], [932, 430], [844, 390], [667, 375], [640, 360]]) {
    await page.setViewportSize({ width, height });
    for (const profession of professions) {
      await page.click(`button[data-profession=${profession}]`);
      const bad = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('#title h1, #place button, #profession button, #level button, #start, #pair, #open-options, #open-book, #open-puzzles')].filter((e) => e.offsetParent !== null).map((e) => ({ name: e.id || e.textContent.trim().slice(0, 20), touch: e.tagName === 'BUTTON', r: e.getBoundingClientRect() }));
        const out = boxes.filter(({ r, touch }) => r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2 || (touch && Math.min(r.width, r.height) < 42)).map((b) => b.name);
        const flat = boxes.filter((b) => b.touch);
        flat.forEach((a, i) => flat.slice(i + 1).forEach((b) => { if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 4 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 4) out.push(`${a.name} on ${b.name}`); }));
        return out;
      });
      check(!bad.length, `titles ${width}x${height} ${profession}: ${bad.join(', ')}`);
    }
  }
}

/** The hair salon with the simplest level: only with what is shown, wish by wish. */
async function simpleSalon() {
  const page = await open('simpleSalon', () => { Element.prototype.requestFullscreen = undefined; }, '&seed=3', async (p) => { await p.click('button[data-profession=salon]'); await p.click('[data-level=simple]'); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const tap = async (p, ms = 0) => { await touch('touchStart', p); if (ms) await page.waitForTimeout(ms); await touch('touchEnd'); };
  await page.waitForTimeout(1000);
  for (let n = 0; n < 120; n++) {
    await page.waitForTimeout(50);
    const next = await page.evaluate(() => {
      const { salon, nextTask, salonLayout, choiceCells, toClient, fingerFor } = window.debug;
      const s = salon.state;
      const task = nextTask(s);
      if (!task) return { done: true };
      const l = salonLayout();
      const mid = (r) => toClient(r.x + r.w / 2, r.y + r.h / 2);
      const shown = l.slots.map((e) => e.tool).filter((t) => t !== s.tool.active);
      if (task.view !== s.view) return { at: mid(l.views.find((v) => v.view === task.view).rect), extra: shown };
      if (s.tool.active !== task.tool) return { at: l.slots.some((e) => e.tool === task.tool) ? mid(l.slots.find((e) => e.tool === task.tool).rect) : null, extra: shown.filter((t) => t !== task.tool), want: task.tool };
      const chosen = s.choices[task.tool] ?? (task.tool === 'clipper' ? 3 : 0);
      if (task.choice !== null && chosen !== task.choice) return { at: mid(choiceCells(l, task.tool)[task.choice]), extra: shown };
      return { at: toClient(...fingerFor(task.at.x, task.at.y)), hold: true, extra: shown };
    });
    if (next.done) return;
    check(next.at && !next.extra.length, `simpleSalon: ${next.want ?? 'step'} with ${next.extra} on the shelf`);
    if (!next.at) return;
    await tap(next.at, next.hold ? 260 : 0);
  }
  check(false, `simpleSalon: wishes stay open, ${await page.evaluate(() => JSON.stringify(window.debug.nextTask(window.debug.salon.state)))}`);
}

const levelOf = (name) => (name.startsWith('simple') ? 'simple' : 'tricky');

/** The simplest level at the dentist: only what is needed, another level from the options, and the sucker that hangs by itself. */
async function levels(width, height, settings) {
  const name = `levels ${width}`;
  const page = await open(name, `if (!localStorage.getItem('wackelzahn.options')) localStorage.setItem('wackelzahn.options', '${JSON.stringify(settings)}'); Element.prototype.requestFullscreen = undefined;`, '&problems=cavity&seed=3', async (p) => { await p.setViewportSize({ width, height }); await p.click('[data-level=simple]'); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const wait = (ms) => page.waitForTimeout(ms);
  await page.evaluate(() => {
    const { game } = window.debug;
    game.state.greetings.length = 0;
    game.state.obstacle = null;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
  });
  await wait(900);
  const shown = () => page.evaluate(() => { const l = window.debug.layout(); return [l.slots.map((s) => s.tool).join(), l.pins.map((s) => s.tool).join()].join('|'); });
  check((await shown()) === '|mirror,suction', `${name}: shows ${await shown()} before the mouth is open`);
  await page.evaluate(() => window.debug.game.dispatch({ type: 'order', order: 'aah' }));
  await wait(700);
  const needed = await page.evaluate(() => { const { game } = window.debug; return game.state.teeth.find((t) => t.problem).problem && window.debug.toolNow(game.state); });
  check(needed && (await shown()) === `${needed}|mirror,suction`, `${name}: shows ${await shown()} instead of ${needed}`);
  // Takes the sucker and lets it go at the corner of the mouth.
  const pin = await page.evaluate(() => { const { rect: r } = window.debug.layout().pins.find((p) => p.tool === 'suction'); return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  const corner = await page.evaluate(() => { const { game, camera, hook, toClient, fingerFor } = window.debug; const p = camera.toScreen(hook(game.state, -1)); return toClient(...fingerFor(p.x, p.y)); });
  await touch('touchStart', pin);
  for (let i = 1; i <= 8; i++) await touch('touchMove', { x: pin.x + ((corner.x - pin.x) * i) / 8, y: pin.y + ((corner.y - pin.y) * i) / 8 });
  await wait(200);
  await touch('touchEnd');
  const hooked = () => page.evaluate(() => [window.debug.game.state.hook, window.debug.game.state.tool.active].join());
  check((await hooked()) === '-1,', `${name}: the sucker does not hang: ${await hooked()}`);
  // Its empty place calls it back.
  await wait(100);
  await touch('touchStart', pin);
  await touch('touchEnd');
  check((await hooked()) === ',', `${name}: the sucker does not come back: ${await hooked()}`);
  // The counter unfolds the list; a tap on a line chooses that tooth, the counter folds it up again.
  const counter = await page.evaluate(() => { const { counter: r, options: o } = window.debug.layout(); return [window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2), window.debug.toClient(o.x + o.w + 70, 60)]; });
  const listed = () => page.evaluate(() => window.debug.listOpen());
  await touch('touchStart', counter[0]);
  await touch('touchEnd');
  await wait(150);
  check(await listed(), `${name}: the counter does not show the list`);
  const chosen = () => page.evaluate(() => { const step = window.debug.game.state; return step.examined; });
  const rows = await page.evaluate(() => window.debug.listRows().map((r) => ({ ...window.debug.toClient(r.x, r.y), tooth: r.tooth })));
  for (const row of rows) {
    await touch('touchStart', { x: row.x, y: row.y });
    await touch('touchEnd');
    await wait(100);
    check((await chosen()) === row.tooth && (await listed()), `${name}: the line of ${row.tooth} chooses ${await chosen()}`);
  }
  await touch('touchStart', counter[0]);
  await touch('touchEnd');
  check(!(await listed()), `${name}: the list does not close`);
  // Another level from the options counts at once and is remembered.
  await page.click('#gear');
  check(await page.getAttribute('[data-difficulty=simple]', 'aria-checked') === 'true', `${name}: options do not know the level`);
  await page.click('[data-difficulty=tricky]');
  await page.click('#options .close');
  await wait(300);
  check(await page.evaluate(() => window.debug.game.state.level === 'tricky' && window.debug.layout().pins.length === 5 && window.debug.layout().slots.length > 1 && (!window.debug.layout().rail || window.debug.layout().slots.some((e) => e.tool === window.debug.toolNow(window.debug.game.state)) || window.debug.layout().rail.scroll > 0 || window.debug.game.state.tray === 0)), `${name}: the level does not change`);
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  check(await page.getAttribute('#level [data-level=tricky]', 'aria-checked') === 'true', `${name}: the level is forgotten`);
}

/** A little game under the loupe with real touches: follows the hint, leaves in between and comes back. */
async function littleGame(problem, width, height, settings) {
  const name = `littleGame ${problem} ${width}`;
  const page = await open(name, `localStorage.setItem('wackelzahn.options', '${JSON.stringify({ fullscreen: false, ...settings })}'); Element.prototype.requestFullscreen = undefined;`, `&problems=${problem}&seed=3`, async (p) => { await p.setViewportSize({ width, height }); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const wait = (ms) => page.waitForTimeout(ms);
  await page.evaluate(() => {
    const { game, problems } = window.debug;
    const s = game.state;
    s.greetings.length = 0;
    s.obstacle = null;
    game.dispatch({ type: 'wearBib' });
    for (const lamp of [0, 1, 2]) { game.dispatch({ type: 'toggleLamp', lamp }); game.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); }
    game.dispatch({ type: 'order', order: 'aah' });
    const tooth = s.teeth.find((t) => t.problem);
    tooth.step = 1;
    window.wanted = problems[tooth.problem][1].tool;
  });
  await wait(1100);
  const opened = () => page.evaluate(() => window.debug.gameHint() !== null);
  /** Puts the tool to the tooth. */
  const enter = async () => {
    await page.evaluate(() => window.debug.game.dispatch({ type: 'takeTool', tool: window.wanted }));
    const at = await page.evaluate(() => { const { game, spotBox, camera, toClient, fingerFor } = window.debug; const s = game.state; const i = s.teeth.findIndex((t) => t.problem); const b = spotBox(i, 1); const p = camera.toScreen({ x: b.x + s.patient.head.x, y: b.y + s.patient.head.y }); return toClient(...fingerFor(p.x, p.y)); });
    await touch('touchStart', at);
    if (settings.trigger) await page.evaluate(() => { const { game } = window.debug; const { x, y } = game.state.tool.tip; for (let i = 0; i < 40; i++) { game.dispatch({ type: 'pointer', x, y, down: true }); game.tick(); } game.dispatch({ type: 'pointer', x, y, down: false }); });
    await wait(400);
    await touch('touchEnd');
    await wait(600);
    check(await opened(), `${name}: does not open`);
  };
  await enter();
  check(!(await page.isVisible('#trigger')), `${name}: the button of the tools is in the way`);
  const place = (p, aimed) => page.evaluate(([x, y, tip]) => { const { camera, toClient, fingerFor } = window.debug; const q = camera.toScreen({ x, y: y + 490 }); return toClient(...(tip ? fingerFor(q.x, q.y) : [q.x, q.y])); }, [p.x, p.y, aimed]);
  const step = async () => {
    const hint = await page.evaluate(() => window.debug.gameHint());
    const from = await place(hint.at, false);
    await touch('touchStart', from);
    if (hint.to) {
      const to = await place(hint.to, true);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', { x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }); await wait(24); }
      await wait(280);
    } else await wait(50);
    await touch('touchEnd');
    await wait(60);
  };
  // The whole game but its clock: a part may need several turns, and the hint stays the same meanwhile.
  const told = () => page.evaluate(() => JSON.stringify({ ...window.debug.game.state.teeth.find((t) => t.game)?.game, clock: 0 }));
  const first = await told();
  await step();
  check((await told()) !== first, `${name}: the first move does nothing`);
  const before = await told();
  const out = await place({ x: -258, y: -246 }, false);
  await touch('touchStart', out);
  await touch('touchEnd');
  await wait(500);
  check(!(await opened()), `${name}: the way out does not work`);
  await enter();
  check((await told()) === before, `${name}: the work is lost`);
  for (let n = 0; n < 30 && await opened(); n++) await step();
  await page.waitForFunction(() => window.debug.game.state.teeth.some((t) => t.healed), null, { timeout: 6000 }).catch(() => check(false, `${name}: never finished`));
  check(await page.evaluate(() => window.debug.game.state.stars.at(-1) === 3), `${name}: slips although every move was right`);
}

/** From the title page into the list of all puzzles, right into these little games, solved with real touches until the tick is green. */
async function gamesFromList(labels, width, height, settings) {
  const name = `gamesFromList ${labels[0]} ${width}`;
  const page = await open(name, `localStorage.setItem('wackelzahn.options', '${JSON.stringify({ fullscreen: false, ...settings })}'); Element.prototype.requestFullscreen = undefined;`, '', async (p) => { await p.setViewportSize({ width, height }); await p.click('#open-puzzles'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const look = () => page.evaluate(() => { const { gameHint, camera, toClient, fingerFor } = window.debug; const h = gameHint(); if (!h) return null; const place = (p, tip) => { const q = camera.toScreen({ x: p.x, y: p.y + 490 }); return toClient(...(tip ? fingerFor(q.x, q.y) : [q.x, q.y])); }; return { ...h, at: place(h.at, false), to: h.to && place(h.to, !h.flow) }; });
  const ticked = () => page.evaluate(() => document.querySelector('#puzzlebar .tick').classList.contains('done'));
  for (const label of labels) {
    await page.click('#puzzlebar .more');
    await page.locator('#puzzles .rows button', { hasText: `Minispiel: ${label}` }).first().click();
    await page.waitForTimeout(600);
    check(!(await ticked()), `${name}: ${label} is solved before it began`);
    check(await look() !== null, `${name}: ${label} does not open by itself`);
    const scale = await page.evaluate(() => { const { camera, toClient } = window.debug; const [a, b] = [0, 100].map((x) => { const q = camera.toScreen({ x, y: 490 }); return toClient(q.x, q.y).x; }); return (b - a) / 100; });
    let finger = null;
    for (let n = 0; n < 900 && !(await ticked()); n++) {
      const h = await look();
      if (!h) { if (finger) { await touch('touchEnd'); finger = null; } await page.waitForTimeout(100); continue; }
      if (!h.flow && h.to) {
        await touch('touchStart', h.at);
        for (let i = 1; i <= 8; i++) await touch('touchMove', { x: h.at.x + ((h.to.x - h.at.x) * i) / 8, y: h.at.y + ((h.to.y - h.at.y) * i) / 8 });
        await page.waitForTimeout(40);
        await touch('touchEnd');
      } else if (h.lift) {
        if (finger) await touch('touchEnd');
        finger = null;
        await page.waitForTimeout(24);
      } else if (!finger) await touch('touchStart', finger = h.at);
      else {
        // As fast as a child moves, one place for every picture.
        const goal = h.to ?? h.at;
        const far = Math.hypot(goal.x - finger.x, goal.y - finger.y);
        const k = far > 0 ? Math.min(1, (34 * scale) / far) : 1;
        finger = { x: finger.x + (goal.x - finger.x) * k, y: finger.y + (goal.y - finger.y) * k };
        await touch('touchMove', finger);
        await page.waitForTimeout(30);
      }
    }
    if (finger) await touch('touchEnd');
    check(await ticked(), `${name}: ${label} cannot be solved`);
    check(await page.evaluate(() => window.debug.game.state.stars.at(-1) === 3), `${name}: ${label} has slips although every move was right`);
  }
}

/** The dentist's mirror with real touches: opens from the rack, shows all sides, tells about a tapped tooth and gives the tool back. */
async function toothMirror(width, height, settings) {
  const name = `toothMirror ${width}`;
  const page = await open(name, `localStorage.setItem('wackelzahn.options', '${JSON.stringify({ fullscreen: false, ...settings })}'); Element.prototype.requestFullscreen = undefined;`, '&problems=cavity,plaque&seed=3', async (p) => { await p.setViewportSize({ width, height }); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.greetings.length = 0; s.obstacle = null; g.dispatch({ type: 'wearBib' }); for (const lamp of [0, 1, 2]) { g.dispatch({ type: 'toggleLamp', lamp }); g.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); } g.dispatch({ type: 'takeTool', tool: 'shower' }); });
  await page.waitForFunction(() => window.debug.layout().lit);
  await page.waitForTimeout(700);
  const mirror = () => page.evaluate(() => window.debug.game.state.mirror);
  const tapAt = async (p) => { await touch('touchStart', p); await page.waitForTimeout(40); await touch('touchEnd'); await page.waitForTimeout(80); };
  const inGlass = (x, y) => page.evaluate(([a, b]) => { const { camera, toClient } = window.debug; const q = camera.toScreen({ x: a, y: b + 490 }); return toClient(q.x, q.y); }, [x, y]);
  const pin = await page.evaluate(() => { const p = window.debug.layout().pins.find((e) => e.tool === 'mirror'); if (!p) return null; const r = p.rect; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  check(pin !== null, `${name}: no mirror in the rack`);
  await tapAt(pin);
  await page.waitForTimeout(700);
  check((await mirror())?.view === 'front', `${name}: does not open`);
  // To both sides with the finger.
  for (const [from, to, side] of [[-150, 150, 'left'], [150, -200, 'right'], [150, -200, 'right']]) {
    const [a, b] = [await inGlass(from, 0), await inGlass(to, 0)];
    await touch('touchStart', a);
    for (let i = 1; i <= 6; i++) await touch('touchMove', { x: a.x + ((b.x - a.x) * i) / 6, y: a.y });
    await page.waitForTimeout(600);
    await touch('touchEnd');
    if (side === 'left') check((await mirror()).pan < -60, `${name}: does not move to the left`);
  }
  check((await mirror()).pan > 60, `${name}: does not move to the right`);
  for (const [view, x, y] of [['upper', 0, 298], ['lower', 146, 262]]) { await tapAt(await inGlass(x, y)); check((await mirror()).view === view, `${name}: ${view} cannot be chosen`); await page.waitForTimeout(200); }
  // The sick tooth, seen from the chewing side.
  const sick = await page.evaluate(() => { const { game, biteSpot } = window.debug; const i = game.state.teeth.findIndex((t) => t.problem === 'cavity'); return { i, upper: i < 8, ...biteSpot(i) }; });
  if (sick.upper) await tapAt(await inGlass(0, 298));
  await tapAt(await inGlass(sick.x, sick.y));
  check(await page.evaluate((i) => window.debug.game.state.examined === i, sick.i), `${name}: a tapped tooth tells nothing`);
  await tapAt(await inGlass(-258, -246));
  check(await mirror() === null, `${name}: does not close`);
  check(await page.evaluate(() => window.debug.game.state.tool.active === 'shower'), `${name}: the tool is gone from the hand`);
}

/** `direct`: the finger itself goes to the places, not the tip.
 * A clinic with real touches: follows the help from the first star to the call for the next patient. */
/** One finger, or two with the button that sets off the tool: `work` tells that the touch is meant for the patient. */
function hands(page, cdp, aimed) {
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  let fire = null;
  return async (type, p, work = false) => {
    if (type === 'touchEnd') {
      if (fire) await send('touchEnd', fire);
      fire = null;
      return send('touchEnd');
    }
    const finger = { ...p, id: 1 };
    if (type === 'touchMove') return send(type, finger, ...(fire ? [fire] : []));
    await send(type, finger);
    if (!aimed || !work) return;
    // The button comes with the next picture.
    await page.waitForTimeout(70);
    fire = await page.evaluate(() => { const box = document.getElementById('trigger'); if (box.hidden) return null; const r = box.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.6, id: 2 }; });
    if (fire) await send('touchStart', finger, fire);
  };
}
const AIM_FIRST = `localStorage.setItem('wackelzahn.options', '{"trigger":true,"fullscreen":false}'); Element.prototype.requestFullscreen = undefined;`;

async function clinic(name, profession, width, height, query, cases, after, direct = false, aimed = false) {
  // The doctor for children is only to be met in the hospital.
  const page = profession === 'checkup' ? await meetChild(name, width, height, query) : await open(name, aimed ? AIM_FIRST : () => { Element.prototype.requestFullscreen = undefined; }, `${query}${cases ? `&cases=${cases}` : ''}`, async (p) => { await p.setViewportSize({ width, height }); await p.click(`button[data-profession=${profession}]`); await p.click(`[data-level=${levelOf(name)}]`); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = hands(page, cdp, aimed);
  const client = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const under = (x, y) => page.evaluate(([a, b, bare]) => { const held = !bare && window.debug.clinic.state.tool.active; let o = { x: 0, y: 0 }; if (held) for (let i = 0; i < 4; i++) o = window.debug.aim(b - o.y); return window.debug.toClient(a - o.x, b - o.y); }, [x, y, direct]);
  const wait = (ms) => page.waitForTimeout(ms);
  await wait(900);
  for (let n = 0; n < 160; n++) {
    if (levelOf(name) === 'simple') await wait(60);
    const next = await page.evaluate(() => {
      const { clinic: c, clinicSlots } = window.debug;
      const hint = c.next();
      if (c.state.phase === 'party') return 'party';
      if (!hint) return 'wait';
      return { ...hint, value: c.current?.value, target: c.current?.target, active: c.state.tool.active, slot: hint.move?.tool ? clinicSlots().find((s) => s.tool === hint.move.tool)?.rect : null };
    });
    if (next === 'party') break;
    if (next === 'wait') { await wait(200); continue; }
    if (next.kind === 'enter') { await touch('touchStart', await client(next.at.x, next.at.y)); await touch('touchEnd'); await wait(60); continue; }
    if (next.slot && next.active !== next.move.tool) { await touch('touchStart', await client(next.slot.x + next.slot.w / 2, next.slot.y + next.slot.h / 2)); await touch('touchEnd'); }
    const { at, move, index } = next;
    // All places in one go; long strokes count as well as many short ones.
    const line = async (points) => {
      const places = await page.evaluate(([list, bare]) => { const held = !bare && window.debug.clinic.state.tool.active; return list.map(({ x, y }) => { let o = { x: 0, y: 0 }; if (held) for (let i = 0; i < 4; i++) o = window.debug.aim(y - o.y); return window.debug.toClient(x - o.x, y - o.y); }); }, [points, direct]);
      for (const p of places) await touch('touchMove', p);
    };
    await touch('touchStart', await under(at.x, at.y), true);
    if (move.way === 'balance') for (let i = 0; i < 400; i++) {
      const now = await page.evaluate(() => { const h = window.debug.clinic.next(); return h?.move?.way === 'balance' ? h.at : null; });
      if (!now) break;
      await touch('touchMove', await client(now.x, now.y));
      await wait(60);
    }
    if (move.way === 'hold' || move.way === 'seek') await wait(move.amount * 1000 + 120);
    else if (move.way === 'dig') {
      await line(Array.from({ length: 26 }, (_, i) => ({ x: at.x + Math.cos(i * 0.7) * 56, y: at.y + Math.sin(i * 0.7) * 56 })));
      await line([{ x: (at.x + move.to[index].x) / 2, y: (at.y + move.to[index].y) / 2 }, move.to[index]]);
    }
    else if (move.way === 'surf') await wait(move.amount * 1000 + 1400);
    else if (move.way === 'press') await wait(move.amount * 760);
    else if (move.way === 'rub') await line(Array.from({ length: 9 }, (_, i) => ({ x: at.x + (i % 2 ? -62 : 62), y: at.y })));
    else if (move.way === 'turn') await line(Array.from({ length: 12 }, (_, i) => ({ x: at.x + Math.cos(i * 0.9) * 120, y: at.y + Math.sin(i * 0.9) * 100 })));
    else if (move.free) await line([0, 1, 2, 3].map((i) => (i % 2 ? at : move.to[index])));
    else if (move.way === 'pull' || move.way === 'fit') await line([{ x: (at.x + move.to[index].x) / 2, y: (at.y + move.to[index].y) / 2 }, move.to[index]]).then(() => move.slow && wait(move.amount * 1000 + 200));
    else if (move.way === 'trace') await line(move.at.slice(index));
    else if (move.way === 'dial') { const [a, b] = [move.at[0], move.to[0]]; await line([{ x: a.x + (b.x - a.x) * next.target, y: a.y + (b.y - a.y) * next.target }]); }
    await touch('touchEnd');
    if (move.way === 'beat') await wait(30);
  }
  const state = await page.evaluate(() => { const { phase, cases } = window.debug.clinic.state; return { phase, cases: cases.map((c) => `${c.id}:${c.step}`) }; });
  check(state.phase === 'party', `${name}: never celebrated, ${JSON.stringify(state)}`);
  await wait(1300);
  const button = await page.evaluate(() => { const r = window.debug.clinicLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
  await (after ?? (profession === 'trauma' && cases !== 'cpr' ? lab : null))?.({ page, touch, client, wait, name });
  if (profession === 'checkup') return void (await page.waitForFunction(() => window.debug.waiting()?.length === 5, null, { timeout: 6000 }).catch(() => { throw new Error(`${name}: not back in the waiting room`); }));
  // The ambulance does not wait for a choice.
  await page.waitForFunction(() => window.debug.waiting() || window.debug.clinic.state.patient === 2, null, { timeout: 6000 });
  if (await page.evaluate(() => window.debug.waiting())) await callIn(page, name);
  await page.waitForFunction(() => window.debug.clinic.state.patient === 2, null, { timeout: 5000 });
}

/** The breath test from the list: two sips, then the balloon until it is round. */
async function breath(width, height) {
  const name = `breath ${width}`;
  const { page, jump, ticked } = await puzzleMode(name, width, height);
  await jump('Atemtest');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await page.waitForTimeout(800);
  for (let n = 0; n < 8 && !(await ticked()); n++) {
    const next = await page.evaluate(() => { const { belly: b, nextCure, bellyLayout } = window.debug; const c = nextCure(b.state); return c && { ...c, slot: bellyLayout().slots.find((s) => s.tool === c.step.tool)?.rect, active: b.state.tool.active }; });
    if (!next) break;
    if (next.active !== next.step.tool) { await touch('touchStart', await page.evaluate(([x, y]) => window.debug.toClient(x, y), [next.slot.x + next.slot.w / 2, next.slot.y + next.slot.h / 2])); await touch('touchEnd'); }
    await touch('touchStart', await page.evaluate(([x, y]) => window.debug.toClient(...window.debug.fingerFor(x, y)), [next.at.x, next.at.y]));
    await page.waitForTimeout(next.step.way === 'feed' ? 80 : 1200);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/breath-${width}-${n}.png` });
    await page.waitForTimeout(next.step.way === 'feed' ? 0 : 1400);
    await touch('touchEnd');
  }
  await page.waitForTimeout(300);
  check(await ticked(), `${name}: cannot be solved`);
}

/** Calls the child for the big check out of the hospital's waiting room. */
async function meetChild(name, width, height, query) {
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, `&place=hospital${query}`, async (p) => { await p.setViewportSize({ width, height }); await p.click('#start'); });
  const at = await (await page.waitForFunction(() => window.debug.waiting(), null, { timeout: 8000 })).jsonValue();
  const child = await page.evaluate(() => window.debug.hospital.cards.findIndex((c) => c.doctor === 'checkup'));
  check(child >= 0, `${name}: no child is waiting, choose another seed`);
  await page.waitForTimeout(1400);
  const p = await page.evaluate(([x, y]) => window.debug.toClient(x, y), at[child]);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForFunction(() => !window.debug.waiting() && window.debug.clinic, null, { timeout: 6000 });
  return page;
}

/** The waiting room: three guests, a tap calls one in. */
async function callIn(page, name) {
  const places = await page.waitForFunction(() => window.debug.waiting(), null, { timeout: 6000 }).then((h) => h.jsonValue()).catch(() => { throw new Error(`${name}: no waiting room`); });
  check(places.length === 3, `${name}: ${places.length} guests`);
  await page.waitForTimeout(1400);
  const at = await page.evaluate(([x, y]) => window.debug.toClient(x, y), places[1]);
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForFunction(() => !window.debug.waiting(), null, { timeout: 6000 });
}

/** The tool comes from the shelf and is drawn over the eyes with one finger, as children do. */
async function drawn(name, id, step, level) {
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, `&cases=${id}`, async (p) => { await p.click('button[data-profession=optics]'); await p.click(`[data-level=${level}]`); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await page.waitForTimeout(900);
  await page.evaluate((n) => { const { clinic: c } = window.debug; c.dispatch({ type: 'enter', zone: c.state.cases[0].zone }); while (c.current.step < n) { c.current.step++; c.begin(c.current); } }, step);
  await page.waitForFunction(() => window.debug.clinicSlots().length > 0);
  const [from, ...way] = await page.evaluate(() => {
    const { clinic: c, clinicSlots, toClient, aim } = window.debug;
    const { tool, at } = c.next().move;
    const { x, y, w, h } = clinicSlots().find((s) => s.tool === tool).rect;
    return [toClient(x + w / 2, y + h / 2), ...at.map((p) => { let o = { x: 0, y: 0 }; for (let i = 0; i < 4; i++) o = aim(p.y - o.y); return toClient(p.x - o.x, p.y - o.y); })];
  });
  await touch('touchStart', from);
  for (const p of way) { await touch('touchMove', p); await page.waitForTimeout(100); }
  await page.waitForFunction((n) => { const c = window.debug.clinic.state.cases[0]; return c.solved || c.step > n; }, step, { timeout: 4000 }).catch(() => check(false, `${name}: drawing the tool over the place does nothing`));
  await touch('touchEnd');
}

/** A lamp in the hand does not keep the finger from moving the slider; the right tool explains itself even when it is tricky. */
async function sliderWithTool() {
  const page = await open('slider', () => { Element.prototype.requestFullscreen = undefined; }, '&cases=fundus', async (p) => { await p.click('button[data-profession=optics]'); await p.click('[data-level=tricky]'); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await page.waitForTimeout(900);
  const [from, to] = await page.evaluate(() => {
    const { clinic: c, toClient } = window.debug;
    c.dispatch({ type: 'enter', zone: 'eye' });
    c.current.step = 1;
    c.begin(c.current);
    c.dispatch({ type: 'takeTool', tool: 'slitlamp' });
    const { at, move } = c.next();
    return [toClient(at.x, at.y), toClient(move.at[0].x + (move.to[0].x - move.at[0].x) * c.current.target, at.y)];
  });
  await touch('touchStart', from);
  await touch('touchMove', to);
  await touch('touchEnd');
  await page.waitForFunction(() => window.debug.clinic.current?.step === 2, null, { timeout: 2000 }).catch(() => check(false, 'slider: does not move with a lamp in the hand'));
  // Only the right tool brings the explanation.
  const words = async (tool) => { await page.evaluate((t) => window.debug.clinic.dispatch({ type: 'takeTool', tool: t }), tool); await page.waitForTimeout(3300); return page.evaluate(() => window.debug.hint()); };
  const wrong = await words(await page.evaluate(() => window.debug.clinic.state.tray.find((t) => t !== 'slitlamp')));
  const right = await words('slitlamp');
  check(/Welches Gerät/.test(wrong) && /Spaltlampe/.test(right), `slider: notes are "${wrong}" and "${right}"`);
}

/** Leaving the dentist with photos on the wall says that they will be gone. */
async function homePhotos() {
  const page = await open('homePhotos');
  await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); });
  await page.waitForTimeout(300);
  await page.click('#gear');
  await page.click('#options .home');
  check(/Fotos weg/.test(await page.textContent('#options .home')), 'homePhotos: no warning about the photos');
}

/** The help never comes by itself, and stays once it is switched on in the options. */
async function steadyHelp(profession) {
  const name = `steadyHelp ${profession}`;
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, '', async (p) => { await p.click(`button[data-profession=${profession}]`); await p.click('#start'); });
  const helped = () => page.evaluate(() => { const d = window.debug; const s = (d.clinic ?? d.salon ?? d.belly ?? d.game).state; return s.time < (s.helpUntil ?? s.hint.until); });
  await page.waitForTimeout(1200);
  check(!(await helped()), `${name}: help without being asked`);
  const toggle = async () => { await page.click('#gear'); await page.click('.help [role=switch]'); await page.click('#options .close'); await page.waitForTimeout(700); };
  await toggle();
  for (let i = 0; i < 5; i++) { check(await helped(), `${name}: help is not always on`); await page.waitForTimeout(130); }
  await toggle();
  check(!(await helped()), `${name}: help stays after switching it off`);
}

/** The dentist's waiting room rests behind the options, and the one who is tapped sits in the chair. */
async function lobby(width, height) {
  const name = `lobby ${width}`;
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, '', async (p) => { await p.setViewportSize({ width, height }); await p.click('#start'); });
  await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); });
  await page.waitForTimeout(300);
  const next = await page.evaluate(() => { const r = window.debug.layout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.touchscreen.tap(next.x, next.y);
  await page.waitForFunction(() => window.debug.waiting());
  const names = await page.evaluate(() => window.debug.game.state.guests.map((g) => g.patient.name));
  await page.click('#gear');
  await page.click('#options .close');
  await page.setViewportSize({ width: width - 40, height });
  await callIn(page, name);
  const state = await page.evaluate(() => { const s = window.debug.game.state; return { name: s.patient.name, number: s.patientNumber, left: s.guests.length }; });
  check(state.name === names[1] && state.number === 2 && state.left === 0, `${name}: ${JSON.stringify(state)} instead of ${names[1]}`);
  // The other two are still there after loading the page again, on their chairs.
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#start');
  await page.waitForSelector('#title', { state: 'hidden' });
  await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); });
  await page.waitForTimeout(300);
  const again = await page.evaluate(() => { const r = window.debug.layout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.touchscreen.tap(again.x, again.y);
  await page.waitForFunction(() => window.debug.waiting());
  const seated = () => page.evaluate(() => window.debug.game.state.guests.map((g) => g.patient.name));
  const later = await seated();
  check(later[0] === names[0] && later[2] === names[2] && later[1] !== names[1], `${name}: ${later} wait instead of ${names}`);
  // Everybody out: three others, and nobody is called in by it.
  await page.waitForTimeout(1400);
  const out = await page.evaluate(() => { const r = window.debug.everybodyOut(); return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.touchscreen.tap(out.x, out.y);
  await page.waitForTimeout(4800);
  const others = await seated();
  // The chairs never move, and nobody is seen on a chair before they have hopped in.
  const swap = await page.evaluate(() => {
    const { lobby, skip, everybodyOut } = window.debug;
    lobby.exits = ['hop', 'rocket', 'crawl', 'angel'];
    const r = everybodyOut();
    if (!lobby.tapOut(r.x + r.w / 2, r.y + r.h / 2)) return ['the button does nothing'];
    const bad = [];
    const chairs = lobby.seats.map((s) => s.x).join();
    const guests = lobby.seats.map((s) => s.guest);
    let fresh = 0;
    for (let i = 0; i < 260; i++) {
      skip(16, false);
      if (lobby.seats.map((s) => s.x).join() !== chairs || lobby.seats.some((s) => s.back.parent.x !== s.x)) bad.push(`chairs move at ${i}`);
      if (lobby.seats[0].guest !== guests[0] && !fresh++) for (const s of lobby.seats) if (Math.abs(s.rear.x) < 400 || !s.back.context.instructions.length || !s.front.context.instructions.length) bad.push('somebody flashes up');
    }
    return fresh ? bad : ['nobody new came'];
  });
  check(!swap.length, `${name}: ${swap.slice(0, 3).join(', ')}`);
  check(others.length === 3 && others.every((n) => !later.includes(n)), `${name}: ${others} instead of others than ${later}`);
  const last = await seated();
  await callIn(page, name);
  check((await page.evaluate(() => window.debug.game.state.patient.name)) === last[1], `${name}: somebody else than ${last[1]} was called in`);
}

/** The hospital: five people for five doctors, visits at different doctors in turn, and everybody is still there after loading. */
async function hospital(width, height, players) {
  const name = `hospital ${width}${players ? ' pair' : ''}`;
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, `&place=hospital&seed=${width}`, async (p) => {
    await p.setViewportSize({ width, height });
    if (!players) return p.click('#start');
    await p.click('#pair');
    await p.fill('.one input', players[0]);
    await p.fill('.two input', players[1]);
    await p.click('#go');
  });
  const cards = () => page.evaluate(() => window.debug.hospital.cards.map((c) => JSON.stringify(c)));
  const doctorOf = (card) => JSON.parse(card).doctor;
  const places = async () => (await page.waitForFunction(() => window.debug.waiting(), null, { timeout: 8000 })).jsonValue();
  /** Straight to the end of a visit and of the little game behind it. */
  const finish = async (doctor) => {
    if (doctor === 'dentist') {
      await page.evaluate(() => { const g = window.debug.game; const s = g.state; s.announcing = false; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); });
      await page.waitForTimeout(200);
      const at = await page.evaluate(() => { const r = window.debug.layout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
      return page.touchscreen.tap(at.x, at.y);
    }
    if (doctor === 'salon') {
      // By the real button after the party.
      await page.evaluate(() => { const { salon } = window.debug; const s = salon.state; if (s.announcing) { s.announcing = false; } salon.dispatch({ type: 'finish' }); salon.dispatch({ type: 'finish' }); });
      await page.waitForTimeout(2600);
      const at = await page.evaluate(() => { const r = window.debug.salonLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
      return page.touchscreen.tap(at.x, at.y);
    }
    await page.evaluate(() => window.debug.endVisit());
  };
  for (let visit = 0; visit < 3; visit++) {
    const at = await places();
    const before = await cards();
    check(at.length === 5 && new Set(before.map(doctorOf)).size === 5, `${name}: ${before.map(doctorOf)} wait`);
    check(!players || new RegExp(players[visit % 2]).test(await page.evaluate(() => window.debug.question())), `${name}: not the turn of ${players?.[visit % 2]}`);
    // Once the dentist, then whoever is there.
    const dentist = before.findIndex((c) => doctorOf(c) === 'dentist');
    const salon = before.findIndex((c) => doctorOf(c) === 'salon');
    const chosen = salon >= 0 ? salon : dentist >= 0 ? dentist : visit * 2;
    await page.waitForTimeout(1400);
    const p = await page.evaluate(([x, y]) => window.debug.toClient(x, y), at[chosen]);
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForFunction(() => !window.debug.waiting(), null, { timeout: 6000 });
    const doctor = doctorOf(before[chosen]);
    const { guest } = JSON.parse(before[chosen]);
    const met = await page.evaluate((d) => { const { game, clinic, belly, salon } = window.debug; return d === 'dentist' ? game.state.patient.name : JSON.stringify((clinic ?? salon ?? belly).state.head.look); }, doctor);
    check(met === (doctor === 'dentist' ? guest.name : JSON.stringify(guest.head.look)), `${name}: somebody else is at the ${doctor}`);
    await page.waitForTimeout(400);
    // Not only the name: the face in the chair is the one that was called in.
    check(doctor !== 'dentist' || JSON.stringify(await page.evaluate(() => window.debug.shownLook())) === JSON.stringify(guest.look), `${name}: somebody else's face at the dentist`);
    await finish(doctor);
    await places();
    const after = await cards();
    check(after.every((c, i) => (i === chosen ? doctorOf(c) !== doctor : c === before[i])), `${name}: after the ${doctor} ${after.map(doctorOf)} wait instead of ${before.map(doctorOf)}`);
  }
  const kept = await cards();
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#start');
  await places();
  check((await cards()).join() === kept.join(), `${name}: others wait after loading`);
}

/** Back to the start page from the options: only after a second tap, with profession and level still chosen. */
async function home(profession, width, height) {
  const name = `home ${profession}`;
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, '', async (p) => {
    await p.setViewportSize({ width, height });
    await p.click('#open-options');
    check(!(await p.isVisible('#options .home')), `${name}: leads home from home`);
    await p.click('#options .close');
    await p.click(`button[data-profession=${profession}]`);
    await p.click('[data-level=tricky]');
    await p.click('#start');
  });
  await page.click('#gear');
  // Both at once: on a busy computer two clicks of their own may be more than a second apart, and that is no double tap.
  await page.evaluate(() => { const home = document.querySelector('#options .home'); home.click(); home.click(); });
  await page.waitForTimeout(400);
  check(!(await page.isVisible('#title')), `${name}: a double tap already leaves`);
  // Nothing may lie on top of each other or stick out, not even the longer question.
  const clash = await page.evaluate(() => {
    // As wide as it gets: with the card for devices that can read aloud.
    document.querySelectorAll('#options .tone').forEach((card) => { card.hidden = false; });
    const boxes = ['h2', '.hand', '.tones', '.screen', '.calm', '.help', '.home', '.close'].map((s) => [s, document.querySelector(`#options ${s}`).getBoundingClientRect()]);
    return boxes.flatMap(([a, r], i) => [...(r.left < 0 || r.right > innerWidth || r.bottom > innerHeight + 1 ? [`${a} sticks out`] : []), ...boxes.slice(i + 1).filter(([b, q]) => !(a === 'h2' && innerHeight > 500) && b !== 'h2' && r.left < q.right && q.left < r.right && r.top < q.bottom - 4 && q.top < r.bottom - 4).map(([b]) => `${a} on ${b}`)]);
  });
  check(!clash.length, `${name}: ${clash.join(', ')}`);
  await page.click('#options .close');
  await page.click('#gear');
  check(await page.textContent('#options .home') === 'Hauptmenü', `${name}: the question is not forgotten`);
  await page.click('#options .home');
  await page.waitForTimeout(1100);
  await Promise.all([page.waitForEvent('load'), page.click('#options .home')]);
  await page.waitForSelector('html[data-ready=true]');
  check(await page.isVisible('#title'), `${name}: no start page`);
  for (const chosen of [`#profession [data-profession=${profession}]`, '[data-level=tricky]']) check(await page.getAttribute(chosen, 'aria-checked') === 'true', `${name}: ${chosen} is not remembered`);
  await page.click('[data-level=easy]');
  await page.click('#start');
  await page.waitForSelector('#title', { state: 'hidden', timeout: 5000 });
  const level = await page.evaluate(() => (window.debug.clinic ?? window.debug.game).state.level);
  check(level === 'easy', `${name}: level is ${level}`);
}

const puzzleMode = async (name, width = 1180, height = 820) => {
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, '', async (p) => { await p.setViewportSize({ width, height }); await p.click('#open-puzzles'); });
  const jump = async (text) => { await page.click('#puzzlebar .more'); await page.locator('#puzzles .rows button', { hasText: text }).first().click(); await page.waitForSelector('#puzzles', { state: 'hidden' }); };
  return { page, jump, ticked: () => page.evaluate(() => document.querySelector('#puzzlebar .tick').classList.contains('done')) };
};
/** Leafs through a share of all puzzles; each one has to be drawn, to move on and to belong to its profession. */
async function leafThrough(part, parts) {
  const name = `leafThrough ${part}`;
  const { page } = await puzzleMode(name);
  await page.click('#puzzlebar .more');
  const total = await page.locator('#puzzles .rows button').count();
  check(total > 100, `${name}: only ${total} puzzles`);
  const [from, to] = [Math.floor((total * part) / parts), Math.floor((total * (part + 1)) / parts)];
  await page.locator('#puzzles .rows button').nth(from).click();
  for (let i = from; i < to; i++) {
    await page.waitForTimeout(120);
    const bad = await page.evaluate(async () => {
      const d = window.debug;
      const id = d.puzzles().id;
      const s = () => (d.riding?.() ? d.ride() : d.playing?.() ? (d.mine ?? d.parade ?? d.hunt ?? d.recall ?? d.lab ?? d.beautyGame)().state : d.clinic ?? d.salon ?? (d.belly ? d.belly : d.race) ?? d.game).state ?? { time: performance.now() };
      const at = s().time;
      // A busy computer draws late, a dead picture never.
      for (let n = 0; n < 40 && !(s().time > at); n++) d.skip(50, false);
      const bar = document.getElementById('puzzlebar').getBoundingClientRect();
      const wall = d.toClient(0, 1000).y;
      return [s().time > at ? '' : `${id} stands still`, wall <= bar.top + 1 ? '' : `${id} lies below the bar`, document.querySelector('#puzzlebar .name').textContent ? '' : `${id} has no name`, document.querySelectorAll('.pad').length > 1 ? `${id}: old panes stay` : ''].filter(Boolean);
    });
    check(!bad.length, `${name}: ${bad.join(', ')}`);
    await page.click('#puzzlebar .next');
  }
}
/** Solving turns the tick green at once and for good; professions do not get into each other's way. */
async function puzzleTicks(width, height) {
  const name = `puzzleTicks ${width}`;
  const { page, jump, ticked } = await puzzleMode(name, width, height);
  const tap = async (point) => { const at = await page.evaluate(([x, y]) => window.debug.toClient(x, y), point); await page.touchscreen.tap(at.x, at.y); };
  await jump('Riesenlutscher');
  const early = await page.evaluate(() => { const r = window.debug.layout().next; return [r.x + r.w / 2, r.y + r.h / 2]; });
  check(!(await ticked()), `${name}: solved before anything was done`);
  for (let i = 0; i < 4; i++) { const at = await page.evaluate(() => { const { head } = window.debug.game.state.patient; return [head.x, head.y + 565]; }); await tap(at); await page.waitForTimeout(80); }
  await page.waitForFunction(() => document.querySelector('#puzzlebar .tick').classList.contains('done'), null, { timeout: 3000 }).catch(() => check(false, `${name}: no tick for the lollipop`));
  // Tapping on after the last tug does not skip the party.
  await page.waitForFunction(() => window.debug.game.state.phase === 'party', null, { timeout: 5000 });
  await tap(early);
  check(await page.evaluate(() => window.debug.puzzles().id) === 'dentist/mouth-lollipop', `${name}: an early tap skips the party`);
  await jump('Sehtest');
  await page.evaluate(() => { const { clinic: c } = window.debug; c.dispatch({ type: 'enter', zone: 'sight' }); while (!c.current.solved) c.grow(c.current, c.moveOf(c.current), c.current.parts.findIndex((p) => p < 1), 1); });
  await page.waitForFunction(() => document.querySelector('#puzzlebar .tick').classList.contains('done'), null, { timeout: 3000 }).catch(() => check(false, `${name}: no tick for the eye test`));
  // The button at the party leads to the next puzzle.
  await page.waitForFunction(() => window.debug.clinic.state.phase === 'party', null, { timeout: 5000 });
  await page.waitForTimeout(1200);
  await tap(await page.evaluate(() => { const r = window.debug.clinicLayout().next; return [r.x + r.w / 2, r.y + r.h / 2]; }));
  await page.waitForFunction(() => window.debug.puzzles().id === 'optics/colour', null, { timeout: 3000 }).catch(() => check(false, `${name}: the party does not lead on`));
  check(!(await ticked()), `${name}: tick was handed on`);
  await page.click('#puzzlebar .prev');
  check(await ticked(), `${name}: tick is gone after leafing back`);
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#open-puzzles');
  check(await page.evaluate(() => window.debug.puzzles().id) === 'optics/chart' && await ticked(), `${name}: place or tick is not remembered`);
  await page.click('#puzzlebar .more');
  check(await page.locator('#puzzles .tick.done').count() === 2, `${name}: list shows ${await page.locator('#puzzles .tick.done').count()} ticks`);
  const seen = await page.evaluate(() => { const r = document.querySelector('#puzzles [aria-current]').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; });
  check(seen, `${name}: the list does not begin at the current puzzle`);
  await page.click('#puzzles .close');
  // From the options back to the title, and an ordinary visit begins as ever.
  await page.click('#gear');
  await page.click('#options .home');
  await page.waitForTimeout(1100);
  await Promise.all([page.waitForEvent('load'), page.click('#options .home')]);
  await page.waitForSelector('html[data-ready=true]');
  check(!(await page.isVisible('#puzzlebar')), `${name}: the bar stays on the title`);
}

/** Down the booger mine after a visit: dig with real touches and arrow keys, change the size, see the end and come back. */
async function mine({ page, touch, client, wait, name }) {
  const until = (test) => page.waitForFunction(`(${test})(window.debug.mine().state)`, null, { timeout: 9000 }).catch(() => { throw new Error(`${name}: never ${test}`); });
  await page.waitForFunction(() => window.debug.playing(), null, { timeout: 5000 });
  await until('(s) => s.phase === "dig" && s.time > 0.3');
  // The touch on the way in is not an order, and a thumb on the edge does not get in the way.
  check((await page.evaluate(() => window.debug.mine().state.path.length)) === 0, `${name}: the miner runs off by himself`);
  // Turned upright everything waits.
  const before = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await wait(200);
  const clock = await page.evaluate(() => window.debug.mine().state.time);
  await wait(300);
  check((await page.evaluate(() => window.debug.mine().state.time)) === clock, `${name}: the mine goes on behind the call to turn the device`);
  await page.setViewportSize(before);
  await wait(200);
  // Two cells to the left of the cart
  await touch('touchStart', await page.evaluate(() => { const { x, y, k } = (() => { const g = window.debug.finaleLayout().grid; return { x: -200 * g.k, y: 772 * g.k + g.y, k: g.k }; })(); return window.debug.toClient(x, y); }));
  await touch('touchEnd');
  await until('(s) => s.miner.col === 3 && s.miner.row === 6');
  await page.keyboard.press('ArrowUp');
  await until('(s) => s.miner.row === 5');
  const size = page.viewportSize();
  await page.setViewportSize({ width: 1024, height: 700 });
  await wait(150);
  await page.setViewportSize(size);
  await wait(150);
  await page.evaluate(() => { const s = window.debug.mine().state; s.since -= 62; });
  await until('(s) => s.phase === "done"');
  await wait(1200);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
}

/** Somebody faints in the middle of a treatment, even in the very moment it begins; everything goes on afterwards. */
async function faint() {
  const page = await open('faint', undefined, '&cases=burn', async (p) => { await p.click('button[data-profession=trauma]'); await p.click('#start'); });
  await page.waitForTimeout(900);
  await page.evaluate(() => { const { clinic } = window.debug; clinic.dispatch({ type: 'enter', zone: 'hand' }); clinic.faint(); });
  const until = (test) => page.waitForFunction(`(${test})(window.debug.clinic.state)`, null, { timeout: 6000 }).catch(() => { throw new Error(`faint: never ${test}`); });
  await until('(s) => s.phase === "near" && s.zone === "chest"');
  await page.evaluate(() => { const { clinic } = window.debug; const c = clinic.current; c.step = 4; clinic.begin(c); clinic.grow(c, clinic.moveOf(c), 0, 1); clinic.grow(c, clinic.moveOf(c), 1, 1); });
  await until('(s) => s.phase === "dance"');
  await until('(s) => s.phase === "near" && s.zone === "hand"');
}

/** The popping parade after a visit: two fingers at once, the end, and back. */
async function parade({ page, touch, client, wait, name }) {
  await page.waitForFunction(() => window.debug.playing() && window.debug.parade().state.phase === 'play', null, { timeout: 5000 });
  await page.evaluate(() => { const { bubbles } = window.debug.parade().state; for (const i of [0, 1]) Object.assign(bubbles[i], { size: 0.7, speed: 0.01, kind: 'plain' }); });
  const cdp = await page.context().newCDPSession(page);
  const [a, b] = [await client(-456, 226), await client(-304, 226)];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...a, id: 1 }, { ...b, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.debug.parade().state.points >= 2, null, { timeout: 5000 }).catch(() => { throw new Error(`${name}: two fingers do not pop two bubbles`); });
  await page.evaluate(() => { window.debug.parade().state.since -= 40; });
  await page.waitForFunction(() => window.debug.parade().state.phase === 'done', null, { timeout: 5000 });
  await wait(1200);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
}

/** The hunt for lost glasses: the lens rests on one of them, finds it, and the visit ends. */
async function hunt({ page, touch, client, wait, name }) {
  await page.waitForFunction(() => window.debug.playing() && window.debug.hunt().state.phase === 'play', null, { timeout: 5000 });
  const at = await page.evaluate(() => { const { x, y } = window.debug.hunt().state.items.find((i) => i.glasses); return { x, y }; });
  await touch('touchStart', await client((at.x > 0 ? at.x - 160 : at.x + 160) + 108, at.y + 118));
  // The finger holds the handle beside the lens.
  await touch('touchMove', await client(at.x + 108, at.y + 118));
  await page.waitForFunction(() => window.debug.hunt().state.points === 1, null, { timeout: 5000 }).catch(() => { throw new Error(`${name}: the lens finds nothing`); });
  await touch('touchEnd');
  check(!(await page.evaluate(() => window.debug.hunt().state.lens.down)), `${name}: the lens looks on without a finger`);
  await page.evaluate(() => { window.debug.hunt().state.since -= 45; });
  await page.waitForFunction(() => window.debug.hunt().state.phase === 'done', null, { timeout: 5000 });
  await wait(1200);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
}

/** Lid off, pairs of memories, lid on: with real touches only. */
async function recall({ page, touch, client, wait, name }) {
  await page.waitForFunction(() => window.debug.playing() && window.debug.recall().state.phase === 'lid', null, { timeout: 5000 });
  const next = () => page.evaluate(() => { const r = window.debug.recall(); return { phase: r.state.phase, at: r.next(), open: r.state.open.length, points: r.state.points }; });
  // A thumb that rests on the edge swallows nothing.
  const cdp = await page.context().newCDPSession(page);
  const thumb = await client(-590, 900);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...thumb, id: 7 }] });
  const screw = (await next()).at;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...thumb, id: 7 }, { ...(await client(screw.x, screw.y)), id: 8 }] });
  await wait(700);
  check(await page.evaluate(() => window.debug.recall().state.screws[0] === 1), `${name}: a resting thumb blocks the drill`);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  for (let i = 0; i < 60; i++) {
    const { phase, at, open } = await next();
    if (phase === 'done') break;
    if (!at || open === 2) { await wait(400); continue; }
    await touch('touchStart', await client(at.x, at.y));
    await wait(phase === 'lid' ? 700 : 40);
    await touch('touchEnd');
    await wait(120);
  }
  await wait(1900);
  const { phase, points } = await next();
  check(phase === 'done' && points >= 4, `${name}: ${points} pairs, ${phase}`);
  await wait(1200);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
}

/** After a visit: the case and the closing game are remembered on the device. */
async function remembered(tools) {
  const kept = () => tools.page.evaluate(() => JSON.parse(localStorage.getItem('wackelzahn.recent') ?? '[]'));
  check((await kept()).join() === 'trauma/fracture', `${tools.name}: after the visit ${await kept()}`);
  await lab(tools);
  check((await kept()).join() === 'trauma/fracture,trauma/game-count', `${tools.name}: after the game ${await kept()}`);
}

/** Any of the games in the laboratory with real touches, just as the help says, up to the stars. */
async function labPlay({ page, touch, client, wait, name }) {
  await page.waitForFunction(() => window.debug.playing?.() && window.debug.lab().state.phase === 'play', null, { timeout: 5000 });
  const look = () => page.evaluate(() => { const l = window.debug.lab(); return { phase: l.state.phase, at: l.next() }; });
  let down = false;
  for (const from = Date.now(); Date.now() - from < 45000;) {
    const { phase, at } = await look();
    if (phase === 'done') break;
    if (down && !at?.hold) { await touch('touchEnd'); down = false; continue; }
    if (!at) { await wait(60); continue; }
    await touch(down ? 'touchMove' : 'touchStart', await client(at.x, at.y));
    down = true;
    if (at.hold) await wait(25);
    if (!at.hold) { await touch('touchEnd'); down = false; await wait(30); }
  }
  const { phase, stars, kind } = await page.evaluate(() => { const l = window.debug.lab(); return { phase: l.state.phase, stars: l.state.stars, kind: l.kind }; });
  check(phase === 'done' && stars >= 1, `${name}: ${kind} ends ${phase} with ${stars} stars`);
}
async function lab(tools) {
  await labPlay(tools);
  const { page, touch } = tools;
  await tools.wait(1300);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
}
/** One of them straight from the list, turned to another size in between. */
async function labGame(title, width, height) {
  const name = `${title} ${width}`;
  const { page, jump, ticked } = await puzzleMode(name, width, height);
  await jump(title);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const client = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const wait = (ms) => page.waitForTimeout(ms);
  await wait(300);
  check(!(await ticked()), `${name}: done before it began`);
  await page.setViewportSize({ width: 1024, height: 768 });
  await wait(150);
  await page.setViewportSize({ width, height });
  await wait(150);
  await labPlay({ page, touch, client, wait, name });
  await wait(300);
  check(await ticked(), `${name}: no tick in the list`);
}

/** The ride before a visit: steered by finger over the last stretch; whoever arrives is treated, for an angel somebody else comes in. */
async function ride(width, height, angel) {
  const name = `ride ${width}${angel ? ' angel' : ''}`;
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, `&ride=1&seed=${width}`, async (p) => { await p.setViewportSize({ width, height }); await p.click('button[data-profession=trauma]'); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await page.waitForFunction(() => window.debug.riding?.(), null, { timeout: 5000 });
  const who = () => page.evaluate(() => JSON.stringify(window.debug.clinic.state.head));
  const before = await who();
  await page.waitForTimeout(1500);
  check(await page.evaluate(() => window.debug.ride().state.way > 0.3), `${name}: does not move`);
  await page.evaluate((lost) => { const s = window.debug.ride().state; s.way = 46; if (lost) s.hits = 3; }, angel);
  for (let i = 0; i < 400; i++) {
    const { phase, lane, next, at } = await page.evaluate((lost) => { const r = window.debug.ride(); const s = r.state; const ahead = s.hurdles.find((h) => !h.hit && h.at > s.way); const to = lost ? ahead?.lane ?? 1 : r.next(); return { phase: s.phase, lane: s.lane, next: to, at: window.debug.toClient(0, { ambulance: [585, 695, 815], boat: [585, 695, 815], helicopter: [430, 610, 790], sled: [585, 695, 815], spaceship: [410, 600, 790] }[s.kind][to] - 50) }; }, angel);
    if (phase !== 'drive') break;
    if (lane !== next) { await touch('touchStart', at); await touch('touchEnd'); }
    await page.waitForTimeout(100);
  }
  await page.waitForFunction(() => window.debug.over(), null, { timeout: 15000 });
  await page.waitForTimeout(1300);
  const { hits, stars } = await page.evaluate(() => { const { hits, stars } = window.debug.ride().state; return { hits, stars }; });
  check(angel ? hits === 4 && stars === 0 : hits === 0 && stars === 3, `${name}: ends with ${hits} hits and ${stars} stars`);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
  await page.waitForFunction(() => !window.debug.playing(), null, { timeout: 5000 });
  await page.waitForTimeout(300);
  check((await who() === before) !== Boolean(angel), `${name}: ${angel ? 'the angel' : 'somebody else'} is treated`);
  check(await page.evaluate(() => !window.debug.playing() && ['over', 'alarm', 'near'].includes(window.debug.clinic.state.phase) && window.debug.clinic.state.cases.length > 0), `${name}: no treatment afterwards`);
}
/** A link opens a single puzzle at once; the way home leads to the start page, and so does a link to nowhere. */
async function puzzleLink() {
  const page = await open('puzzleLink', () => { Element.prototype.requestFullscreen = undefined; }, '&puzzle=race/race', async () => undefined);
  check(await page.textContent('#puzzlebar .name') === 'Ass Zero: das Rennen', `puzzleLink: opens ${await page.textContent('#puzzlebar .name')}`);
  await page.waitForFunction(() => window.debug.race.state.phase === 'drive', null, { timeout: 8000 });
  await page.touchscreen.tap(500, 400);
  // Leafing on changes the address, so loading again stays there; the dentist can be linked, too.
  await page.click('#puzzlebar .next');
  const [name, address] = [await page.textContent('#puzzlebar .name'), page.url()];
  check(address.includes('puzzle=') && !address.includes('puzzle=race/race'), `puzzleLink: the address stays ${address}`);
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  check(await page.textContent('#puzzlebar .name') === name, 'puzzleLink: loading again leads somewhere else');
  await page.goto(`${url}&puzzle=dentist/cavity`);
  await page.waitForSelector('html[data-ready=true]');
  check(await page.evaluate(() => window.debug.puzzles()?.id === 'dentist/cavity' && window.debug.game.state.phase === 'treat'), 'puzzleLink: the dentist does not begin');
  await page.click('#gear');
  await page.click('#options .home');
  await page.waitForTimeout(1100);
  if (await page.isVisible('#options .home')) await Promise.all([page.waitForEvent('load'), page.click('#options .home')]);
  await page.waitForSelector('html[data-ready=true]');
  check(await page.isVisible('#title') && !page.url().includes('puzzle='), 'puzzleLink: no way to the start page');
  await page.goto(`${url}&puzzle=race/nothing`);
  await page.waitForSelector('html[data-ready=true]');
  check(await page.isVisible('#title') && await page.isVisible('#start'), 'puzzleLink: an unknown puzzle hides the start page');
}
/** The end of the list has an address for everything; without a sheet for sharing it is copied. */
async function shareLinks(width, height, sheet) {
  const name = `shareLinks ${width}`;
  const { page } = await puzzleMode(name, width, height);
  await page.evaluate((has) => {
    window.sent = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: has ? (data) => { window.sent.push(data.url); return Promise.resolve(); } : undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (url) => { window.sent.push(url); return Promise.resolve(); } } });
  }, sheet);
  await page.click('#puzzlebar .more');
  const total = await page.locator('#puzzles .rows button').count();
  await page.click('#puzzles .links summary');
  await page.locator('#puzzles .links li').first().waitFor();
  check(await page.locator('#puzzles .links li').count() === total + 1, `${name}: ${await page.locator('#puzzles .links li').count()} links for ${total} puzzles`);
  const row = page.locator('#puzzles .links li', { hasText: '?puzzle=race/prep' });
  await row.scrollIntoViewIfNeeded();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/links-${width}.png` });
  await row.locator('button').click();
  await page.waitForTimeout(50);
  const { sent, text, wide } = await page.evaluate(() => ({ sent: window.sent, text: [...document.querySelectorAll('#puzzles .links li button')].filter((b) => b.textContent !== 'Teilen').map((b) => b.textContent).join(), wide: document.querySelector('#puzzles .rows').scrollWidth > document.querySelector('#puzzles .rows').clientWidth + 1 }));
  check(sent.length === 1 && /^http[^?]*\?puzzle=race\/prep$/.test(sent[0]), `${name}: sends ${sent}`);
  check(text === (sheet ? '' : 'Kopiert!'), `${name}: the button says ${text}`);
  check(!wide, `${name}: the list is too wide`);
  await row.locator('a').click();
  await page.waitForSelector('#puzzles', { state: 'hidden' });
  await page.waitForSelector('html[data-ready=true]');
  check(await page.textContent('#puzzlebar .name') === 'Ass Zero: mit Vorbereitung', `${name}: the link leads somewhere else`);
}
/** "Ass Zero" from the very beginning: cheeks, gel, light, and off it goes; only the race itself gives the tick. */
async function raceFromStart(width, height) {
  const name = `raceFromStart ${width}`;
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, '&puzzle=race/prep', async (p) => { await p.setViewportSize({ width, height }); });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const at = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const prep = () => page.evaluate(() => { const { phase, prep } = window.debug.belly.state; return `${phase} ${prep.step}`; });
  const ticked = () => page.evaluate(() => document.querySelector('#puzzlebar .tick').classList.contains('done'));
  await page.waitForTimeout(300);
  check(await prep() === 'prep 0', `${name}: begins with ${await prep()}`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/prep-${width}.png` });
  const { rim, light } = await page.evaluate(() => window.debug.prepSpots);
  await touch('touchStart', await at(rim.x + 40, rim.y));
  for (let i = 1; i <= 10; i++) await touch('touchMove', await at(rim.x + 40 + i * 40, rim.y));
  await touch('touchEnd');
  await page.waitForTimeout(200);
  check(await prep() === 'prep 1', `${name}: the cheeks stay together, ${await prep()}`);
  await touch('touchStart', await at(rim.x, rim.y));
  await page.waitForTimeout(1500);
  await touch('touchEnd');
  check(await prep() === 'prep 2', `${name}: no gel, ${await prep()}`);
  await touch('touchStart', await at(light.x, light.y));
  await touch('touchEnd');
  await page.waitForFunction(() => window.debug.racing() && ['ready', 'drive'].includes(window.debug.race.state.phase), null, { timeout: 8000 });
  check(!(await ticked()), `${name}: solved before the race`);
  await page.evaluate(() => { const { run, track } = window.debug.race.state; run.z = track.length - 1; });
  await page.waitForFunction(() => window.debug.race.state.phase === 'party', null, { timeout: 15000 });
  await page.waitForTimeout(300);
  check(await ticked(), `${name}: no tick after the race`);
}
/** From the list: an angel solves nothing and may try again, whoever arrives gets the tick. Arrow keys work, too. */
async function rideAlone(title, width, height) {
  const name = `${title} ${width}`;
  const { page, jump, ticked } = await puzzleMode(name, width, height);
  await jump(title);
  await page.waitForFunction(() => window.debug.riding?.(), null, { timeout: 5000 });
  await page.keyboard.press('ArrowUp');
  check(await page.evaluate(() => window.debug.ride().state.lane === 0), `${name}: the arrow key does nothing`);
  const end = async (hits) => {
    await page.evaluate((n) => { const s = window.debug.ride().state; s.hurdles.splice(0); if (n) Object.assign(s, { hits: n, phase: 'lost', since: s.time }); else s.way = 59; }, hits);
    await page.waitForFunction(() => window.debug.over(), null, { timeout: 15000 });
    await page.waitForTimeout(1300);
  };
  await end(4);
  check(!(await ticked()), `${name}: an angel gets the tick`);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await page.touchscreen.tap(button.x, button.y);
  await page.waitForTimeout(200);
  check(await page.evaluate(() => { const s = window.debug.ride().state; return s.phase === 'drive' && s.hits === 0; }), `${name}: does not begin again`);
  await end(0);
  check(await ticked(), `${name}: no tick after the arrival`);
}

/** The wrinkle chase: two fingers tuck two wrinkles behind two ears, a tap makes one hop, and the visit ends. */
async function chase({ page, touch, client, wait, name }) {
  await page.waitForFunction(() => window.debug.playing() && window.debug.beautyGame().state.phase === 'play', null, { timeout: 5000 });
  await page.evaluate(() => { const { wrinkles } = window.debug.beautyGame().state; wrinkles.splice(3); [[-180, 420], [180, 420], [0, 640]].forEach(([x, y], i) => Object.assign(wrinkles[i], { x, y, homeX: x, homeY: y, size: 1, gold: false, hidden: 0 })); });
  const cdp = await page.context().newCDPSession(page);
  const both = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ ...(await client(-x, y)), id: 1 }, { ...(await client(x, y)), id: 2 }] });
  await both('touchStart', 180, 420);
  await both('touchMove', 280, 390);
  await both('touchMove', 400, 350);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.debug.beautyGame().state.points >= 2, null, { timeout: 5000 }).catch(() => { throw new Error(`${name}: two fingers do not tuck two wrinkles`); });
  const last = await page.evaluate(() => { const w = window.debug.beautyGame().state.wrinkles[0]; return { id: w.id, x: w.x, y: w.y }; });
  await touch('touchStart', await client(last.x, last.y));
  await touch('touchEnd');
  check(await page.evaluate(({ id, x, y }) => { const w = window.debug.beautyGame().state.wrinkles.find((e) => e.id === id); return Math.hypot(w.x - x, w.y - y) > 40; }, last), `${name}: a pressed wrinkle stays where it is`);
  await page.evaluate(() => { window.debug.beautyGame().state.since -= 45; });
  await page.waitForFunction(() => window.debug.beautyGame().state.phase === 'done', null, { timeout: 5000 });
  await wait(1200);
  const button = await page.evaluate(() => { const r = window.debug.finaleLayout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
  await touch('touchStart', button);
  await touch('touchEnd');
}

/** The body pump, opened from the list: hose, both levers with a second finger, hose off, everybody as before. */
async function bodyPump(width, height) {
  const name = `bodyPump ${width}`;
  const { page, jump, ticked } = await puzzleMode(name, width, height);
  await jump('Körperpumpe');
  await page.waitForFunction(() => window.debug.playing?.() && window.debug.beautyGame().state.phase === 'play', null, { timeout: 5000 });
  const cdp = await page.context().newCDPSession(page);
  const spots = await page.evaluate(() => { const l = window.debug.finaleLayout(); const h = l.width / 2; const at = (x, y) => window.debug.toClient(x, y); return { arm: at(-149, 509), belly: at(0, 550), pump: at(h - 146, 285), drain: at(h - 146, 520), off: at(h - 146, 730) }; });
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([p, id]) => ({ ...p, id })) });
  const until = (test) => page.waitForFunction(`(${test})(window.debug.beautyGame().state)`, null, { timeout: 6000 }).catch(() => { throw new Error(`${name}: never ${test}`); });
  await touch('touchStart', [spots.arm, 1]); await touch('touchEnd');
  await until('(s) => s.hose === "armLeft"');
  await touch('touchStart', [spots.pump, 1]);
  await until('(s) => s.air.armLeft > 0.3');
  // Another finger moves the hose while the lever is held.
  await touch('touchStart', [spots.pump, 1], [spots.belly, 2]);
  await until('(s) => s.hose === "belly" && s.air.belly > 0.2 && s.flow === 1');
  await touch('touchEnd');
  await until('(s) => s.flow === 0');
  await touch('touchStart', [spots.drain, 3]);
  await until('(s) => s.air.belly < -0.5');
  await touch('touchEnd');
  check(!(await ticked()), `${name}: done before the hose is off`);
  // One tap only asks.
  await touch('touchStart', [spots.off, 4]); await touch('touchEnd');
  check(await page.evaluate(() => window.debug.beautyGame().state.phase) === 'play', `${name}: one tap ends the game`);
  await touch('touchStart', [spots.off, 4]); await touch('touchEnd');
  await until('(s) => s.phase === "done" && Object.values(s.air).every((v) => v === 0)');
  await page.waitForFunction(() => document.querySelector('#puzzlebar .tick').classList.contains('done'), null, { timeout: 4000 }).catch(() => check(false, `${name}: no tick`));
}

/** The other little games of the beauty surgeon, opened from the list and played with real touches. */
async function beautyGame(game, width, height) {
  const title = { lips: 'Schlauchboot-Lippen', belt: 'Nasen-Fließband', cut: 'Spiegel-Schnitt', rubber: 'Gummigesicht' }[game];
  const name = `${game} ${width}`;
  const { page, jump, ticked } = await puzzleMode(name, width, height);
  await jump(title);
  await page.waitForFunction((g) => window.debug.playing?.() && window.debug.gameName() === g && window.debug.beautyGame().state.phase !== 'ready', game, { timeout: 5000 });
  const cdp = await page.context().newCDPSession(page);
  const at = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([p, id]) => ({ ...p, id })) });
  const state = (read) => page.evaluate(`(${read})(window.debug.beautyGame().state)`);
  const until = (test) => page.waitForFunction(`(${test})(window.debug.beautyGame().state)`, null, { timeout: 6000 }).catch(() => { throw new Error(`${name}: never ${test}`); });
  const half = await page.evaluate(() => window.debug.finaleLayout().width / 2);
  if (game === 'lips') {
    const [pump, stop] = [await at(half - 160, 500), await at(160 - half, 540)];
    await touch('touchStart', [pump, 1]); await touch('touchEnd');
    await until('(s) => s.strokes === 1');
    await page.waitForTimeout(350);
    await touch('touchStart', [pump, 1]); await touch('touchEnd');
    await until('(s) => s.strokes === 2');
    await touch('touchStart', [stop, 1]); await touch('touchEnd');
    await until('(s) => s.points === 3');
  } else if (game === 'belt') {
    // Hold the belt still, so only the fingers count.
    await page.evaluate(() => { const { riders } = window.debug.beautyGame().state; riders[0].x = 200; riders[1].x = -130; });
    const wants = await state('(s) => s.riders.map((r) => r.want)');
    const shelf = (nose) => at((nose - 2.5) * 184, 742);
    await touch('touchStart', [await shelf(wants[0]), 1]);
    await touch('touchMove', [await at(100, 560), 1]);
    await touch('touchMove', [await at(await state('(s) => s.riders[0].x + 20'), 440), 1]);
    await touch('touchEnd');
    await until('(s) => s.points === 1');
    // Tapping the nose and then the head does as well.
    await touch('touchStart', [await shelf(wants[1]), 1]); await touch('touchEnd');
    await touch('touchStart', [await at(await state('(s) => s.riders[1].x + 10'), 440), 1]); await touch('touchEnd');
    await until('(s) => s.points === 2');
  } else if (game === 'cut') {
    const way = await state('(s) => s.line.map((far, row) => [far, 210 + (570 * row) / 23 + 3 + 70])');
    await touch('touchStart', [await at(-way[0][0], way[0][1]), 1]);
    for (const [far, y] of way.slice(1, 8)) await touch('touchMove', [await at(-far, y), 1]);
    await until('(s) => s.cuts[0][7] !== null && s.cuts[1][7] !== null');
    // A second child takes the other side.
    const both = async (type, row) => touch(type, [await at(-way[row][0], way[row][1]), 1], [await at(150, way[row][1]), 2]);
    await both('touchStart', 7);
    for (let row = 8; row < 24; row++) await both('touchMove', row);
    await until('(s) => s.phase === "show" && s.cuts[1][15] !== s.cuts[0][15]');
    await touch('touchEnd');
  } else {
    await page.evaluate(() => { window.debug.beautyGame().state.shape = 'pancake'; });
    const [l, r] = [[-215, 450], [215, 450]];
    await touch('touchStart', [await at(...l), 1], [await at(...r), 2]);
    await touch('touchMove', [await at(-300, 450), 1], [await at(300, 450), 2]);
    await touch('touchMove', [await at(-355, 450), 1], [await at(355, 450), 2]);
    await until('(s) => s.points === 1');
    await touch('touchEnd');
    await page.waitForTimeout(500);
    const chin = await state('(s) => [s.handles.chin.x, s.handles.chin.y]');
    await touch('touchStart', [await at(...chin), 1]);
    await touch('touchMove', [await at(chin[0], chin[1] + 90), 1]);
    await until('(s) => s.pegs.includes("chin")');
    await touch('touchEnd');
    await page.waitForTimeout(300);
    check(await state('(s) => s.handles.chin.y > 740'), `${name}: the peg does not hold`);
  }
  check(!(await ticked()), `${name}: done too early`);
  await page.evaluate(() => { for (let i = 0; i < 100 && !window.debug.over(); i++) window.debug.skip(1000, false); });
  await page.waitForFunction(() => document.querySelector('#puzzlebar .tick').classList.contains('done'), null, { timeout: 4000 }).catch(() => check(false, `${name}: no tick`));
}

/** Two players in a clinic: the call waits for a touch and hides the options. */
async function clinicPair(profession) {
  const name = `${profession}Pair`;
  const page = await open(name, undefined, '', async (p) => { await p.click(`button[data-profession=${profession}]`); await p.click('#pair'); await p.fill('.one input', 'Mia'); await p.click('#go'); });
  await page.waitForFunction(() => { const s = window.debug.clinic.state; return s.phase === 'call' && s.players[0] === 'Mia' && s.time > s.since + 0.9; }, null, { timeout: 5000 });
  check(!(await page.isVisible('#gear')), `${name}: gear in front of the call`);
  await page.touchscreen.tap(590, 400);
  await page.waitForFunction(() => window.debug.clinic.state.phase === 'over', null, { timeout: 5000 });
}

/** Jumps over the tummy practice right into the race. */
const toRace = (page) => page.evaluate(() => { const { belly } = window.debug; Object.assign(belly.state, { phase: 'prep', prep: { step: 2, progress: 0 } }); belly.dispatch({ type: 'pointer', x: 0, y: 760, down: true }); });

/** The tummy practice with real touches: follows the help from the first complaint to the start of the race. */
async function belly(name, width, height, seed, aimed = false) {
  const page = await open(name, aimed ? AIM_FIRST : () => { Element.prototype.requestFullscreen = undefined; }, `&seed=${seed}`, async (p) => { await p.setViewportSize({ width, height }); await p.click('button[data-profession=race]'); await p.click(`[data-level=${levelOf(name)}]`); await p.click('#start'); });
  const cdp = await page.context().newCDPSession(page);
  const touch = hands(page, cdp, aimed);
  const client = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  /** Where the finger has to be so that the tip is here. */
  const under = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(...window.debug.fingerFor(a, b)), [x, y]);
  const wait = (ms) => page.waitForTimeout(ms);
  await wait(800);
  for (let n = 0; n < 24; n++) {
    // The shelf changes with the next picture.
    if (levelOf(name) === 'simple') await wait(60);
    const next = await page.evaluate(() => { const { belly: b, nextCure, bellyLayout } = window.debug; const c = nextCure(b.state); return c && { ...c, slot: bellyLayout().slots.find((s) => s.tool === c.step.tool).rect, active: b.state.tool.active }; });
    if (!next) break;
    if (next.active !== next.step.tool) { await touch('touchStart', await client(next.slot.x + next.slot.w / 2, next.slot.y + next.slot.h / 2)); await touch('touchEnd'); }
    const { at, step } = next;
    await touch('touchStart', await under(at.x, at.y), true);
    if (step.way === 'circle') for (let i = 1; i <= 66; i++) { const a = -Math.PI / 2 + (i / 24) * Math.PI * 2; await touch('touchMove', await under(Math.cos(a) * 200, 560 + Math.sin(a) * 155)); await wait(9); }
    else if (step.way === 'lift') for (let i = 1; i <= 12; i++) { await touch('touchMove', await under(at.x, at.y + (236 - at.y) * (i / 12))); await wait(20); }
    else if (step.tool === 'stethoscope') {
      await wait(900);
      const heard = await page.evaluate(() => window.debug.belly.state.hears);
      check(heard?.trouble && heard.near > 0.8, `${name}: the stethoscope shows nothing: ${JSON.stringify(heard)}`);
      await wait(step.amount * 1000 - 500);
    } else await wait(step.way === 'feed' ? 60 : step.way === 'spots' ? 620 : step.amount * 1000 + 250);
    await touch('touchEnd');
  }
  const until = (test) => page.waitForFunction(`(${test})(window.debug.belly.state)`, null, { timeout: 9000 }).catch(() => { throw new Error(`${name}: never ${test}`); });
  await until('(s) => s.phase === "prep" && s.time > s.since + 0.5');
  await touch('touchStart', await client(20, 470));
  for (let i = 1; i <= 6; i++) await touch('touchMove', await client(20 + i * 35, 470));
  await touch('touchEnd');
  await until('(s) => s.prep.step === 1');
  await touch('touchStart', await client(0, 470));
  await until('(s) => s.prep.step === 2');
  await touch('touchEnd');
  await touch('touchStart', await client(0, 760));
  await touch('touchEnd');
  await page.waitForFunction(() => window.debug.racing() && window.debug.race.state.phase === 'ready', null, { timeout: 5000 });
}

/** "Ass Zero" with real touches: steer, gas with a second finger, snare, options with less shaking, finish, new track. */
async function race(name, width, height) {
  const simple = levelOf(name) === 'simple';
  const page = await open(name, () => { Element.prototype.requestFullscreen = undefined; }, '', async (p) => {
    await p.setViewportSize({ width, height });
    await p.click('#open-options');
    await p.click('.calm [role=switch]');
    check((await p.getAttribute('.calm [role=switch]', 'aria-checked')) === 'true', `${name}: calm switch does not react`);
    const close = await p.locator('#options .close').boundingBox();
    check(close.y >= 0 && close.y + close.height <= height, `${name}: options do not fit`);
    await p.click('#options .close');
    await p.click('button[data-profession=race]');
    for (const id of ['#mascot', '#start', '#pair', '#profession']) {
      const box = await p.locator(id).boundingBox();
      check(box.y >= -4 && box.y + box.height <= height + 4 && box.x >= -4 && box.x + box.width <= width + 4, `${name}: ${id} is cut off`);
    }
    if (simple) await p.click('[data-level=simple]');
    await p.click('#start');
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const client = (x, y) => page.evaluate(([a, b]) => window.debug.toClient(a, b), [x, y]);
  const mid = async (key) => { const r = (await page.evaluate(() => window.debug.raceLayout()))[key]; return client(r.x + r.w / 2, r.y + r.h / 2); };
  const until = (test) => page.waitForFunction(`(${test})(window.debug.race.state)`, null, { timeout: 9000 }).catch(() => { throw new Error(`${name}: never ${test}`); });
  await toRace(page);
  await until('(s) => s.phase === "drive"');
  // Nothing in the way, so only the fingers count.
  await page.evaluate(() => { const { track } = window.debug.race.state; track.obstacles.length = 0; track.pieces.forEach((p) => { p.bendX = p.bendY = 0; }); });
  const [a, b, gas] = [{ ...(await client(-40, 420)), id: 1 }, { ...(await client(120, 420)), id: 1 }, { ...(await mid('gas')), id: 2 }];
  await touch('touchStart', a);
  await touch('touchMove', b);
  // The light goes exactly as far as the finger.
  await until(simple ? '(s) => s.level === "simple" && Math.abs(s.run.x * window.debug.raceReach() - 160) < 6' : '(s) => s.steer.x > 0.8 && s.run.x > 0.4');
  await touch('touchStart', b, gas);
  await until(simple ? '(s) => s.gas && s.aim.x > 0.5' : '(s) => s.gas && s.steer.x > 0.8');
  await touch('touchEnd');
  await until('(s) => !s.gas && s.steer.x === 0 && s.aim === null');
  await touch('touchStart', { ...(await mid('snare')), id: 1 });
  await touch('touchEnd');
  await until('(s) => s.run.snareAt > 0');
  await page.keyboard.down('ArrowUp');
  await until('(s) => s.steer.y === -1');
  await page.keyboard.up('ArrowUp');
  await page.click('#gear');
  const z = await page.evaluate(() => window.debug.race.state.run.z);
  await page.waitForTimeout(250);
  check((await page.evaluate(() => window.debug.race.state.run.z)) - z < 1.5, `${name}: race runs on behind the options`);
  await page.click('#options .close');
  await page.evaluate(() => { const s = window.debug.race.state; s.run.z = s.track.length - 5; });
  await until('(s) => s.phase === "party" && s.time > s.since + 1.4');
  const next = await mid('next');
  await touch('touchStart', next);
  await touch('touchEnd');
  await callIn(page, name);
  await page.waitForFunction(() => !window.debug.racing() && window.debug.belly.state.patient === 2, null, { timeout: 5000 });
  await toRace(page);
  await until('(s) => s.phase === "ready" && s.round === 2');
}

/** Two players on the same track, the second one with the ghost of the first. */
async function racePair() {
  const page = await open('racePair', undefined, '', async (p) => { await p.click('button[data-profession=race]'); await p.click('#pair'); await p.fill('.one input', 'Mia'); await p.click('#go'); });
  const until = (test) => page.waitForFunction(`(${test})(window.debug.race.state)`, null, { timeout: 9000 });
  await toRace(page);
  for (const player of [0, 1]) {
    await until(`(s) => s.phase === "call" && s.player === ${player} && s.time > s.since + 0.9`);
    check(!(await page.isVisible('#gear')), 'racePair: gear in front of the call');
    await page.touchscreen.tap(590, 400);
    await until('(s) => s.phase === "drive" && s.run.time > 0.4');
    if (player === 0) await page.evaluate(() => { const s = window.debug.race.state; s.run.z = s.track.length - 5; });
  }
  await until('(s) => s.ghost.length > 3 && s.results.length === 1');
}

async function main() {
  const page = await open('main');
  await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 5000 });
  await page.evaluate(() => document.exitFullscreen());
  await page.waitForFunction(() => document.fullscreenElement === null);
  await page.click('#gear');
  check(await page.getAttribute('.screen [role=switch]', 'aria-checked') === 'false', 'switch does not notice that the whole screen was left');
  await page.click('.screen [role=switch]');
  await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 5000 });
  await page.click('.screen [role=switch]');
  await page.waitForFunction(() => document.fullscreenElement === null, null, { timeout: 5000 });
  await page.click('#options .close');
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

// Every test stands alone. PART=2/4 runs every fourth one, so several browsers can share the work.
const tests = [
  () => main(),
  () => salon('salon', 1180, 820),
  () => salon('salonPhone', 844, 390),
  () => salonPair(),
  () => race('race', 1180, 820),
  () => race('racePhone', 844, 390),
  () => race('simpleRace', 1180, 820),
  () => racePair(),
  () => sizes('salon'),
  () => sizes('race'),
  () => sizes('trauma'),
  () => titles(),
  () => gameName(),
  () => clinic('remembers', 'trauma', 844, 390, '&seed=6', 'fracture', remembered),
  () => clinic('trauma', 'trauma', 1180, 820, '&seed=5'),
  () => clinic('neuro', 'neuro', 1180, 820, '&seed=5', 'eeg,reflex', recall),
  () => clinic('neuroPhone', 'neuro', 844, 390, '&seed=6', 'rope,feel', recall),
  () => clinic('neuroSmall', 'neuro', 667, 375, '&seed=7', 'speech,faces', recall),
  () => clinic('aimNeuro', 'neuro', 844, 390, '&seed=8', 'reflex,rope', recall, false, true),
  () => sizes('neuro'),
  () => changes(),
  () => clinic('blood', 'trauma', 1180, 820, '&seed=5', 'blood,ecg'),
  () => clinic('bloodPhone', 'trauma', 844, 390, '&seed=4', 'blood,sonar'),
  () => clinic('examsPhone', 'trauma', 667, 375, '&seed=8', 'pressure,oxygen'),
  () => clinic('exams', 'trauma', 1180, 820, '&seed=9', 'ct,sonar,pressure'),
  () => clinic('aimBlood', 'trauma', 844, 390, '&seed=6', 'blood', undefined, false, true),
  () => ride(1180, 820),
  () => ride(844, 390, true),
  () => puzzleLink(),
  () => shareLinks(1180, 820, false),
  () => shareLinks(667, 375, true),
  () => raceFromStart(1180, 820),
  () => raceFromStart(667, 375),
  () => rideAlone('Krankenwagen', 667, 375),
  () => rideAlone('Rettungsboot', 844, 390),
  () => rideAlone('Rettungshubschrauber', 1180, 820),
  () => rideAlone('Rettungsschlitten', 667, 375),
  () => rideAlone('Rettungsraumschiff', 844, 390),
  () => labGame('Zellen zählen', 844, 390),
  () => labGame('Farben mischen', 1180, 820),
  () => labGame('Klumpen-Party', 667, 375),
  () => labGame('Zellen-Safari', 844, 390),
  () => labGame('Flickennetz', 667, 375),
  () => labGame('Filter-Station', 844, 390),
  () => labGame('Zappel-Angeln', 667, 375),
  () => labGame('Zappel-Angeln', 1180, 820),
  () => clinic('vessel', 'trauma', 844, 390, '&seed=5', 'vessel'),
  () => clinic('spine', 'neuro', 667, 375, '&seed=6', 'spine', recall),
  () => clinic('labTable', 'trauma', 1180, 820, '&seed=3', 'lipid'),
  () => clinic('labSugar', 'trauma', 667, 375, '&seed=4', 'sugar'),
  () => clinic('labStrips', 'trauma', 844, 390, '&seed=5', 'strips'),
  () => clinic('labSinking', 'trauma', 844, 390, '&seed=6', 'sinking'),
  () => clinic('surf', 'ent', 844, 390, '&seed=8', 'surf', mine),
  () => clinic('surfBig', 'ent', 1180, 820, '&seed=5', 'surf', mine),
  () => clinic('gold', 'ent', 1180, 820, '&seed=8', 'gold', mine),
  () => clinic('goldPhone', 'ent', 667, 375, '&seed=9', 'gold', mine),
  () => clinic('entChecks', 'ent', 1180, 820, '&seed=8', 'fever,taste,swabbing', mine),
  () => clinic('entChecksPhone', 'ent', 667, 375, '&seed=9', 'tympano,beeps', mine),
  () => clinic('stereo', 'optics', 844, 390, '&seed=8', 'stereo', hunt),
  () => clinic('field', 'optics', 667, 375, '&seed=9', 'field', hunt),
  () => clinic('skinChecks', 'skin', 844, 390, '&seed=8', 'allergy,hairlens', parade),
  () => gamesFromList(['Bissprobe'], 844, 390, { level: 'tricky' }),
  () => gamesFromList(['Bissprobe'], 1180, 820, { level: 'simple', handOffset: 'left' }),
  () => clinic('checkup', 'checkup', 1180, 820, '&seed=1'),
  () => clinic('checkupPhone', 'checkup', 667, 375, '&seed=24'),
  () => breath(844, 390),
  () => breath(1180, 820),
  () => clinic('mri', 'neuro', 844, 390, '&seed=5', 'mri', recall),
  () => clinic('lungs', 'trauma', 844, 390, '&seed=5', 'lungs'),
  () => clinic('candles', 'trauma', 667, 375, '&seed=6', 'candles'),
  () => clinic('print', 'trauma', 1180, 820, '&seed=7', 'print'),
  () => clinic('traumaPhone', 'trauma', 844, 390, '&seed=6', 'fracture'),
  () => clinicPair('trauma'),
  () => faint(),
  () => clinic('ent', 'ent', 1180, 820, '&seed=8', 'drum', mine),
  () => clinic('entMore', 'ent', 1180, 820, '&seed=8', 'snot,voice', mine),
  () => clinic('skin', 'skin', 1180, 820, '&seed=8', 'pimple,wart', parade),
  () => clinic('skinPhone', 'skin', 844, 390, '&seed=9', 'mole,sun', parade),
  () => sizes('skin'),
  () => clinic('optics', 'optics', 1180, 820, '&seed=8', 'chart,build', hunt),
  () => clinic('opticsPhone', 'optics', 844, 390, '&seed=9', 'fundus,bent', hunt),
  () => sizes('optics'),
  () => clinic('beauty', 'beauty', 1180, 820, '&seed=8', 'lift,armpits', chase),
  () => clinic('beautyFace', 'beauty', 1180, 820, '&seed=3', 'nose,brows,scar', chase),
  () => clinic('beautyPhone', 'beauty', 844, 390, '&seed=9', 'original,ears', chase),
  () => clinic('fingerBeauty', 'beauty', 844, 390, '&seed=4', 'slipped,chin,legs', chase, true),
  () => clinic('aimBeauty', 'beauty', 1180, 820, '&seed=5', 'grimace,monobrow', chase, false, true),
  () => sizes('beauty'),
  () => bodyPump(1180, 820),
  () => bodyPump(844, 390),
  () => beautyGame('lips', 1180, 820),
  () => beautyGame('lips', 844, 390),
  () => beautyGame('belt', 1180, 820),
  () => beautyGame('belt', 844, 390),
  () => beautyGame('cut', 1180, 820),
  () => beautyGame('cut', 844, 390),
  () => beautyGame('rubber', 1180, 820),
  () => beautyGame('rubber', 844, 390),
  () => drawn('drawnTorch', 'colour', 1, 'easy'),
  () => drawn('drawnDrops', 'fundus', 0, 'tricky'),
  () => home('optics', 1180, 820),
  () => home('dentist', 667, 375),
  () => leafThrough(0, 10),
  () => leafThrough(1, 10),
  () => leafThrough(2, 10),
  () => leafThrough(3, 10),
  () => leafThrough(4, 10),
  () => leafThrough(5, 10),
  () => leafThrough(6, 10),
  () => leafThrough(7, 10),
  () => leafThrough(8, 10),
  () => leafThrough(9, 10),
  () => puzzleTicks(1180, 820),
  () => puzzleTicks(667, 375),
  () => lobby(1180, 820),
  () => hospital(1180, 820),
  () => hospital(844, 390, ['Mia', 'Ben']),
  () => hospital(667, 375),
  () => lobby(844, 390),
  () => homePhotos(),
  () => steadyHelp('dentist'),
  () => steadyHelp('salon'),
  () => steadyHelp('race'),
  () => steadyHelp('optics'),
  () => sliderWithTool(),
  () => clinic('entPhone', 'ent', 844, 390, '&seed=9', 'hearing,bug', mine),
  () => sizes('ent'),
  () => clinic('traumaUrgent', 'trauma', 667, 375, '&seed=7', 'cpr'),
  () => belly('belly', 1180, 820, 3),
  () => belly('bellyPhone', 844, 390, 4),
  () => treatment(),
  () => lollipop(),
  () => pair(),
  () => sounds(),
  () => finish(),
  () => rotation(),
  () => sign(),
  () => shelf(),
  () => panels(),
  () => handOffset(),
  () => levels(1180, 820, {}),
  () => levels(844, 390, { handOffset: 'left', trigger: true }),
  () => simpleSalon(),
  () => clinic('simpleSkin', 'skin', 1180, 820, '&seed=8', 'pimple,wart', parade),
  () => belly('simpleBelly', 1180, 820, 5),
  () => clinic('simpleTrauma', 'trauma', 844, 390, '&seed=6', 'fracture,cut'),
  () => littleGame('crooked', 1180, 820, {}),
  () => littleGame('crooked', 844, 390, { handOffset: 'left', level: 'tricky' }),
  () => littleGame('missing', 1180, 820, { trigger: true, level: 'simple' }),
  () => littleGame('missing', 844, 390, { level: 'tricky' }),
  () => gamesFromList(['Essensrest', 'Möhre', 'Gräte'], 1180, 820, {}),
  () => gamesFromList(['Zahn ziehen', 'Holzzahn', 'Wackelzahn'], 1180, 820, { handOffset: 'left' }),
  () => gamesFromList(['Passende', 'Ersatzzahn', 'Eckzahn'], 844, 390, { trigger: true }),
  () => gamesFromList(['Zange', 'Essensrest'], 844, 390, { level: 'tricky' }),
  () => gamesFromList(['Alle Zähne putzen'], 844, 390, { handOffset: 'left' }),
  () => gamesFromList(['Alle Zähne bleichen'], 1180, 820, { trigger: true }),
  () => gamesFromList(['Eiszapfen'], 844, 390, { level: 'tricky' }),
  () => gamesFromList(['Zahn trocken', 'Zahnstumpf', 'Keim-Strudel'], 1180, 820, {}),
  () => gamesFromList(['Keim-Strudel', 'Zahn trocken'], 844, 390, { level: 'tricky', handOffset: 'left' }),
  () => gamesFromList(['Zahnstumpf', 'Keim-Strudel'], 667, 375, { level: 'simple', trigger: true }),
  () => gamesFromList(['Wackelzahn', 'Zange', 'Passende', 'Zahn ziehen'], 667, 375, { level: 'simple' }),
  () => toothMirror(1180, 820, {}),
  () => toothMirror(844, 390, { level: 'simple', trigger: true }),
  () => toothMirror(667, 375, { level: 'tricky', handOffset: 'left' }),
  () => aiming('salon', 1180, 820),
  () => belly('aimBelly', 1180, 820, 3, true),
  () => clinic('aimTrauma', 'trauma', 1180, 820, '&seed=6', 'fracture,cut', undefined, false, true),
  () => clinic('aimSkin', 'skin', 844, 390, '&seed=8', 'pimple,wart', parade, false, true),
  () => clinic('aimOptics', 'optics', 1180, 820, '&seed=9', 'fundus,bent', hunt, false, true),
  () => aiming('salon', 844, 390),
  () => aiming('ent', 1180, 820),
  () => aiming('race', 844, 390),
  () => aiming('dentist', 1180, 820),
  () => aiming('dentist', 844, 390),
  () => clinic('fingerSkin', 'skin', 1180, 820, '&seed=8', 'pimple,wart', parade, true),
  () => clinic('fingerTrauma', 'trauma', 844, 390, '&seed=6', 'fracture', undefined, true),
  () => reach(),
  () => greetings(),
  () => techniques(),
  () => assistant(),
  () => germs(),
  () => album(),
  () => collection(),
  () => withoutNet(),
  () => freshLoad(),
  () => noStorage(),
  () => fruit(),
  () => voice(),
  () => lateVoice(),
  () => onlineVoice(),
  () => denied(),
  () => missing(),
];
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number);
/** Whatever takes longest is handed out first, always to the part with the least to do. */
const share = () => {
  // ONLY=mine runs every test that mentions it.
  if (process.env.ONLY) return tests.filter((run) => process.env.ONLY.split('|').some((word) => String(run).includes(word)));
  const weight = (run) => { const name = String(run); return /clinic\(|belly\(/.test(name) ? 12 : /leafThrough|gamesFromList|techniques|race|shelf|sizes|salon/.test(name) ? 8 : 4; };
  const loads = Array.from({ length: parts }, () => ({ sum: 0, runs: [] }));
  for (const run of [...tests].sort((a, b) => weight(b) - weight(a))) { const least = loads.reduce((a, b) => (b.sum < a.sum ? b : a)); least.sum += weight(run); least.runs.push(run); }
  return loads[part - 1].runs;
};
/** Only a few pages at a time: too many at once keep each other from even starting. Whoever is done makes room. */
const waiting = share();
const results = [];
await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 3) }, async () => {
  for (let run = waiting.shift(); run; run = waiting.shift()) {
    const from = Date.now();
    const contexts = [];
    const [result] = await Promise.allSettled([opened.run(contexts, run)]);
    await Promise.allSettled(contexts.map((c) => c.close()));
    results.push(result);
    if (process.env.TIMES) console.log(((Date.now() - from) / 1000).toFixed(1), result.status, String(run).slice(6));
  }
}));
for (const r of results) if (r.status === 'rejected') errors.push(r.reason?.stack ?? String(r.reason));
await browser.close();
await server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`smoke ok ${part}/${parts}`);
