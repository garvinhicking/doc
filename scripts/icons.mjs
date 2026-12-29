// Paints the app icons from the lettering of the start page into public/. Run once after changing it.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { MOTIFS } = await server.ssrLoadModule('/src/app/logo.ts');
// The S of "Sloppy" as a cheerful bowel, with a doctor's cap on.
const letter = MOTIFS.race.draw(0);
const cap = '<g transform="translate(66 6) rotate(9)"><path d="M-27 10C-34 -8 -30 -24 -16 -22C-10 -32 10 -32 16 -22C30 -24 34 -8 27 10Q0 17 -27 10Z" fill="#fff" stroke="#1d1033" stroke-width="6" stroke-linejoin="round"/><path d="M0 6C-16 -4 -12 -18 -5 -17Q-1 -17 0 -12Q1 -17 5 -17C12 -18 16 -4 0 6Z" fill="#ff3d8b" stroke="#1d1033" stroke-width="2.5" stroke-linejoin="round"/></g>';
mkdirSync('public', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [180, 192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:repeating-conic-gradient(#7b3ff2 0 12deg,#8f58ff 12deg 24deg)}svg{height:70vh;overflow:visible;filter:drop-shadow(1.4vh 1.8vh 0 #ff3d8b)}</style><svg viewBox="-6 -30 112 176">${letter}${cap}</svg>`);
  await page.screenshot({ path: `public/icon-${size}.png` });
}
await browser.close();
await server.close();
