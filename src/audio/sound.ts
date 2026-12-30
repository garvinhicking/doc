import type { BibStyle } from '../core/practice';
import { BARS, EIGHTHS, type Mood, TEMPO, barNotes } from './music';
import { type LoopTool, TOOL_SOUNDS, isNoise } from './tool-sounds';

/** What the sound button cycles through. */
export const SOUND_MODES = ['all', 'effects', 'off'] as const;
export type SoundMode = (typeof SOUND_MODES)[number];

const MUSIC_LEVEL = 0.34;
const MUSIC_VOICED = 0.12;
/** Music steps back while a tool runs. */
const MUSIC_DUCKED = 0.12;

interface Loop {
  gain: GainNode;
  tune: (load: number) => void;
  stop: () => void;
}

/** All sounds are synthesised, except for the recorded voices, see clips.ts. */
export class Sound {
  private ctx: BaseAudioContext | null = null;
  private music!: GainNode;
  /** Notes of the current mood; cut off when the mood changes. */
  private tune: GainNode | null = null;
  private hidden = false;
  private mood: Mood | null = null;
  private bar = 0;
  private barAt = 0;
  private out!: GainNode;
  private mode: SoundMode = 'all';
  private voiced = false;
  private noise!: AudioBuffer;
  private readonly loops = new Map<LoopTool, Loop>();
  /** The recorded voice: the latest wish, what is playing, and when it is over (`Infinity` while it loads). */
  private clipTurn = 0;
  private clipNode: AudioBufferSourceNode | null = null;
  private clipUntil = 0;

  /** Must be called from a user gesture. Tests pass an offline context. */
  unlock(offline?: BaseAudioContext): void {
    if (this.ctx) return this.suspend(false);
    if (!offline && typeof AudioContext === 'undefined') return;
    const ctx = offline ?? new AudioContext();
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    this.out = ctx.createGain();
    this.out.gain.value = this.mode === 'off' ? 0 : 0.5;
    this.out.connect(limiter).connect(ctx.destination);
    this.music = ctx.createGain();
    this.music.gain.value = this.mode === 'all' ? MUSIC_LEVEL : 0;
    this.music.connect(this.out);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    if (this.mode === 'off') this.sleep();
  }

  /** Whether the browser lets anything be heard yet. */
  get audible(): boolean { return this.ctx?.state === 'running'; }

  /** A recorded voice is on. */
  get talking(): boolean { return this.audible && this.mode !== 'off' && this.ctx!.currentTime < this.clipUntil; }

