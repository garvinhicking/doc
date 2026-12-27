import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../..');
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function readPngDimensions(filePath: string): {
  readonly width: number;
  readonly height: number;
  readonly colorType: number;
} {
  const buf = readFileSync(filePath);
  expect(buf.length).toBeGreaterThan(32);
  expect(buf.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
  expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf.readUInt8(25),
  };
}

describe('iOS Homescreen Icon & Web-App Metadata', () => {
  it('provides valid PNG icons with exact iOS/PWA dimensions (180x180, 192x192, 512x512)', () => {
    const apple = readPngDimensions(resolve(ROOT, 'public/apple-touch-icon.png'));
    expect(apple.width).toBe(180);
    expect(apple.height).toBe(180);

    const icon192 = readPngDimensions(resolve(ROOT, 'public/icon-192.png'));
    expect(icon192.width).toBe(192);
    expect(icon192.height).toBe(192);

    const icon512 = readPngDimensions(resolve(ROOT, 'public/icon-512.png'));
    expect(icon512.width).toBe(512);
    expect(icon512.height).toBe(512);
  });

  it('uses strictly relative paths in manifest.webmanifest and index.html (no leading slash)', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(ROOT, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      name: string;
      start_url: string;
      scope: string;
      display: string;
      icons: Array<{ src: string; sizes: string; type: string }>;
    };

    expect(manifest.name).toBe('Zahnarztspiel');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith('./')).toBe(true);
    }

    const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png"');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-title" content="Zahnarztspiel"');
    expect(html).toContain('rel="manifest" href="./manifest.webmanifest"');
    expect(html).toContain('rel="icon" type="image/svg+xml" href="./favicon.svg"');
    expect(html).not.toMatch(/href="\/(apple-touch-icon|icon-|favicon|manifest)/);
  });
});
