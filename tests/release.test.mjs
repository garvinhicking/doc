import {existsSync, readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {describe, expect, it} from 'vitest'

describe('portable release artifacts', () => {
  it('configures Vite for relative asset URLs', () => {
    expect(readFileSync('vite.config.ts', 'utf8')).toContain("base: './'")
  })

  it('contains no root-relative asset references in a production build', () => {
    expect(existsSync('dist/index.html')).toBe(true)
    const html = readFileSync('dist/index.html', 'utf8')
    expect(html).not.toMatch(/(?:src|href)="\/assets\//)
    const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(match => match[1])
    expect(assets.length).toBeGreaterThanOrEqual(2)
    for (const asset of assets) expect(existsSync(resolve('dist', asset))).toBe(true)

    const cssAsset = assets.find(asset => asset.endsWith('.css'))
    expect(cssAsset).toBeDefined()
    const css = readFileSync(resolve('dist', cssAsset), 'utf8')
    const fonts = [...css.matchAll(/url\(([^)]+\.woff2)\)/g)].map(match => match[1].replace(/^['"]|['"]$/g, ''))
    expect(fonts.length).toBe(2)
    for (const font of fonts) expect(existsSync(resolve('dist/assets', font.replace('./assets/', '')))).toBe(true)
  })

  it('uses URL resolution in the standalone exporter', () => {
    const exporter = readFileSync('scripts/standalone.mjs', 'utf8')
    expect(exporter).toContain('new URL(asset, sourceUrl)')
    expect(exporter).toContain('new URL(cleanName, pathToFileURL(cssPath))')
    if (existsSync('dist/Zahnzirkus.html')) {
      const standalone = readFileSync('dist/Zahnzirkus.html', 'utf8')
      expect((standalone.match(/data:font\/woff2;base64,/g) ?? []).length).toBe(2)
    }
  })
})
