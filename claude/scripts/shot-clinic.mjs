// Dev helper: node scripts/shot-clinic.mjs <outDir> <profession> <case,case,...> [WIDTHxHEIGHT] – every step of every case as a picture, plus overview, party and title.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, profession, cases, size = '1180x820'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function shoot(id, n) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.error(id, String(e)));
  page.on('console', (m) => m.type() === 'error' && console.error(id, m.text()));
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=${n + 3}${id === 'all' ? '' : `&cases=${id}`}`);
  await page.waitForSelector('html[data-ready=true]');
  await page.click(`[data-profession=${profession}]`);
  const snap = (name) => page.screenshot({ path: `${out}/${id}-${width}-${name}.png` });
  if (n === 0) await snap('0-titel');
  await page.click('#start');
  await page.waitForTimeout(1000);
  if (n === 0) await snap('1-ankunft');
  // Half way through every step, with the right tool on the right place.
  const go = (half) => page.evaluate((stop) => {
    const { clinic } = window.debug;
    const hint = clinic.next();
    if (!hint) return -1;
    if (hint.kind === 'enter') { clinic.dispatch({ type: 'enter', zone: hint.zone }); return 0; }
    const { move } = hint;
    const c = clinic.current;
    if (!move.tool) clinic.dispatch({ type: 'returnTool' });
    if (move.tool && clinic.state.tool.active !== move.tool) clinic.dispatch({ type: 'takeTool', tool: move.tool });
    const at = clinic.next().at;
    if (stop) {
      c.parts.forEach((_, i) => { if (i < c.parts.length / 2 && c.parts.length > 1) c.parts[i] = 1; else if (['turn', 'beat', 'rub', 'hold'].includes(move.way)) c.parts[i] = 0.5; });
      if (move.way === 'fit') c.pieces.forEach((p, i) => { if (c.parts[i] === 1) Object.assign(p, move.to[i]); });
      if (move.way !== 'choose' && move.way !== 'guess') clinic.dispatch({ type: 'pointer', ...clinic.next().at, down: true });
      if (move.way === 'press') c.value = 0.4;
      if (move.way === 'choose') clinic.dispatch({ type: 'pointer', x: 0, y: 60, down: false });
    } else { clinic.dispatch({ type: 'pointer', ...at, down: false }); c.parts.fill(1); c.parts[c.parts.length - 1] = 0.999; if (move.way === 'choose') { c.parts[0] = 0; clinic.dispatch({ type: 'pointer', ...move.at[1], down: true }); clinic.dispatch({ type: 'pointer', ...move.at[1], down: false }); } else { c.parts.fill(1); c.step++; if (c.step >= clinic.plan.ailments[c.id].moves.length) { c.step--; c.parts = [0]; c.parts[0] = 1; c.solved = true; } else clinic.begin(c); } }
    return c.step + 1;
  }, half);
  await page.evaluate(() => { const { clinic } = window.debug; const hint = clinic.next(); if (hint?.kind === 'enter') clinic.dispatch({ type: 'enter', zone: hint.zone }); });
  await page.waitForFunction(() => window.debug.clinic.state.phase !== 'alarm');
  await page.waitForTimeout(400);
  for (let i = 0; i < 9; i++) {
    const step = await go(true);
    if (step < 0) break;
    await page.waitForTimeout(id === 'all' ? 100 : 350);
    if (id !== 'all') await snap(`s${step}`);
    await go(false);
  }
  await page.waitForTimeout(500);
  if (id !== 'all') await snap('t-geheilt');
  if (n === 0) { await page.evaluate(() => { const { clinic } = window.debug; clinic.state.cases.forEach((c) => { c.solved = true; }); clinic.state.phase = 'near'; clinic.state.leaveAt = clinic.state.time; }); await page.waitForTimeout(1800); await snap('z-party'); }
  await page.close();
}
await Promise.all(cases.split(',').map(shoot));
await browser.close();
await server.close();
