import { describe, expect, it } from 'vitest';
import { SoundEngine } from '@audio/soundEngine';

interface MockSourceRecord {
  kind: 'osc' | 'buffer';
  startTime: number | null;
  stopTime: number | null;
  loop?: boolean;
  ramps: number[];
}

interface MockGainRecord {
  connected: boolean;
  ramps: number[];
}

function createMockAudioContext(): {
  ctx: AudioContext;
  records: MockSourceRecord[];
  gains: MockGainRecord[];
} {
  const records: MockSourceRecord[] = [];
  const gains: MockGainRecord[] = [];
  const makeParam = (ramps: number[]) => ({
    setValueAtTime: (_v: number, t: number) => ramps.push(t),
    linearRampToValueAtTime: (_v: number, t: number) => ramps.push(t),
    exponentialRampToValueAtTime: (_v: number, t: number) => ramps.push(t),
  });

  const ctx = {
    currentTime: 1.0,
    sampleRate: 44100,
    state: 'running',
    destination: {},
    createGain: () => {
      const rec: MockGainRecord = { connected: false, ramps: [] };
      gains.push(rec);
      return {
        gain: makeParam(rec.ramps),
        connect: () => {
          rec.connected = true;
        },
      };
    },
    createBiquadFilter: () => {
      const ramps: number[] = [];
      return {
        type: 'lowpass',
        frequency: makeParam(ramps),
        Q: makeParam(ramps),
        connect: () => {},
      };
    },
    createOscillator: () => {
      const rec: MockSourceRecord = {
        kind: 'osc',
        startTime: null,
        stopTime: null,
        ramps: [],
      };
      records.push(rec);
      return {
        type: 'sine',
        frequency: makeParam(rec.ramps),
        connect: () => {},
        start: (t = 0) => {
          rec.startTime = t;
        },
        stop: (t = 0) => {
          rec.stopTime = t;
        },
      };
    },
    createBuffer: (_ch: number, len: number, _sr: number) => ({
      getChannelData: () => new Float32Array(len),
    }),
    createBufferSource: () => {
      const rec: MockSourceRecord = {
        kind: 'buffer',
        startTime: null,
        stopTime: null,
        loop: false,
        ramps: [],
      };
      records.push(rec);
      return {
        buffer: null,
        set loop(v: boolean) {
          rec.loop = v;
        },
        get loop() {
          return Boolean(rec.loop);
        },
        connect: () => {},
        start: (t = 0) => {
          rec.startTime = t;
        },
        stop: (t = 0) => {
          rec.stopTime = t;
        },
      };
    },
    close: async () => {},
  } as unknown as AudioContext;

  return { ctx, records, gains };
}

describe('SoundEngine Procedural Web-Audio Safety', () => {
  it('starts and stops every oscillator/buffer source cleanly across all 9 recipe kinds with connected gains and monotonic ramps', () => {
    const engine = new SoundEngine();
    const { ctx, records, gains } = createMockAudioContext();
    const internals = engine as unknown as {
      context: AudioContext;
      noiseBuffer: AudioBuffer;
    };
    internals.context = ctx;
    internals.noiseBuffer = ctx.createBuffer(1, 1024, 44100);

    const allNineKindCues = [
      'tool:syringe', // tone
      'tool:dryer', // noise
      'tool:crown', // arpeggio
      'tool:drill', // buzz
      'special:lion-roar', // roar
      'special:cat-purr', // purr
      'tool:suction', // bubble
      'speech:tongue-out', // giggle
      'victory:fanfare', // fanfare
    ];

    for (const cue of allNineKindCues) {
      engine.playCue(cue, 0.9);
    }

    expect(records.length).toBeGreaterThan(15);
    for (const rec of records) {
      expect(rec.startTime).not.toBeNull();
      expect(rec.stopTime).not.toBeNull();
      expect(rec.stopTime!).toBeGreaterThan(rec.startTime!);
      if (rec.kind === 'buffer') {
        expect(rec.loop).toBe(true);
      }
      for (let i = 1; i < rec.ramps.length; i++) {
        expect(rec.ramps[i]!).toBeGreaterThanOrEqual(rec.ramps[i - 1]!);
      }
    }

    expect(gains.length).toBeGreaterThan(15);
    for (const g of gains) {
      expect(g.connected).toBe(true);
      for (let i = 1; i < g.ramps.length; i++) {
        expect(g.ramps[i]!).toBeGreaterThanOrEqual(g.ramps[i - 1]!);
      }
    }
  });
});
