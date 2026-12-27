import { resolveAudioCue, type SoundRecipe } from '@core/audioCues';

/**
 * Multi-layered procedural Web Audio API comic sound synthesizer.
 * Zero external audio files required — synthesizes expressive cartoon sound effects
 * for all 24 dentist tools, special characters (roar, purr), bubbling water/suction,
 * comic vocal giggles, pranks, and multi-voice victory fanfares.
 */
export class SoundEngine {
  private context: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.context) {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtor) {
        this.context = new AudioCtor();
        this.noiseBuffer = this.createNoiseBuffer(this.context);
      }
    }
    if (this.context && this.context.state === 'suspended') {
      void this.context.resume().catch(() => {});
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMuted(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  playCue(cueId: string, intensity = 1): void {
    if (
      this.muted ||
      !Number.isFinite(intensity) ||
      intensity <= 0 ||
      !this.context ||
      this.context.state !== 'running'
    ) {
      return;
    }

    const recipe = resolveAudioCue(cueId);
    const clampedIntensity = Math.min(1, intensity);
    const gainLevel = Math.min(0.85, recipe.volume * clampedIntensity);

    switch (recipe.kind) {
      case 'noise':
        this.playNoise(this.context, recipe, gainLevel);
        break;
      case 'arpeggio':
        this.playArpeggio(this.context, recipe, gainLevel);
        break;
      case 'buzz':
        this.playBuzz(this.context, recipe, gainLevel);
        break;
      case 'roar':
        this.playRoar(this.context, recipe, gainLevel);
        break;
      case 'purr':
        this.playPurr(this.context, recipe, gainLevel);
        break;
      case 'bubble':
        this.playBubble(this.context, recipe, gainLevel);
        break;
      case 'giggle':
        this.playGiggle(this.context, recipe, gainLevel);
        break;
      case 'fanfare':
        this.playFanfare(this.context, recipe, gainLevel);
        break;
      case 'tone':
      default:
        this.playTone(this.context, recipe, gainLevel);
        break;
    }
  }

  private playTone(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = recipe.waveform ?? 'triangle';
    osc.frequency.setValueAtTime(Math.max(30, recipe.startHz ?? 440), now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(30, recipe.endHz ?? 680),
      now + recipe.durationSec,
    );

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, volume), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + recipe.durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + recipe.durationSec + 0.02);
  }

  private playBuzz(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const now = ctx.currentTime;
    const startHz = Math.max(30, recipe.startHz ?? 180);
    const endHz = Math.max(30, recipe.endHz ?? 220);

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = recipe.waveform ?? 'sawtooth';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.linearRampToValueAtTime(endHz, now + recipe.durationSec);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(recipe.lfoHz ?? 24, now);
    const lfoDepth = Math.min(44, startHz * 0.14);
    lfoGain.gain.setValueAtTime(lfoDepth, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, volume), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + recipe.durationSec);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(recipe.filterHz ?? 2600, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + recipe.durationSec + 0.02);
    lfo.stop(now + recipe.durationSec + 0.02);

    // Optional upper harmonic layer (e.g. high-speed comic dentist drill whine!)
    if (recipe.harmonicRatio && recipe.harmonicRatio > 0) {
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(startHz * recipe.harmonicRatio, now);
      overtone.frequency.linearRampToValueAtTime(
        endHz * recipe.harmonicRatio,
        now + recipe.durationSec,
      );
      overGain.gain.setValueAtTime(0.35, now);
      overtone.connect(overGain);
      overGain.connect(filter);
      overtone.start(now);
      overtone.stop(now + recipe.durationSec + 0.02);
    }
  }

  /**
   * Layered cartoon lion roar: growling dual sawtooths (main + sub octave) + breath noise burst.
   */
  private playRoar(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const now = ctx.currentTime;
    const dur = recipe.durationSec;
    const startHz = Math.max(40, recipe.startHz ?? 150);
    const endHz = Math.max(32, recipe.endHz ?? 64);

    // Main growl + sub-octave rumble
    for (const [ratio, level] of [
      [1, volume * 0.65],
      [recipe.harmonicRatio ?? 0.5, volume * 0.55],
    ] as const) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(Math.max(30, startHz * ratio), now);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, endHz * ratio),
        now + dur,
      );
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(recipe.filterHz ?? 540, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.002, level), now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    // Filtered breath roar noise layer
    if (this.noiseBuffer && (recipe.noiseMix ?? 0.4) > 0) {
      this.playNoise(
        ctx,
        {
          ...recipe,
          filterHz: recipe.filterHz ?? 520,
        },
        volume * (recipe.noiseMix ?? 0.4),
      );
    }
  }

  /**
   * Cozy amplitude-modulated cat purr: warm low triangle tone pulsed by a 22Hz purr LFO.
   */
  private playPurr(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const now = ctx.currentTime;
    const dur = recipe.durationSec;

    const osc = ctx.createOscillator();
    const amGain = ctx.createGain();
    const masterGain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();

    osc.type = recipe.waveform ?? 'triangle';
    osc.frequency.setValueAtTime(Math.max(40, recipe.startHz ?? 86), now);
    osc.frequency.linearRampToValueAtTime(
      Math.max(40, recipe.endHz ?? 96),
      now + dur,
    );

    amGain.gain.setValueAtTime(0.55, now);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(recipe.lfoHz ?? 22, now);
    lfoDepth.gain.setValueAtTime(0.42, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(amGain.gain);

    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.002, volume),
      now + 0.06,
    );
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(amGain);
    amGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.02);
    lfo.stop(now + dur + 0.02);
  }

  /**
   * Playful bubbling water / suction / swallow pops + optional splash noise.
   */
  private playBubble(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const now = ctx.currentTime;
    const notes = recipe.notesHz ?? [420, 620, 520];
    const step = recipe.durationSec / Math.max(1, notes.length);

    notes.forEach((hz, idx) => {
      const start = now + idx * step * 0.8;
      const noteLen = step * 0.9;
      const attack = Math.min(0.01, noteLen * 0.35);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(Math.max(60, hz * 0.72), start);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(90, hz * 1.38),
        start + step * 0.85,
      );
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.002, volume * 0.75),
        start + attack,
      );
      gain.gain.exponentialRampToValueAtTime(0.001, start + noteLen);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + step);
    });

    if (this.noiseBuffer && (recipe.noiseMix ?? 0) > 0) {
      this.playNoise(ctx, recipe, volume * (recipe.noiseMix ?? 0.3));
    }
  }

  /**
   * Expressive cartoon vocal syllables (open-mouth "Aaah!" and cheeky tickle giggles).
   */
  private playGiggle(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const now = ctx.currentTime;
    const notes = recipe.notesHz ?? [480, 640, 560];
    const step = recipe.durationSec / Math.max(1, notes.length);
    const ratio = recipe.harmonicRatio ?? 1.25;

    notes.forEach((hz, idx) => {
      const start = now + idx * step * 0.88;
      const noteLen = step * 0.95;
      const attack = Math.min(0.014, noteLen * 0.35);
      for (const [mult, level] of [
        [1, volume * 0.75],
        [ratio, volume * 0.3],
      ] as const) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = recipe.waveform ?? 'sine';
        osc.frequency.setValueAtTime(Math.max(60, hz * mult * 0.92), start);
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(60, hz * mult * 1.12),
          start + step * 0.82,
        );
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(
          Math.max(0.002, level),
          start + attack,
        );
        gain.gain.exponentialRampToValueAtTime(0.001, start + noteLen);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + step);
      }
    });
  }

  /**
   * Two-voice harmonic cartoon fanfare with sparkling final bell chime.
   */
  private playFanfare(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const now = ctx.currentTime;
    const notes = recipe.notesHz ?? [523, 659, 784, 1046];
    const stepDur = recipe.durationSec / Math.max(1, notes.length);
    const ratio = recipe.harmonicRatio ?? 1.5;

    notes.forEach((hz, idx) => {
      const start = now + idx * stepDur * 0.85;
      const isLast = idx === notes.length - 1;
      const noteLen = isLast ? stepDur * 1.8 : stepDur * 1.1;
      const attack = Math.min(0.014, noteLen * 0.35);

      for (const [mult, wave, level] of [
        [1, recipe.waveform ?? 'triangle', volume * 0.72],
        [ratio, 'sine' as const, volume * 0.3],
      ] as const) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(Math.max(40, hz * mult), start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(
          Math.max(0.002, level),
          start + attack,
        );
        gain.gain.exponentialRampToValueAtTime(0.001, start + noteLen);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + noteLen + 0.02);
      }
    });
  }

  private playNoise(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    if (!this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(recipe.filterHz ?? 1600, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, volume), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + recipe.durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + recipe.durationSec + 0.02);
  }

  private playArpeggio(
    ctx: AudioContext,
    recipe: SoundRecipe,
    volume: number,
  ): void {
    const notes = recipe.notesHz ?? [523, 659, 784];
    const now = ctx.currentTime;
    const stepDur = recipe.durationSec / Math.max(1, notes.length);

    notes.forEach((hz, idx) => {
      const start = now + idx * stepDur * 0.85;
      const noteLen = stepDur * 1.15;
      const attack = Math.min(0.012, noteLen * 0.35);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = recipe.waveform ?? 'triangle';
      osc.frequency.setValueAtTime(Math.max(30, hz), start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.002, volume),
        start + attack,
      );
      gain.gain.exponentialRampToValueAtTime(0.001, start + noteLen);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + stepDur * 1.2);
    });
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.7));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      channel[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  destroy(): void {
    if (this.context) {
      const ctx = this.context;
      this.context = null;
      this.noiseBuffer = null;
      void ctx.close().catch(() => {});
    }
  }
}
