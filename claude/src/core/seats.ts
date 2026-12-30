import { GUISE_IDS, type GuiseId } from './guises';
import { BEARDS, BROW_SHAPES, EARRINGS, EYE_SHAPES, HAIR_STYLES, KID_DETAILS, KINDS, type Look, NECKLACES, PIERCINGS, SILHOUETTES, createLook } from './look';
import { Rng } from './rng';
import { type Head, createHead } from './salon-head';

/** Chairs in the waiting room. */
export const SEATS = 3;

/** Who waits on which chair. Whoever is not called in stays; only empty chairs are taken by somebody new. */
export class Seats<G extends object> {
  private seats: (G | null)[];

  constructor(private readonly chairs = SEATS) { this.seats = Array.from({ length: chairs }, () => null); }

  /** Everybody by chair, null is empty. */
  get list(): readonly (G | null)[] { return this.seats; }
  get people(): G[] { return this.seats.filter((g) => g !== null); }

  /** `create` makes somebody new and is told who is there already. */
  fill(create: (others: readonly G[]) => G): G[] {
    for (let i = 0; i < this.chairs; i++) this.seats[i] ??= create(this.people);
    return this.people;
  }
  /** Somebody is called in. */
  take(guest: G): void { this.seats = this.seats.map((g) => (g === guest ? null : g)); }
  clear(): G[] {
    const gone = this.people;
    this.put([]);
    return gone;
  }
  put(list: readonly (G | null)[]): void { this.seats = Array.from({ length: this.chairs }, (_, i) => list[i] ?? null); }
}

// --- reading what a device has kept -----------------------------------------------------------------------------------

/** These may be missing although others have them. */
const MAY_BE_NULL: ReadonlySet<string> = new Set(['makeup', 'guise', 'pin', 'nose', 'browLeft', 'browRight', 'lip', 'earLeft', 'earRight']);

/** Whether a value is built like the sample. Elements of a list are compared with the first one of the sample. */
export function isLike(sample: unknown, value: unknown, key = ''): boolean {
  if (value === null || sample === null) return value === sample || MAY_BE_NULL.has(key);
  if (typeof sample === 'number') return Number.isFinite(value);
  if (typeof sample !== 'object') return typeof value === typeof sample;
  if (typeof value !== 'object' || Array.isArray(sample) !== Array.isArray(value)) return false;
  if (Array.isArray(sample)) return (value as unknown[]).length === sample.length && (value as unknown[]).every((v) => isLike(sample[0], v));
  return Object.entries(sample).every(([k, v]) => v === undefined || (k in value! && isLike(v, (value as Record<string, unknown>)[k], k)));
}

export function isLook(value: unknown): value is Look {
  if (!isLike(createLook(Rng.fromSeed(1)), value)) return false;
  const look = value as Look;
  const { kind, guise, hair, eyeShape, brows, earrings, beard, kidDetail, necklace, piercing, makeup, shape } = look;
  return KINDS.includes(kind) && (guise === null || GUISE_IDS.includes(guise as GuiseId)) && Object.values(HAIR_STYLES).some((styles) => (styles as readonly string[]).includes(hair))
    && EYE_SHAPES.includes(eyeShape) && BROW_SHAPES.includes(brows) && EARRINGS.includes(earrings) && BEARDS.includes(beard) && KID_DETAILS.includes(kidDetail)
    && NECKLACES.includes(necklace) && PIERCINGS.includes(piercing) && SILHOUETTES.includes(shape.silhouette) && (makeup === null || isLike({ eyeShadow: 0, lipstick: 0 }, makeup));
}

export const isHead = (value: unknown): value is Head => isLike(createHead(Rng.fromSeed(1)), value) && isLook((value as Head).look);

/** Reads the chairs one by one; whoever cannot be read leaves an empty one. */
export function readSeats<G>(raw: unknown, read: (value: Record<string, unknown>) => G | null, chairs = SEATS): (G | null)[] {
  return Array.from({ length: chairs }, (_, i) => {
    const value: unknown = Array.isArray(raw) ? raw[i] : null;
    return typeof value === 'object' && value !== null ? read(value as Record<string, unknown>) : null;
  });
}

/** A list of known names without doubles. */
export const isListOf = (known: readonly string[], value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && new Set(value).size === value.length && value.every((id) => known.includes(id as string));

/** A card as it comes back from the device, so that treating somebody does not change it. */
export const copyOf = (card: unknown): unknown => (card === undefined ? null : JSON.parse(JSON.stringify(card)));
