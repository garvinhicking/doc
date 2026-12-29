import { readFileSync } from 'node:fs';
import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { readObstacle, readObstacles } from '../../scripts/obstacles';
import { BARRIERS, LANE_Y, RIDES } from '../../src/core/ride';
import { BARRIER_ART, BARRIER_NAMES, addedTo, figureOf } from '../../src/render/ride-barriers';

describe.each(RIDES)('obstacles for the %s', (kind) => {
  it.each(BARRIERS[kind])('%s has a name and a picture that fits its lane', (id) => {
    const g = new Graphics();
    BARRIER_ART[id](g);
    const { minX, maxX, minY, maxY } = g.context.bounds;
    expect(BARRIER_NAMES[id].length).toBeGreaterThan(3);
    // Not much wider than what counts as a bump, and it stands on the ground.
    expect(maxX - minX).toBeGreaterThan(90);
    expect(maxX - minX).toBeLessThan(260);
    expect(maxY).toBeGreaterThan(-32);
    expect(maxY).toBeLessThan(35);
    expect(minY).toBeGreaterThan(-240);
  });
  it('lanes go from back to front', () => { const [a, b, c] = LANE_Y[kind]; expect(a < b && b < c).toBe(true); });
});

describe('obstacles from folders', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"><path d="M0 0h400v200z"/></svg>';
  const read = (meta: unknown, picture = svg, id = 'gurke') => readObstacle(id, { 'bild.svg': picture, 'meta.json': typeof meta === 'string' ? meta : JSON.stringify(meta) });
  it('those in the project are all in the space ride and nowhere else', () => {
    const ids = readObstacles('plugins/space').map((o) => o.id);
    expect(ids).toEqual(expect.arrayContaining(['donut', 'moon', 'satellite']));
    expect(addedTo('spaceship')).toEqual(ids);
    expect(addedTo('boat')).toEqual([]);
    // The template can be copied as it is.
    expect(ids).not.toContain('_vorlage');
    const of = (file: string): string => readFileSync(`plugins/space/_vorlage/${file}`, 'utf8');
    expect(readObstacle('gurke', { 'figure.svg': of('figure.svg'), 'meta.json': of('meta.json') }).name).toBe('die Weltraum-Gurke');
    for (const id of ids) expect(figureOf(id, 'spaceship').name.length).toBeGreaterThan(3);
  });
  it('any size of picture is made to fit, or as wide as wanted', () => {
    expect(read({ name: 'die Gurke' })).toMatchObject({ id: 'gurke', name: 'die Gurke', still: false, box: [0, 0, 400, 200], scale: 0.45 });
    expect(read({ name: 'die Gurke', width: 200, still: true })).toMatchObject({ scale: 0.5, still: true });
    expect(read({ name: 'x' }, `<?xml version="1.0"?>\n<!-- <text> -->${svg.replace('0 0 400', '-5,-5.5,400')}`).box).toEqual([-5, -5.5, 400, 200]);
  });
  it('tells simple shapes from those only a browser can draw', () => {
    expect(read({ name: 'x' }).rich).toBe(false);
    for (const more of ['<text>a</text>', '<g transform="scale(2)"/>', '<style>a{fill:url( #b)}</style>', '<rect fill="url(#a)"/><pattern id="a"/>']) expect(read({ name: 'x' }, svg.replace('<path', `${more}<path`)).rich).toBe(true);
  });
  it.each([
    ['kein gültiges JSON', '{'], ['„name“ fehlt', {}], ['kennt „farbe“ nicht', { name: 'x', farbe: 1 }], ['„width“', { name: 'x', width: 900 }], ['„still“', { name: 'x', still: 1 }],
    ['„script“', { name: 'x' }, svg.replace('<path', '<script>a</script><path')], ['„onload“', { name: 'x' }, svg.replace('<path', '<path onload="a()"')], ['xmlns', { name: 'x' }, '<svg viewBox="0 0 9 9"></svg>'], ['„script“', { name: 'x' }, svg.replace('<path', '<svg:script/><path')], ['Verweise', { name: 'x' }, svg.replace('<path', '<style>a{fill:u\\72l(x)}</style><path')], ['Verweise', { name: 'x' }, svg.replace('<path', '<use href="https://a.b/c"/><path')], ['viewBox', { name: 'x' }, '<svg xmlns="http://www.w3.org/2000/svg"></svg>'],
    ['kein <svg>', { name: 'x' }, 'hallo'], ['hoch, erlaubt', { name: 'x', width: 200 }, svg.replace('400 200', '100 200')], ['Ordnername', { name: 'x' }, svg, 'Meine Gurke'],
  ] as [string, unknown, string?, string?][])('says what is wrong: %s', (message, meta, picture, id) => expect(() => read(meta, picture, id)).toThrow(message));
  it('wants exactly one picture and the file beside it', () => {
    expect(() => readObstacle('a', { 'meta.json': '{}' })).toThrow('Genau eine SVG-Datei');
    expect(() => readObstacle('a', { 'a.svg': svg })).toThrow('meta.json fehlt');
  });
});
