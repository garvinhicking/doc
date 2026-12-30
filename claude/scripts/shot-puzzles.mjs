// Dev helper: node scripts/shot-puzzles.mjs <outDir> <WIDTHxHEIGHT> <name,name,...> – every step of single puzzles from the list, also of doctors without a place on the start page.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, size, names] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const jobs = names.split(',');
await Promise.all([0, 1].map(async () => { for (let name = jobs.shift(); name; name = jobs.shift()) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.error(name, String(e)));
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  await page.goto(`${server.resolvedUrls.local[0]}?debug&seed=3`);
  await page.waitForSelector('html[data-ready=true]');
  await page.click('#open-puzzles');
  await page.click('#puzzlebar .more');
  await page.locator('#puzzles .rows button', { hasText: name }).last().click();
  await page.waitForTimeout(900);
  for (let step = 0; step < 6; step++) {
    const more = await page.evaluate((n) => {
      const { clinic } = window.debug;
      const c = clinic.state.cases[0];
      if (clinic.state.zone === null) clinic.dispatch({ type: 'enter', zone: c.zone });
      if (n >= clinic.plan.ailments[c.id].moves.length) return false;
      c.step = n;
      clinic.begin(c);
      const hint = clinic.next();
      if (hint?.move?.tool) clinic.dispatch({ type: 'takeTool', tool: hint.move.tool }); else clinic.dispatch({ type: 'returnTool' });
      if (c.parts.length > 1) for (let i = 0; i < c.parts.length / 2; i++) c.parts[i] = 1; else if (['tap', 'beat'].includes(hint?.move?.way)) c.parts[0] = 0.5;
      return true;
    }, step);
    if (!more) break;
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${out}/${name.replace(/\W+/g, '')}-${width}-${step + 1}.png` });
  }
  await page.evaluate(() => { const c = window.debug.clinic.state.cases[0]; c.solved = true; });
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${out}/${name.replace(/\W+/g, '')}-${width}-9.png` });
  await page.close();
} }));
await browser.close();
await server.close();