  /** Plays a recording after `delay` seconds. Before the first touch it waits until sound is allowed. */
  async clip(url: string, delay = 0): Promise<void> {
    const { ctx } = this;
    if (!ctx || this.mode === 'off') return;
    const turn = ++this.clipTurn;
    const from = ctx.currentTime + delay;
    this.clipNode?.stop();
    this.clipNode = null;
    this.clipUntil = Infinity;
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
      const buffer = await ctx.decodeAudioData(await answer.arrayBuffer());
      if (turn !== this.clipTurn) return;
      // Recordings differ in loudness; quiet ones are lifted.
      let peak = 0.03;
      for (const v of buffer.getChannelData(0)) peak = Math.max(peak, Math.abs(v));
      const level = ctx.createGain();
      level.gain.value = 1.5 / peak;
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(level).connect(this.out);
      const start = Math.max(from, ctx.currentTime);
      node.start(start);
      this.clipNode = node;
      this.clipUntil = start + buffer.duration;
    } catch (error) {
      console.warn('Clip:', error);
      if (turn === this.clipTurn) this.clipUntil = 0;
    }
  }

  /** Nothing is made up for later. */
  private dropClip(): void {
    this.clipTurn++;
    this.clipNode?.stop();
    this.clipNode = null;
    this.clipUntil = 0;
  }

  /** Music steps back while somebody speaks. */
  duckForVoice(reading: boolean): void {
    const speaking = reading || this.talking;
    if (this.voiced === speaking) return;
    this.voiced = speaking;
    if (this.ctx && this.mode === 'all') this.music.gain.setTargetAtTime(speaking ? MUSIC_VOICED : MUSIC_LEVEL, this.ctx.currentTime, speaking ? 0.08 : 0.4);
  }

  setMode(mode: SoundMode): void {
    this.mode = mode;
    if (mode === 'off') this.dropClip();
    if (this.ctx) this.out.gain.setTargetAtTime(mode === 'off' ? 0 : 0.5, this.ctx.currentTime, 0.02);
    this.sleep();
  }

  suspend(hidden: boolean): void {
    this.hidden = hidden;
    this.sleep();
  }

  /** Nothing is computed while nobody can hear it. */
  private sleep(): void {
    if (typeof AudioContext === 'undefined' || !(this.ctx instanceof AudioContext)) return;
    if (this.hidden || this.mode === 'off') void this.ctx.suspend();
    else void this.ctx.resume();
  }

  /** Runs the sound of the active tool; `load` rises when it touches something. */
  tool(active: LoopTool | null, load: number): void {
    const { ctx } = this;
    if (!ctx) return;
    const now = ctx.currentTime;
    // Only the running tool exists, 24 silent ones would drain the battery.
    for (const [id, loop] of this.loops) if (id !== active) {
      loop.gain.gain.setTargetAtTime(0, now, 0.04);
      loop.stop();
      this.loops.delete(id);
    }
    if (active) {
      const loop = this.loops.get(active) ?? this.buildLoop(ctx, active);
      this.loops.set(active, loop);
      loop.gain.gain.setTargetAtTime(0.5 + load * 0.5, now, 0.04);
      loop.tune(load);
    }
    this.music.gain.setTargetAtTime(this.mode !== 'all' ? 0 : this.voiced ? MUSIC_VOICED : active ? MUSIC_DUCKED : MUSIC_LEVEL, now, active ? 0.08 : 0.5);
  }

  /** Keeps the music planned a little ahead of the clock. Call it every frame. */
  play(mood: Mood | null, ahead = 0.4): void {
    const { ctx } = this;
    if (!ctx) return;
    if (mood !== this.mood) {
      this.mood = mood;
      const old = this.tune;
      old?.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      if (old && ctx instanceof AudioContext) setTimeout(() => old.disconnect(), 600);
      this.tune = ctx.createGain();
      this.tune.connect(this.music);
      this.bar = 0;
      this.barAt = ctx.currentTime + 0.1;
    }
    if (!mood) return;
    // After a pause the music goes on from now instead of catching up.
    if (this.barAt < ctx.currentTime) this.barAt = ctx.currentTime + 0.05;
    while (this.barAt < ctx.currentTime + ahead) {
      this.planBar(mood, this.bar, this.barAt);
      this.barAt += EIGHTHS * TEMPO[mood];
      this.bar = (this.bar + 1) % BARS;
    }
  }

  /** Where the music is between two beats, 0 to 1; `null` while nobody can hear it. */
  phase(): number | null {
    const { ctx, mood } = this;
    if (!ctx || !mood || ctx.state !== 'running' || this.mode !== 'all') return null;
    const beat = 2 * TEMPO[mood];
    return ((((ctx.currentTime - this.barAt) / beat) % 1) + 1) % 1;
  }

  private planBar(mood: Mood, bar: number, start: number): void {
    const delay = start - this.ctx!.currentTime;
    const into = this.tune!;
    for (const { at, length, pitch, part } of barNotes(mood, bar)) {
      // A little swing makes it tiptoe.
      const when = delay + (at + (mood === 'sneak' && at % 2 ? 0.28 : 0)) * TEMPO[mood];
      const seconds = length * TEMPO[mood];
      const hz = pitch === null ? 0 : 440 * 2 ** ((pitch - 69) / 12);
      if (part === 'kick') {
        // Starts high enough for the small speaker of a tablet.
        this.note(280, 50, seconds, 'sine', 0.6, when, into);
        this.rumble(1800, 0.03, 0.3, when, into);
      } else if (part === 'hat') this.rumble(7000, 0.05, 0.25, when, into);
      else if (part === 'bass') {
        this.note(hz * 1.02, hz, seconds, 'triangle', 0.45, when, into);
        this.note(hz * 2.04, hz * 2, seconds, 'triangle', 0.3, when, into);
      }
      else if (part === 'chord') this.note(hz, hz, seconds, 'triangle', 0.13, when, into);
      else this.note(hz * 0.97, hz, seconds, mood === 'dance' ? 'sawtooth' : 'square', mood === 'dance' ? 0.13 : 0.11, when, into);
    }
  }

  private buildLoop(ctx: BaseAudioContext, id: LoopTool): Loop {
    const sources: AudioScheduledSourceNode[] = [];
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.out);
    const lfo = (rate: number, depth: number, target: AudioParam, type: OscillatorType = 'sine'): void => {
      const o = ctx.createOscillator();
      const amount = ctx.createGain();
      o.type = type;
      o.frequency.value = rate;
      amount.gain.value = depth;
      o.connect(amount).connect(target);
      o.start();
      sources.push(o);
    };
    const tuned = TOOL_SOUNDS[id].map(({ wave, hz, level, q, wobble, beat, bite = 1 }) => {
      const strike = ctx.createGain();
      strike.gain.value = level;
      strike.connect(gain);
      if (beat) {
        // A falling sawtooth jumps up and dies away, like a hit.
        strike.gain.value = level / 2;
        lfo(beat, -level / 2, strike.gain, 'sawtooth');
      }
      let pitch: AudioParam;
      if (isNoise(wave)) {
        const src = ctx.createBufferSource();
        const filter = ctx.createBiquadFilter();
        src.buffer = this.noise;
        src.loop = true;
        filter.type = wave;
        filter.Q.value = q ?? 0.7;
        pitch = filter.frequency;
        src.connect(filter).connect(strike);
        src.start();
        sources.push(src);
      } else {
        const o = ctx.createOscillator();
        o.type = wave;
        pitch = o.frequency;
        o.connect(strike);
        o.start();
        sources.push(o);
      }
      pitch.value = hz;
      if (wobble) lfo(wobble[1], wobble[0], pitch);
      return { pitch, hz, bite };
    });
    const stop = (): void => {
      for (const source of sources) source.stop(ctx.currentTime + 0.35);
      if (sources[0]) sources[0].onended = () => gain.disconnect();
    };
    return { gain, stop, tune: (load) => { for (const { pitch, hz, bite } of tuned) if (bite !== 1) pitch.setTargetAtTime(hz * (1 + (bite - 1) * load), ctx.currentTime, 0.06); } };
  }

  private note(from: number, to: number, seconds: number, type: OscillatorType = 'triangle', level = 0.3, delay = 0, into: AudioNode = this.out): void {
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
    o.connect(g).connect(into);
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
  /** A party blower, on its last breath when it is pulled out. */
  toot(last = false): void { this.note(330, last ? 620 : 470, last ? 0.5 : 0.24, 'sawtooth', 0.12); this.note(336, last ? 632 : 478, last ? 0.5 : 0.24, 'square', 0.07); if (last) this.note(600, 150, 0.4, 'sawtooth', 0.1, 0.5); }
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
  snore(): void { this.rumble(260, 0.9, 1, 0); this.note(62, 88, 0.8, 'sawtooth', 0.2); this.note(900, 1500, 0.7, 'sine', 0.1, 1); }
  pant(): void { for (let i = 0; i < 7; i++) this.rumble(i % 2 ? 900 : 1500, 0.13, 0.7, i * 0.17); }
  arr(pitch: number): void { this.voice([1, 1.35, 1.2, 1.1, 0.8].map((f) => pitch * f), [Sound.A, Sound.A, Sound.O], 0.17, 0.8); this.rumble(260, 0.8, 0.4, 0); }
  hiss(): void { this.rumble(5200, 0.7, 0.7, 0); this.note(900, 1900, 0.5, 'sawtooth', 0.08); }
  /** Fuse blows, everything winds down. */
  powerCut(): void { this.rumble(1800, 0.12, 1, 0); this.note(420, 40, 1.1, 'sawtooth', 0.35, 0.08); }
  hic(): void { this.note(420, 980, 0.07, 'triangle', 0.6); this.note(980, 700, 0.05, 'triangle', 0.4, 0.07); }
  /** A sigh that rises with every stroke. */
  stroke(progress: number): void { this.note(300 + progress * 260, 380 + progress * 340, 0.22, 'triangle', 0.4); }
  clap(): void { this.rumble(1500, 0.05, 1, 0); this.rumble(2600, 0.09, 0.8, 0.02); this.note(1320, 1760, 0.2, 'triangle', 0.2, 0.1); }
  tweet(): void { [0.1, 0.3, 0.42].forEach((t) => this.note(2300, 3300, 0.09, 'sine', 0.3, t)); }
  /** Doorbell and a silly hello. */
  arrive(pitch: number): void {
    this.note(880, 875, 0.35, 'sine', 0.35);
    this.note(660, 655, 0.6, 'sine', 0.35, 0.24);
    this.note(1760, 1750, 0.25, 'triangle', 0.08);
    this.voice([1, 1.02, 1.5, 1.2].map((f) => pitch * f), [Sound.O, Sound.O, Sound.A, Sound.O], 0.13, 0.4);
  }
  ready(): void { [1047, 1568].forEach((f, i) => this.note(f, f, 0.3, 'triangle', 0.35, i * 0.1)); }
  sniff(): void { for (const t of [0, 0.17, 0.42, 0.58]) this.rumble(2600, 0.1, 0.35, t); }
  /** Short filtered noise. */
  private rumble(frequency: number, seconds: number, level: number, delay: number, into: AudioNode = this.out): void {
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
    src.connect(filter).connect(g).connect(into);
    src.start(t);
    src.stop(t + seconds + 0.02);
  }
  plop(): void { this.note(140, 620, 0.09, 'sine', 0.6); this.note(900, 300, 0.12, 'triangle', 0.25, 0.09); }
  /** Higher and higher in a row. */
  plopAt(streak: number): void { const k = 2 ** ((Math.min(streak - 1, 12) * 2) / 12); this.note(140 * k, 620 * k, 0.09, 'sine', 0.6); this.note(900 * k, 300 * k, 0.12, 'triangle', 0.2, 0.09); }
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
  germ(): void { this.note(900, 2600, 0.22, 'sawtooth', 0.2); this.note(2600, 700, 0.5, 'sawtooth', 0.2, 0.22); }
  gulp(): void { this.note(320, 90, 0.16, 'sine', 0.6); this.note(130, 420, 0.12, 'sine', 0.45, 0.17); }
  click(on: boolean): void { this.note(on ? 900 : 600, on ? 1500 : 300, 0.06, 'square', 0.55); }
  snap(): void { this.note(660, 660, 0.12, 'triangle', 0.35); this.note(990, 990, 0.22, 'triangle', 0.35, 0.08); }
  swish(): void { this.rumble(1700, 0.16, 0.8, 0); this.note(300, 900, 0.12, 'triangle', 0.5); this.note(1500, 1300, 0.12, 'sine', 0.12, 0.08); }
  pop(): void { this.note(260, 780, 0.1, 'sine', 0.75); }
  /** What drives the turbo. */
  fart(): void { [0, 0.09, 0.17, 0.27, 0.4].forEach((t, i) => this.note(150 - i * 14, 78 - i * 5, 0.13 + i * 0.02, 'sawtooth', 0.34, t)); this.rumble(300, 0.5, 0.6, 0); }
  snip(): void { this.rumble(5200, 0.05, 0.6, 0); this.note(2600, 1500, 0.05, 'triangle', 0.3); this.rumble(6400, 0.05, 0.5, 0.07); this.note(1900, 2900, 0.04, 'triangle', 0.2, 0.07); }
  put(): void { this.note(520, 180, 0.11, 'triangle', 0.75); this.note(2100, 1900, 0.18, 'sine', 0.16, 0.02); }
  /** A soft tone for the ear: 0 low to 1 high, 0 quiet to 1 loud. Never as loud as anything else. */
  hum(pitch: number, loud: number): void { const f = 240 * 2 ** (pitch * 2); this.note(f, f, 0.24, 'sine', 0.07 + loud * 0.13); }
  /** Closer is higher. */
  ping(near: number): void { this.note(620 + near * 900, 620 + near * 900, 0.07, 'sine', 0.3); }
  hot(): void { this.rumble(4200, 0.6, 0.6, 0); this.note(900, 240, 0.4, 'sawtooth', 0.12); }
  splat(): void { this.rumble(700, 0.12, 0.8, 0); this.note(260, 90, 0.16, 'sine', 0.4); }
  stars(count: number): void { for (let i = 0; i < count; i++) this.note([1047, 1319, 1568][i]!, [1047, 1319, 1568][i]!, i === 2 ? 0.4 : 0.16, 'triangle', 0.32, 0.12 + i * 0.14); }
  nope(): void { this.note(240, 200, 0.12, 'square', 0.2); this.note(190, 150, 0.18, 'square', 0.2, 0.13); }
  step(): void { [784, 1047].forEach((f, i) => this.note(f, f, 0.16, 'triangle', 0.35, i * 0.08)); }
  sneeze(pitch: number): void { this.voice([pitch * 1.3, pitch * 1.9, pitch * 0.8], [Sound.A, Sound.I, Sound.O], 0.1, 0.9); this.rumble(2400, 0.5, 1, 0.12); this.rumble(700, 0.7, 0.9, 0.16); }
  /** A skin that is tuned well */
  /** Somebody knocks on a big barrel. */
  tock(): void { this.note(300, 210, 0.07, 'square', 0.22); this.rumble(900, 0.05, 0.6, 0); }
  /** Something soft and sticky gives way. */
  squish(): void { this.rumble(520, 0.1, 0.7, 0); this.note(210, 95, 0.12, 'sine', 0.4); this.note(520, 260, 0.06, 'triangle', 0.14, 0.05); }
  /** Everybody shouts hurray and claps. */
  cheer(): void {
    for (const p of [210, 300, 420]) this.voice([p, p * 1.5, p * 1.45, p * 1.05, p * 1.6, p * 1.5], [Sound.O, Sound.A, Sound.A, Sound.O, Sound.A, Sound.A], 0.19, 0.3);
    for (let i = 0; i < 14; i++) this.rumble(1500 + (i % 4) * 420, 0.05, 0.7, 0.1 + i * 0.11);
  }
  drum(): void { this.note(196, 98, 0.3, 'sine', 0.8); this.note(392, 330, 0.12, 'triangle', 0.25); }
  /** Cow, cat, owl and frog. */
  animal(which: number): void {
    if (which === 0) return this.voice([110, 128, 120, 92], [Sound.O, Sound.O, Sound.A, Sound.O], 0.24, 0.9);
    if (which === 1) return this.voice([420, 620, 560, 380], [Sound.I, Sound.A, Sound.A, Sound.O], 0.15, 0.6);
    if (which === 2) { for (const [t, long] of [[0, 0.22], [0.36, 0.55]] as const) this.note(430, 390, long, 'sine', 0.5, t); return undefined; }
    for (const t of [0, 0.3, 0.6]) for (let i = 0; i < 5; i++) this.note(170 + i * 22, 130 + i * 18, 0.035, 'square', 0.3, t + i * 0.034);
    return undefined;
  }
  /** What a throat sounds like as a mouse, a bear, a robot or an opera singer. */
  funnyVoice(which: number, pitch: number): void {
    if (which === 2) return [220, 220, 330, 165].forEach((f, i) => this.note(f, f, 0.12, 'square', 0.25, i * 0.14));
    const k = [3.2, 0.42, 1, 1.9][which] ?? 1;
    this.voice([1, 1.25, 1.5, 1.25, 1].map((f) => pitch * f * k), [Sound.A, Sound.E, Sound.I, Sound.O, Sound.A], which === 3 ? 0.24 : 0.13, 0.7);
  }
  /** Tatütata. */
  siren(): void { for (let i = 0; i < 6; i++) this.note(i % 2 ? 587 : 440, i % 2 ? 587 : 440, 0.3, 'square', 0.13, i * 0.32); }
  /** Two thumps, brighter when in time. */
  heart(good: boolean): void { this.note(170, 55, 0.13, 'sine', 0.8); this.note(130, 50, 0.13, 'sine', 0.55, 0.14); if (good) this.note(1047, 1047, 0.12, 'triangle', 0.22); }
  /** A key of the telephone, different from place to place. */
  key(x: number): void { this.note(770, 770, 0.14, 'sine', 0.22); this.note(1270 + x * 0.9, 1270 + x * 0.9, 0.14, 'sine', 0.22); }
  /** Ka-chunk! */
  staple(): void { this.rumble(1900, 0.05, 1, 0); this.note(190, 90, 0.1, 'square', 0.3); this.rumble(3600, 0.07, 0.8, 0.09); this.note(1400, 700, 0.06, 'triangle', 0.3, 0.09); }
  /** A rubber band that has had enough. */
  twang(): void { [620, 880, 540, 760, 480].forEach((f, i) => this.note(f, f * 0.7, 0.11, 'sawtooth', 0.22 - i * 0.03, i * 0.07)); this.rumble(2600, 0.06, 0.8, 0); }
  /** A strip that comes off in one go. */
  rip(): void { for (let i = 0; i < 7; i++) this.rumble(2200 + i * 520, 0.05, 0.75, i * 0.028); this.note(420, 1700, 0.2, 'sawtooth', 0.1); }
  bell(): void { for (const t of [0, 0.16, 0.32, 0.48]) this.note(1760, 1740, 0.3, 'sine', 0.22, t); }
  croak(): void { for (const t of [0, 0.3]) for (let i = 0; i < 6; i++) this.note(170 + i * 14, 120, 0.035, 'sawtooth', 0.22, t + i * 0.034); }
  /** A cat on the piano */
  tinkle(): void { [523, 587, 659, 494, 784, 740, 1047].forEach((f, i) => this.note(f, f, 0.2, 'triangle', 0.32, i * 0.085)); }
  cuckoo(): void { for (const t of [0, 0.75]) { this.note(784, 780, 0.22, 'sine', 0.4, t); this.note(622, 618, 0.34, 'sine', 0.4, t + 0.28); } }
  healed(): void { [784, 988, 1175, 1568].forEach((f, i) => this.note(f, f * 1.005, 0.3, 'triangle', 0.32, i * 0.075)); }

  party(): void {
    const tune = [523, 523, 659, 784, 659, 784, 1047, 0, 880, 988, 1047, 1319];
    tune.forEach((f, i) => { if (f) this.note(f, f, 0.24, 'square', 0.12, i * 0.13); });
    for (let i = 0; i < 12; i++) this.note(i % 2 ? 190 : 120, 48, 0.13, 'sine', 0.55, i * 0.13);
    [523, 659, 784, 1047].forEach((f) => this.note(f, f, 1.1, 'triangle', 0.16, 12 * 0.13));
  }
}
