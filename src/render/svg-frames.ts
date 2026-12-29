import { Texture } from 'pixi.js';

/** Pictures of one movement, and how many are shown in a second. */
export const FRAMES = 8;
export const FRAME_RATE = 7;

/** Splits at commas that are not inside brackets. */
const parts = (list: string): string[] => list.split(/,(?![^(]*\))/);
/** The picture as it looks `t` seconds after its own animation began, standing still. */
export function frozenAt(svg: string, t: number): string {
  return svg.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, open: string, css: string, close: string) => open + css.replace(/\banimation\s*:\s*([^;}]+)/g, (__, value: string) => {
    const important = /!important/.test(value) ? ' !important' : '';
    return `animation: ${parts(value.replace('!important', '')).map((one) => {
      // The first time is how long it lasts, the second one the delay.
      let seen = 0;
      let delay = 0;
      const rest = one.trim().replace(/(^|\s)(-?[\d.]+)(ms|s)(?=\s|$)/g, (all, _gap, n: string, unit: string) => {
        if (seen++ !== 1) return all;
        delay = Number(n) / (unit === 'ms' ? 1000 : 1);
        return '';
      });
      return `${rest} ${(delay - t).toFixed(3)}s paused`;
    }).join(', ')}${important}`;
  }) + close);
}
export const isAnimated = (svg: string): boolean => [...svg.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].some(([, css]) => /\banimation\s*:/.test(css!));
/** The root gets exactly this size in pixels; some browsers draw nothing without one. */
export const sized = (svg: string, w: number, h: number): string => svg.replace(/<svg\b[^>]*>/i, (tag) => `${tag.replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '').replace(/\/?>$/, '')} width="${w}" height="${h}">`);

/** Lets the browser draw it, with everything it can do. */
async function paint(svg: string, w: number, h: number): Promise<Texture> {
  const url = URL.createObjectURL(new Blob([sized(svg, w, h)], { type: 'image/svg+xml' }));
  try {
    const image = new Image(w, h);
    // Not decode(): some browsers refuse that for pictures made of shapes.
    await new Promise<void>((done, failed) => { image.onload = () => done(); image.onerror = () => failed(new Error('cannot be drawn')); image.src = url; });
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    canvas.getContext('2d')!.drawImage(image, 0, 0, w, h);
    return Texture.from(canvas, true);
  } finally { URL.revokeObjectURL(url); }
}

interface Job { id: string; svg: string; w: number; h: number; frames: Texture[]; n: number }
/** Gives the memory back at once instead of some time later. */
const drop = (texture: Texture): void => {
  const canvas = texture.source.resource as HTMLCanvasElement;
  texture.destroy(true);
  canvas.width = canvas.height = 0;
};

/** Draws pictures one after the other: first one of everything, then those that make it move. */
export class SvgFrames {
  private readonly done = new Map<string, Texture[]>();
  private first: Job[] = [];
  private later: Job[] = [];
  private busy = false;
  /** Whatever was begun for an earlier ride is thrown away. */
  private round = 0;

  /** What is there already; the first picture is enough to begin with. */
  get(id: string): readonly Texture[] { return this.done.get(id) ?? []; }
  order(id: string, svg: string, w: number, h: number, still = false): void {
    if (this.done.has(id)) return;
    const frames: Texture[] = [];
    this.done.set(id, frames);
    const job = (n: number): Job => ({ id, svg, w, h, frames, n });
    this.first.push(job(0));
    if (!still && isAnimated(svg)) for (let n = 1; n < FRAMES; n++) this.later.push(job(n));
    if (!this.busy) void this.work();
  }
  private async work(): Promise<void> {
    this.busy = true;
    for (let job = this.first.shift() ?? this.later.shift(); job; job = this.first.shift() ?? this.later.shift()) {
      const { round } = this;
      const { id, svg, w, h, frames, n } = job;
      try {
        const texture = await paint(frozenAt(svg, n / FRAME_RATE), w, h);
        if (round === this.round) frames.push(texture); else drop(texture);
      } catch (error) {
        console.error(`plugins/space/${id}:`, error);
        this.later = this.later.filter((other) => other.id !== id);
      }
      // The game gets its turn in between.
      await new Promise((go) => setTimeout(go, 0));
    }
    this.busy = false;
  }
  clear(): void {
    this.round++;
    this.first = [];
    this.later = [];
    for (const frames of this.done.values()) for (const texture of frames) drop(texture);
    this.done.clear();
  }
}
/** Forwards and backwards, so there is no jump where it begins again. */
export const frameAt = (time: number, count: number): number => { if (count < 2) return 0; const n = Math.floor(time * FRAME_RATE) % (2 * count - 2); return n < count ? n : 2 * count - 2 - n; };
