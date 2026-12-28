// Dev helper: node scripts/shot-now.mjs <out.png> <WIDTHxHEIGHT> <query> <profession|-> [js to run on the page] – one picture of one moment.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, size, query, profession, js] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.error(String(e)));
await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
await page.goto(`${server.resolvedUrls.local[0]}?debug&${query}`);
await page.waitForSelector('html[data-ready=true]');
if (profession !== '-') await page.click(`[data-profession=${profession}]`);
if (js) { await page.click('#start'); await page.waitForTimeout(900); await page.evaluate(js); await page.waitForTimeout(600); }
await page.screenshot({ path: out });
await browser.close();
await server.close();
