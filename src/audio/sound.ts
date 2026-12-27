import type { ToolId } from '../core/content';
import type { BibStyle } from '../core/practice';

/** All sounds are synthesised, no samples. */
interface Loop {
  gain: GainNode;
  level: number;
  tune?: (load: number) => void;
}

export class Sound {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private muted = false;
  private noise!: AudioBuffer;
  private readonly loops = new Map<ToolId, Loop>();

  /** Must be called from a user gesture. */
  unlock(): void {
    if (this.ctx) return void this.ctx.resume();
    if (typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    this.out = ctx.createGain();
    this.out.gain.value = this.muted ? 0 : 0.5;
    this.out.connect(limiter).connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.buildLoops(ctx);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx) this.out.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  suspend(hidden: boolean): void {
    if (hidden) void this.ctx?.suspend();
    else void this.ctx?.resume();
  }

  /** Runs the sound of the active tool; `load` rises when it touches something. */
  tool(active: ToolId | null, load: number): void {
    if (!this.ctx) return;
    for (const [id, loop] of this.loops) {
      const on = id === active;
      loop.gain.gain.setTargetAtTime(on ? loop.level * (0.5 + load * 0.5) : 0, this.ctx.currentTime, 0.04);
      if (on) loop.tune?.(load);
    }
  }

  private noiseLoop(ctx: AudioContext, id: ToolId, type: BiquadFilterType, frequency: number, q: number, level: number, wobble = 0, rate = 0): void {
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    Object.assign(filter, { type });
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    if (wobble) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = rate;
      depth.gain.value = wobble;
      lfo.connect(depth).connect(filter.frequency);
      lfo.start();
    }
    src.connect(filter).connect(gain).connect(this.out);
    src.start();
    this.loops.set(id, { gain, level });
  }

  /** Wobbling tone, for motors, creaks and beeps. */
  private toneLoop(ctx: AudioContext, id: ToolId, type: OscillatorType, frequency: number, level: number, wobble: number, rate: number): void {
    const o = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    const gain = ctx.createGain();
    o.type = type;
    o.frequency.value = frequency;
    lfo.frequency.value = rate;
    depth.gain.value = wobble;
    gain.gain.value = 0;
    lfo.connect(depth).connect(o.frequency);
    o.connect(gain).connect(this.out);
    o.start();
    lfo.start();
    this.loops.set(id, { gain, level });
  }

