import { Rng } from '../core/rng';
import type { Profession } from './professions';

/** The name of the game. "Sloppy" is drawn from thick strokes, so that hair, teeth and bandages sit where they belong. */
export const GAME_NAME = 'Doktor Sloppy';
const INK = '#1d1033';
const COLORS = ['#ff3d8b', '#ffd21f', '#19d3b0', '#57b8ff', '#ff8a1f', '#8fe06a'] as const;
/** Every letter stands in a box of 100 by 140. */
const LETTERS = [
  'M76 34C66 12 24 14 26 44C28 74 78 62 78 96C78 128 32 130 20 106',
  'M32 22L28 118L78 114',
  'M50 22C76 22 84 46 84 70C84 98 74 118 50 118C26 118 16 98 16 70C16 46 24 22 50 22Z',
  'M28 120L30 24C88 6 96 80 30 78',
  'M28 120L30 24C88 6 96 80 30 78',
  'M18 24L50 70M84 20L50 70L46 120',
] as const;
const STEP = 96;

const path = (d: string, stroke: string, width: number, fill = 'none'): string => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** A stroke with an outline. */
const line = (d: string, color: string, width: number): string => path(d, INK, width + 9) + path(d, color, width);
const shape = (d: string, fill: string, width = 5): string => path(d, INK, width, fill);
const dot = (x: number, y: number, r: number, fill: string, width = 5): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;

/** One thing from every doctor: where it fits, and what is drawn over the letter there. */
interface Motif { spots: readonly number[]; /** Letters that are taken as well. */ wide?: number; draw(letter: number): string }
export const MOTIFS: Record<Profession, Motif> = {
  // A mouth full of teeth, one of them missing
  dentist: { spots: [2], draw: () => shape('M50 36C68 36 70 52 70 70C70 92 64 104 50 104C36 104 30 92 30 70C30 52 32 36 50 36Z', '#7d1f4a')
    + shape('M35 46H48V62Q41 67 35 61ZM52 46H65V61Q58 67 52 62Z', '#fff', 4) + shape('M38 94V80Q44 75 50 80V95Z', '#fff', 4) },
  salon: { spots: [1, 2, 5], draw: (i) => {
    const tuft = (x: number, y: number): string => line(`M${x - 13} ${y}C${x - 28} ${y - 14} ${x - 26} ${y - 30} ${x - 14} ${y - 30}M${x - 3} ${y - 2}C${x - 10} ${y - 24} ${x + 2} ${y - 40} ${x + 10} ${y - 32}M${x + 10} ${y}C${x + 14} ${y - 20} ${x + 32} ${y - 24} ${x + 30} ${y - 10}`, '#a4551e', 8);
    return i === 5 ? tuft(18, 14) + tuft(84, 10) : i === 1 ? tuft(32, 12) : tuft(28, 26) + tuft(74, 24) + tuft(50, 12);
  } },
  // The S is a bowel anyway: pink bulges with creases, and it is happy about it.
  race: { spots: [0], draw: () => {
    const way = [[75, 35], [60, 22], [41, 21], [27, 34], [29, 53], [46, 65], [65, 75], [78, 91], [73, 110], [56, 121], [38, 121], [21, 109]] as const;
    const beads = (r: number, fill: string): string => way.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
    return beads(21, INK) + beads(16.5, '#ff9fb0') + way.slice(1).map(([x, y], n) => {
      const [a, b] = way[n]!;
      const [mx, my, dx, dy] = [(x + a) / 2, (y + b) / 2, x - a, y - b];
      const k = 10 / Math.hypot(dx, dy);
      return path(`M${(mx - dy * k).toFixed(1)} ${(my + dx * k).toFixed(1)}L${(mx - dy * k * 0.2).toFixed(1)} ${(my + dx * k * 0.2).toFixed(1)}`, '#c4506c', 4);
    }).join('') + dot(70, 31, 5.5, '#fff', 3) + dot(83, 34, 5.5, '#fff', 3) + dot(71, 32, 2, INK, 0) + dot(83, 35, 2, INK, 0) + path('M71 43Q77 48 82 43', INK, 3.5);
  } },
  trauma: { spots: [1, 3, 4, 5], draw: (i) => {
    const y = i === 5 ? 98 : 92;
    const x = i === 5 ? 47 : 29;
    return shape(`M${x - 23} ${y - 20}L${x + 23} ${y - 26}L${x + 24} ${y + 14}L${x - 23} ${y + 18}Z`, '#fffaf0') + path(`M${x - 21} ${y - 7}L${x + 22} ${y - 14}M${x - 21} ${y + 6}L${x + 22} ${y - 1}`, '#c9b99a', 4)
      + shape(`M${x - 5} ${y - 14}H${x + 5}V${y - 7}H${x + 12}V${y + 2}H${x + 5}V${y + 9}H${x - 5}V${y + 2}H${x - 12}V${y - 7}H${x - 5}Z`, '#ff3d4e', 3);
  } },
  // Something runs, as it does with every cold
  ent: { spots: [0, 3, 4, 5], draw: (i) => {
    // Always from the foot: under the belly of a P it would make an R.
    const [x, y] = i === 0 ? [24, 108] : i === 5 ? [47, 112] : [30, 112];
    return shape(`M${x - 19} ${y - 8}C${x - 8} ${y - 18} ${x + 12} ${y - 18} ${x + 21} ${y - 6}C${x + 22} ${y + 6} ${x + 13} ${y + 6} ${x + 12} ${y + 14}C${x + 12} ${y + 28} ${x + 1} ${y + 26} ${x + 1} ${y + 14}C${x} ${y + 6} ${x - 5} ${y + 8} ${x - 6} ${y + 26}C${x - 6} ${y + 40} ${x - 20} ${y + 38} ${x - 18} ${y + 24}Z`, '#a5e04a')
      + path(`M${x - 8} ${y - 5}C${x} ${y - 9} ${x + 6} ${y - 9} ${x + 11} ${y - 5}`, '#efffc0', 5);
  } },
  skin: { spots: [0, 1, 5], draw: (i) => ([[[30, 40, 9], [70, 78, 11], [58, 116, 8]], [[31, 44, 11], [29, 84, 8], [58, 115, 10]], [], [], [], [[32, 44, 9], [68, 44, 11], [48, 96, 9]]][i] ?? [])
    .map(([x, y, r]) => dot(x!, y!, r!, '#ff5a6e', 4) + `<circle cx="${x! - 1}" cy="${y! - 2}" r="${r! * 0.42}" fill="#fff6b0"/>`).join('') },
  // Both letters P look through the same pair of glasses.
  optics: { spots: [3], wide: 1, draw: () => path(`M84 48C90 42 ${STEP + 18} 42 ${STEP + 24} 48`, INK, 9)
    + [0, STEP].map((x) => dot(x + 54, 50, 29, '#eaffff', 9) + dot(x + 58, 53, 11, INK, 0) + `<circle cx="${x + 62}" cy="${49}" r="4" fill="#fff"/>`).join('') },
  beauty: { spots: [2], draw: () => shape('M10 70C20 44 36 38 50 50C64 38 80 44 90 70C80 100 64 110 50 110C36 110 20 100 10 70Z', '#ff2f6d', 7) + shape('M24 71C38 64 62 64 76 71C64 86 36 86 24 71Z', '#7d1f4a') + path('M28 60C32 53 37 51 41 53', '#ffc2d6', 6) },
  neuro: { spots: [2], draw: () => shape('M50 30C66 26 80 40 78 56C88 68 84 92 70 98C64 110 54 108 50 104C46 108 36 110 30 98C16 92 12 68 22 56C20 40 34 26 50 30Z', '#ff9fc0', 7)
    + path('M50 32V102M36 44C28 52 42 56 34 64M26 76C36 70 40 82 32 88M64 44C72 52 58 56 66 64M74 76C64 70 60 82 68 88', '#b8386e', 5) },
};
const DOCTORS = Object.keys(MOTIFS) as Profession[];
const MOST = 4;

