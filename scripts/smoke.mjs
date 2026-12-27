// Plays the built game in a real browser and fails on any console error.
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = server.resolvedUrls.local[0] + '?seed=1';
const errors = [];
const check = (ok, text) => ok || errors.push(text);

async function open(name, init) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  if (init) await page.addInitScript(init);
  await page.goto(url);
  await page.waitForSelector('html[data-ready=true]', { timeout: 20000 });
  await page.click('#start');
  await page.waitForSelector('#title', { state: 'hidden', timeout: 5000 });
  return page;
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

const results = await Promise.allSettled([main(), denied(), missing()]);
for (const r of results) if (r.status === 'rejected') errors.push(String(r.reason));
await browser.close();
await server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('smoke ok');
