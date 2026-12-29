import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** One folder in plugins/space, checked and ready for the game. */
export interface SpaceObstacle { id: string; name: string; still: boolean; svg: string; /** Too rich for simple shapes, so the browser draws it. */ rich: boolean; /** Left, top, width and height of the picture. */ box: [number, number, number, number]; /** Size in the game. */ scale: number }

const FIT = { w: 180, h: 170 };
const WIDTH = { min: 90, max: 260 };
const HEIGHT = 240;
const KEYS = ['name', 'width', 'still'];
/** What the drawing library would leave out without a word. */
const RICH = /<(text|use|filter|mask|clipPath|style|symbol|pattern|linearGradient|radialGradient|animate\w*)\b|\s(transform|class)\s*=/i;
/** What has no business in a picture. */
const FORBIDDEN = /<(?:[\w-]+:)?(script|foreignObject|image|iframe)\b|\s(on[a-z]+)\s*=/i;

/** Throws with everything one needs to know to mend it. */
export function readObstacle(id: string, files: Readonly<Record<string, string>>): SpaceObstacle {
  const bad = (what: string): never => { throw new Error(`plugins/space/${id}: ${what}`); };
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) bad('Der Ordnername darf nur Kleinbuchstaben, Ziffern und Bindestriche haben.');
  const pictures = Object.keys(files).filter((f) => f.toLowerCase().endsWith('.svg'));
  if (pictures.length !== 1) bad(`Genau eine SVG-Datei gehört hinein, gefunden: ${pictures.length}.`);
  if (files['meta.json'] === undefined) bad('meta.json fehlt.');
  let meta: Record<string, unknown> = {};
  try { meta = JSON.parse(files['meta.json']!) as Record<string, unknown>; } catch (error) { bad(`meta.json ist kein gültiges JSON (${(error as Error).message}).`); }
  if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) bad('meta.json muss ein Objekt { … } sein.');
  const odd = Object.keys(meta).filter((key) => !KEYS.includes(key));
  if (odd.length) bad(`meta.json kennt „${odd.join('“, „')}“ nicht. Möglich sind: ${KEYS.join(', ')}.`);
  const { name, width, still = false } = meta;
  if (typeof name !== 'string' || !name.trim() || name.length > 45) bad('„name“ fehlt oder ist länger als 45 Zeichen.');
  if (typeof still !== 'boolean') bad('„still“ muss true oder false sein.');
  if (width !== undefined && !(typeof width === 'number' && width >= WIDTH.min && width <= WIDTH.max)) bad(`„width“ muss zwischen ${WIDTH.min} und ${WIDTH.max} liegen.`);
  // Without comments and whatever stands in front of the picture
  const svg = files[pictures[0]!]!.replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?(?=<svg[\s>])/i, '').trim();
  if (!/^<svg[\s>]/i.test(svg)) bad(`${pictures[0]} enthält kein <svg>.`);
  if (!/^<svg\b[^>]*\sxmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(svg)) bad(`${pictures[0]}: In <svg> fehlt xmlns="http://www.w3.org/2000/svg".`);
  const forbidden = FORBIDDEN.exec(svg);
  if (forbidden) bad(`${pictures[0]}: „${forbidden[1] ?? forbidden[2]}“ ist nicht erlaubt. Bitte entfernen.`);
  if (/(?:href|src)\s*=\s*["'](?!#)|url\((?!\s*["']?#)|@import|image-set|\\/i.test(svg)) bad(`${pictures[0]}: Verweise auf andere Dateien oder Adressen sind nicht erlaubt.`);
  const box = (/\sviewBox\s*=\s*["']([^"']+)["']/i.exec(svg)?.[1] ?? '').trim().split(/[\s,]+/).map(Number);
  if (box.length !== 4 || !box.every(Number.isFinite) || box[2]! <= 0 || box[3]! <= 0) bad(`${pictures[0]}: Die viewBox fehlt oder ist unvollständig.`);
  const [, , w, h] = box as SpaceObstacle['box'];
  const scale = typeof width === 'number' ? width / w : Math.min(FIT.w / w, FIT.h / h);
  if (h * scale > HEIGHT) bad(`Das Bild wird ${Math.round(h * scale)} hoch, erlaubt sind ${HEIGHT}. Bitte „width“ verkleinern oder weglassen.`);
  return { id, name: (name as string).trim(), still: still as boolean, svg, rich: RICH.test(svg), box: box as SpaceObstacle['box'], scale };
}

/** All folders, in the order of their names. Those with _ in front are not ready yet. */
export function readObstacles(folder: string): SpaceObstacle[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !/^[_.]/.test(d.name))
    .map((d) => d.name).sort()
    .map((id) => readObstacle(id, Object.fromEntries(readdirSync(join(folder, id), { withFileTypes: true }).filter((f) => f.isFile() && /\.(svg|json)$/i.test(f.name)).map((f) => [f.name, readFileSync(join(folder, id, f.name), 'utf8')]))));
}

const NAME = 'virtual:space-obstacles';
/** Puts the folders in plugins/space into the game; a mistake in one of them stops the build. */
export function spaceObstacles(folder = 'plugins/space'): Plugin {
  let root = resolve(folder);
  return {
    name: 'space-obstacles',
    configResolved(config) { root = resolve(config.root, folder); },
    resolveId: (id) => (id === NAME ? `\0${NAME}` : undefined),
    load(id) {
      if (id !== `\0${NAME}`) return undefined;
      return `export default ${JSON.stringify(readObstacles(root))};`;
    },
    configureServer(server) {
      server.watcher.add(root);
      server.watcher.on('all', (_, file) => {
        if (!resolve(file).startsWith(root)) return;
        const module = server.moduleGraph.getModuleById(`\0${NAME}`);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
