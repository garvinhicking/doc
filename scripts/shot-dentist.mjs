// Dev helper: [SIZE=1180x820] node scripts/shot-dentist.mjs <outDir> [name...] – glowing tooth, list, drops, whirlpool and waiting room.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, ...only] = process.argv.slice(2);
const [width, height] = (process.env.SIZE ?? '1180x820').split('x').map(Number);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function open(level, query) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.error(String(e)));
  await page.addInitScript((l) => { Element.prototype.requestFullscreen = undefined; localStorage.setItem('wackelzahn.options', JSON.stringify({ level: l, fullscreen: false })); }, level);
  await page.goto(`${server.resolvedUrls.local[0]}?debug&${query}`);
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#start');
  const run = (js, arg) => page.evaluate(js, arg);
  // Time in the game jumps, so that slow drawing does not matter.
  page.waitForTimeout = (ms) => run((t) => window.debug.skip(t), ms);
  await page.waitForTimeout(900);
  const ready = () => run(() => { const g = window.debug.game; for (const lamp of [0, 1, 2]) { g.dispatch({ type: 'toggleLamp', lamp }); g.dispatch({ type: 'aimLamp', lamp, x: 0, y: 625 }); g.dispatch({ type: 'releaseLamp', lamp }); } g.dispatch({ type: 'wearBib' }); g.dispatch({ type: 'order', order: 'aah' }); for (let i = 0; i < 90; i++) g.tick(); });
  return { page, run, ready, snap: async (name) => { await page.screenshot({ path: `${out}/${name}.png` }); } };
}
const tests = {
  async glow() {
    const { page, run, ready, snap } = await open('simple', 'seed=3&problems=cavity,gums,plaque');
    await ready();
    await page.waitForTimeout(1200);
    // One tooth after the other: inner and outer ones, above and below.
    for (const tooth of [3, 0, 12, 15]) {
      await run((i) => { const { teeth } = window.debug.game.state; teeth.forEach((t, k) => { t.problem = k === i || k === (i + 5) % 16 ? 'plaque' : null; }); window.debug.game.dispatch({ type: 'choose', tooth: i }); }, tooth);
      for (const [name, at] of [['hell', 0.25], ['dunkel', 0.75]]) {
        await run((phase) => { const g = window.debug.game; while (Math.abs((g.state.time % 1) - phase) > 0.02) g.tick(); }, at);
        await page.waitForTimeout(40);
        await snap(`glow-${tooth}-${name}`);
      }
    }
  },
  async list() {
    const { page, run, ready, snap } = await open('simple', 'seed=3&problems=cavity,gums,plaque,coatedTongue');
    await ready();
    await page.waitForTimeout(1500);
    const at = await run(() => { const r = window.debug.layout().counter; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
    await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(500);
    await snap('list-vorher');
    const row = await run(() => { const r = window.debug.listRows().at(-2); return window.debug.toClient(r.x, r.y); });
    await page.mouse.click(row.x, row.y);
    await page.waitForTimeout(700);
    await snap('list-gewaehlt');
  },
  async games() {
    for (const [name, problem, step, level] of [['tropfen', 'cavity', 2, 'easy'], ['stumpf', 'broken', 0, 'tricky'], ['strudel', 'gums', 1, 'easy']]) {
      const { page, run, snap } = await open(level, 'seed=4');
      await run(([p, s, l]) => window.debug.game.dispatch({ type: 'practice', level: l, problem: p, step: s }), [problem, step, level]);
      await page.waitForTimeout(500);
      await snap(`${name}-1`);
      const follow = (seconds) => run((s) => {
        const { game, gameHint } = window.debug;
        window.finger ??= null;
        for (let i = 0; i < s * 120; i++) {
          const h = gameHint();
          if (!h) { game.tick(); continue; }
          const goal = h.to ?? h.at;
          if (h.lift) window.finger = null;
          else if (!window.finger) window.finger = { ...h.at };
          else { const d = Math.hypot(goal.x - window.finger.x, goal.y - window.finger.y); const k = d > 0 ? Math.min(1, 5 / d) : 1; window.finger = { x: window.finger.x + (goal.x - window.finger.x) * k, y: window.finger.y + (goal.y - window.finger.y) * k }; }
          const f = window.finger ?? h.at;
          game.dispatch({ type: 'pointer', x: f.x, y: f.y + 490, down: window.finger !== null });
          game.tick();
        }
      }, seconds);
      for (let i = 2; i < 5; i++) { await follow(name === 'strudel' ? 3 : 1.2); await page.waitForTimeout(30); await snap(`${name}-${i}`); }
      for (let i = 0; i < 400 && !(await run(() => window.debug.game.state.closeup === null || (window.debug.game.state.teeth[window.debug.game.state.closeup].game?.ending ?? 0) > 0)); i++) await follow(0.1);
      await page.waitForTimeout(60);
      await snap(`${name}-5`);
    }
  },
  async room() {
    const { page, run, snap } = await open('easy', 'seed=7');
    const end = async () => {
      await run(() => { const g = window.debug.game; const s = g.state; s.obstacle = null; s.phase = 'party'; s.partyAt = s.time; for (let i = 0; i < 420; i++) g.tick(); });
      await page.waitForTimeout(200);
      const at = await run(() => { const r = window.debug.layout().next; return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
      await page.mouse.click(at.x, at.y);
    };
    await end();
    await page.waitForTimeout(1800);
    await snap('room-1');
    const [, middle] = await run(() => window.debug.waiting().map(([x, y]) => window.debug.toClient(x, y)));
    await page.mouse.click(middle.x, middle.y);
    await page.waitForTimeout(1500);
    await end();
    await page.waitForTimeout(350);
    await snap('room-2-neu-kommt');
    await page.waitForTimeout(1800);
    await snap('room-3');
    const outAt = await run(() => { const r = window.debug.everybodyOut(); return window.debug.toClient(r.x + r.w / 2, r.y + r.h / 2); });
    await page.mouse.click(outAt.x, outAt.y);
    await page.waitForTimeout(450);
    await snap('room-4-raus');
    await page.waitForTimeout(3000);
    await snap('room-5');
  },
};
await Promise.all(Object.entries(tests).filter(([name]) => !only.length || only.includes(name)).map(([, run]) => run()));
await browser.close();
await server.close();
