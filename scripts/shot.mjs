// Dev helper: node scripts/shot.mjs <outDir> [seed] – screenshots of the built game.
import { chromium } from 'playwright';
import { preview } from 'vite';
const [out, seed = '1'] = process.argv.slice(2);
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
await page.goto(`${server.resolvedUrls.local[0]}?seed=${seed}`);
await page.waitForSelector('html[data-ready=true]');
await page.screenshot({ path: `${out}/title.png` });
await browser.close();
await server.close();
