// Paints the app icons from the mascot of the start page into public/. Run once after changing it.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const tooth = /<svg viewBox="0 0 240 260"[\s\S]*?<\/svg>/.exec(readFileSync('index.html', 'utf8'))[0];
mkdirSync('public', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [180, 192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:repeating-conic-gradient(#7b3ff2 0 12deg,#8f58ff 12deg 24deg)}svg{height:66vh}.ink{fill:#1d1033}</style>${tooth}`);
  await page.screenshot({ path: `public/icon-${size}.png` });
}
await browser.close();
