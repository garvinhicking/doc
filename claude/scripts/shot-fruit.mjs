// Pictures of everything that falls into the menu, and of one on its way. Needs a finished build.
import { chromium } from 'playwright';
import { preview } from 'vite';
const out = process.argv[2] ?? '/tmp';
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
await page.goto(server.resolvedUrls.local[0]);
await page.waitForSelector('.fruit', { timeout: 20000 });
for (let i = 0; i < 6; i++) { await page.waitForTimeout(350); await page.screenshot({ path: `${out}/fruit-${i}.png` }); }
await browser.close();
await server.close();