  private buildLoops(ctx: AudioContext): void {
    this.noiseLoop(ctx, 'shower', 'highpass', 2600, 0.6, 0.3);
    this.noiseLoop(ctx, 'dryer', 'bandpass', 750, 0.9, 0.7, 90, 5);
    this.noiseLoop(ctx, 'suction', 'bandpass', 900, 7, 1.3, 520, 11);
    this.noiseLoop(ctx, 'brush', 'bandpass', 3400, 2.2, 0.7, 1500, 24);
    this.noiseLoop(ctx, 'filling', 'bandpass', 420, 9, 1.1, 230, 7);

    this.noiseLoop(ctx, 'mouthwash', 'bandpass', 620, 6, 1.2, 400, 9);
    this.noiseLoop(ctx, 'toothpaste', 'highpass', 4200, 1.5, 0.35, 900, 13);
    this.noiseLoop(ctx, 'floss', 'bandpass', 2300, 9, 1, 1100, 7);
    this.noiseLoop(ctx, 'scraper', 'bandpass', 5200, 8, 1, 1800, 9);
    this.noiseLoop(ctx, 'tongueCleaner', 'bandpass', 700, 4, 1, 420, 6);
    this.noiseLoop(ctx, 'lipBalm', 'bandpass', 500, 8, 0.9, 260, 3);
    this.noiseLoop(ctx, 'glue', 'bandpass', 380, 10, 1.1, 210, 5);
    this.noiseLoop(ctx, 'sealant', 'bandpass', 460, 9, 1, 180, 4);
    this.toneLoop(ctx, 'razor', 'sawtooth', 118, 0.16, 6, 31);
    this.toneLoop(ctx, 'xray', 'square', 880, 0.05, 260, 5);
    this.toneLoop(ctx, 'syringe', 'sine', 340, 0.2, 60, 3);
    this.toneLoop(ctx, 'spreader', 'sawtooth', 92, 0.12, 26, 6);
    this.toneLoop(ctx, 'pliers', 'sawtooth', 74, 0.15, 30, 9);
    this.toneLoop(ctx, 'pick', 'triangle', 620, 0.16, 190, 8);
    this.toneLoop(ctx, 'crown', 'triangle', 784, 0.14, 90, 6);
    this.toneLoop(ctx, 'bridge', 'triangle', 523, 0.16, 70, 6);
    this.toneLoop(ctx, 'braces', 'square', 1040, 0.05, 330, 7);
    this.toneLoop(ctx, 'spareTooth', 'triangle', 440, 0.18, 110, 5);

    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    const oscillators = [1, 1.51].map((ratio) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 520 * ratio;
      o.connect(filter);
      o.start();
      return { o, ratio };
    });
    filter.connect(gain).connect(this.out);
    // The motor drops in pitch when the drill bites.
    this.loops.set('drill', {
      gain, level: 0.12,
      tune: (load) => oscillators.forEach(({ o, ratio }) => o.frequency.setTargetAtTime((560 - load * 170) * ratio, ctx.currentTime, 0.06)),
    });
  }

  private note(from: number, to: number, seconds: number, type: OscillatorType = 'triangle', level = 0.3, delay = 0): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + seconds);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + seconds + 0.02);
  }

  /** Cartoon voice: a buzzing throat through two moving formants. */
  private voice(pitches: readonly number[], vowels: readonly (readonly [number, number])[], syllable: number, level = 0.5): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const total = pitches.length * syllable;
    const throat = ctx.createOscillator();
    throat.type = 'sawtooth';
    const vibrato = ctx.createOscillator();
    const depth = ctx.createGain();
    vibrato.frequency.value = 6.5;
    depth.gain.value = 7;
    vibrato.connect(depth).connect(throat.frequency);
    const g = ctx.createGain();
    g.gain.value = 0;
    const formants = [0, 1].map((k) => {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 6;
      throat.connect(f).connect(g);
      return { f, k: k as 0 | 1 };
    });
    pitches.forEach((p, i) => {
      const at = t + i * syllable;
      throat.frequency.linearRampToValueAtTime(p, at + 0.03);
      const vowel = vowels[i % vowels.length]!;
      formants.forEach(({ f, k }) => f.frequency.linearRampToValueAtTime(vowel[k], at + 0.04));
      g.gain.linearRampToValueAtTime(level, at + 0.03);
      g.gain.linearRampToValueAtTime(level * (i === pitches.length - 1 ? 0 : 0.25), at + syllable);
    });
    g.connect(this.out);
    for (const o of [throat, vibrato]) {
      o.start(t);
      o.stop(t + total + 0.05);
    }
  }

  private static readonly A = [850, 1350] as const;
  private static readonly O = [480, 850] as const;
  private static readonly I = [320, 2300] as const;
  private static readonly E = [520, 1850] as const;

  /** `pitch` is the base frequency of the patient, children are higher. */
  aah(pitch: number): void { this.voice([pitch, pitch * 1.06, pitch * 1.04, pitch * 0.94], [Sound.A], 0.26, 0.6); }
  mumble(pitch: number): void { this.voice([1.1, 0.95, 1.2, 1].map((f) => pitch * f), [Sound.O, Sound.E, Sound.I, Sound.O], 0.11); }
  ouch(pitch: number): void { this.voice([pitch * 1.7, pitch * 1.9, pitch * 1.1], [Sound.A, Sound.O, Sound.O], 0.13, 0.7); }
  giggle(pitch: number): void { this.voice([1.5, 1.75, 1.5, 1.8, 1.55, 1.9].map((f) => pitch * f), [Sound.I, Sound.E], 0.09); }
  relief(pitch: number): void { this.voice([pitch * 1.5, pitch * 1.2, pitch * 0.85], [Sound.A, Sound.O], 0.17, 0.45); }
  boing(): void { [180, 420, 240, 360, 280].forEach((f, i, a) => this.note(f, a[i + 1] ?? 300, 0.09, 'triangle', 0.4 - i * 0.06, i * 0.08)); }
  squeak(): void { this.note(700, 1500, 0.08, 'triangle', 0.3); this.note(1500, 620, 0.16, 'triangle', 0.3, 0.09); }
  fasten(style: BibStyle): void {
    if (style === 'elastic') return this.boing();
    if (style === 'buttons') return [0, 1, 2, 3].forEach((i) => this.note(300 + i * 90, 760 + i * 160, 0.08, 'sine', 0.4, i * 0.14));
    if (style === 'clamps') return [0.15, 0.4].forEach((t) => { this.note(1900, 500, 0.05, 'square', 0.18, t); this.note(240, 120, 0.08, 'triangle', 0.4, t); });
    this.note(400, 1100, 0.14, 'triangle', 0.25);
    this.note(1100, 700, 0.12, 'triangle', 0.25, 0.16);
  }
  clink(): void { this.note(180, 120, 0.06, 'square', 0.2); [2400, 2100, 2700].forEach((f, i) => this.note(f, f * 0.98, 0.2, 'sine', 0.16, 0.08 + i * 0.11)); }
  fanfare(): void { [523, 523, 523, 784].forEach((f, i) => this.note(f, f, i === 3 ? 0.5 : 0.1, 'square', 0.14, i * 0.12)); }
  shutter(): void { this.rumble(3800, 0.06, 0.5, 0); this.rumble(2400, 0.08, 0.5, 0.09); this.note(1300, 2600, 0.7, 'sine', 0.05, 0.16); }
  roar(): void {
    this.voice([95, 150, 135, 120, 70], [Sound.O, Sound.A, Sound.A, Sound.A, Sound.O], 0.26, 1);
    this.rumble(420, 1.3, 0.8, 0);
  }
  purr(): void { for (let i = 0; i < 26; i++) this.note(52, 44, 0.07, 'sawtooth', 0.16 + Math.sin((i / 26) * Math.PI) * 0.14, i * 0.095); }
  sniff(): void { for (const t of [0, 0.17, 0.42, 0.58]) this.rumble(2600, 0.1, 0.35, t); }
  /** Short filtered noise. */
  private rumble(frequency: number, seconds: number, level: number, delay: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = this.noise;
    src.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(level, t + seconds * 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    src.connect(filter).connect(g).connect(this.out);
    src.start(t);
    src.stop(t + seconds + 0.02);
  }
  plop(): void { this.note(140, 620, 0.09, 'sine', 0.6); this.note(900, 300, 0.12, 'triangle', 0.25, 0.09); }
  slurp(): void { this.note(240, 1500, 0.55, 'sawtooth', 0.09); this.note(1500, 700, 0.1, 'sine', 0.35, 0.56); }
  bang(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = this.noise;
    g.gain.setValueAtTime(0.9, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    src.connect(g).connect(this.out);
    src.start();
    src.stop(ctx.currentTime + 0.25);
    this.note(260, 60, 0.18, 'square', 0.3);
  }
  germ(): void { this.note(900, 2600, 0.22, 'sawtooth', 0.08); this.note(2600, 700, 0.5, 'sawtooth', 0.08, 0.22); }
  gulp(): void { this.note(320, 90, 0.16, 'sine', 0.6); this.note(130, 420, 0.12, 'sine', 0.45, 0.17); }
  click(on: boolean): void { this.note(on ? 900 : 600, on ? 1500 : 300, 0.05, 'square', 0.14); }
  snap(): void { this.note(660, 660, 0.12, 'triangle', 0.35); this.note(990, 990, 0.22, 'triangle', 0.35, 0.08); }
  swish(): void { this.note(300, 900, 0.09, 'triangle', 0.22); this.note(1500, 1300, 0.12, 'sine', 0.07, 0.08); }
  pop(): void { this.note(260, 780, 0.08, 'sine', 0.4); }
  put(): void { this.note(520, 180, 0.09, 'triangle', 0.4); this.note(2100, 1900, 0.16, 'sine', 0.08, 0.02); }
  nope(): void { this.note(240, 200, 0.12, 'square', 0.1); this.note(190, 150, 0.18, 'square', 0.1, 0.13); }
  step(): void { [784, 1047].forEach((f, i) => this.note(f, f, 0.16, 'triangle', 0.35, i * 0.08)); }
  healed(): void { [784, 988, 1175, 1568].forEach((f, i) => this.note(f, f * 1.005, 0.3, 'triangle', 0.32, i * 0.075)); }

  party(): void {
    const tune = [523, 523, 659, 784, 659, 784, 1047, 0, 880, 988, 1047, 1319];
    tune.forEach((f, i) => { if (f) this.note(f, f, 0.24, 'square', 0.12, i * 0.13); });
    for (let i = 0; i < 12; i++) this.note(i % 2 ? 190 : 120, 48, 0.13, 'sine', 0.55, i * 0.13);
    [523, 659, 784, 1047].forEach((f) => this.note(f, f, 1.1, 'triangle', 0.16, 12 * 0.13));
  }
}