export interface Look { /** Which doctor has been at which letter. */ worn: ReadonlyMap<number, Profession>; colors: readonly string[]; tilts: readonly number[] }

/** Always the same for the same number; whoever is chosen comes first. */
export function lookOf(seed: number, chosen: Profession | null = null): Look {
  const rng = Rng.fromSeed(seed);
  const order = rng.shuffle(DOCTORS);
  const start = rng.int(0, COLORS.length - 1);
  const tilts = LETTERS.map(() => rng.range(-7, 7));
  const lots = new Map(order.map((d) => [d, rng.next()]));
  if (chosen) order.sort((a, b) => Number(b === chosen) - Number(a === chosen));
  const worn = new Map<number, Profession>();
  const taken = new Set<number>();
  for (const doctor of order) {
    if (worn.size === MOST) break;
    const { spots, wide = 0 } = MOTIFS[doctor];
    const free = spots.filter((i) => !taken.has(i) && !taken.has(i + wide));
    if (!free.length) continue;
    const spot = free[Math.floor(lots.get(doctor)! * free.length)]!;
    worn.set(spot, doctor);
    for (let i = spot; i <= spot + wide; i++) taken.add(i);
  }
  return { worn, colors: LETTERS.map((_, i) => COLORS[(start + i) % COLORS.length]!), tilts };
}

export function drawLook({ worn, colors, tilts }: Look): string {
  // Glasses only sit straight if both letters do.
  const level = [...worn].find(([, d]) => d === 'optics')?.[0] ?? -9;
  const at = (i: number): string => `<g transform="translate(${i * STEP} 0) rotate(${i === level || i === level + 1 ? 0 : tilts[i]!.toFixed(1)} 50 70)">`;
  const letters = LETTERS.map((d, i) => `${at(i)}${path(d, INK, 41)}${path(d, colors[i]!, 27)}</g>`).join('');
  const things = [...worn].map(([i, doctor]) => `${at(i)}<g class="motif" data-motif="${doctor}">${MOTIFS[doctor].draw(i)}</g></g>`).join('');
  return `<svg viewBox="-12 -32 ${STEP * 6 + 20} 196" aria-hidden="true">${letters}${things}</svg>`;
}

const thingsOf = (seed: number): string => [...lookOf(seed).worn].map(([i, d]) => `${i}${d}`).sort().join();
/** The first number from here on that wears something else than last time. */
export function freshSeed(seed: number, last: string | null): { seed: number; things: string } {
  let next = seed;
  while (thingsOf(next) === last) next++;
  return { seed: next, things: thingsOf(next) };
}
const KEY = 'wackelzahn.look';
/** Another one with every start. */
export function drawSeed(): number {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
  try {
    const fresh = freshSeed(seed, localStorage.getItem(KEY));
    localStorage.setItem(KEY, fresh.things);
    return fresh.seed;
  } catch { return seed; }
}

/** Writes the name on the title page; the returned function dresses it for a doctor. */
export function setupLogo(heading: Element, seed: number): (chosen: Profession | null) => void {
  const first = [...'Doktor'].map((letter, i) => `<span style="color:${COLORS[(seed + i * 5) % COLORS.length]!}">${letter}</span>`).join('');
  return (chosen) => { heading.innerHTML = `<span class="spoken">${GAME_NAME}</span><span class="doktor" aria-hidden="true">${first}</span> ${drawLook(lookOf(seed, chosen))}`; };
}
