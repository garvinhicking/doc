import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import {
  DEFAULT_PLAYER_NAMES,
  MAX_PLAYER_NAME_LENGTH,
  PLAYER_COLORS,
  sanitizePlayerName,
} from '@core/session';

const SAMPLE_PATIENT = {
  patientLabel: 'Löwe Leo',
  species: 'lion',
  backgroundColorHex: '#ff9f1c',
  visualSummary: {
    skinHex: '#f4a261',
    hairHex: '#9b2226',
    accentHex: '#ffd60a',
    specialIcon: 'lion',
  },
} as const;

describe('Session & Practice Wall (Polaroid Gallery)', () => {
  it('starts a 1-player session directly in playing phase and exposes updated phase inside session:started', () => {
    const engine = new GameEngine({ seed: 100 });
    let phaseDuringStartedEvent: string | null = null;
    engine.events.on('session:started', () => {
      phaseDuringStartedEvent = engine.getPhase();
    });

    const snapshot = engine.startSession({ playerCount: 1 });

    expect(engine.getPhase()).toBe('playing');
    expect(phaseDuringStartedEvent).toBe('playing');
    expect(snapshot.started).toBe(true);
    expect(snapshot.playerCount).toBe(1);
    expect(snapshot.players).toHaveLength(1);
    expect(snapshot.players[0]?.name).toBe(DEFAULT_PLAYER_NAMES[0]);
    expect(snapshot.allowAdultExtras).toBe(true);
    expect(snapshot.patientNumber).toBe(1);
    expect(snapshot.practiceWall).toEqual([]);
  });

  it('sanitizes 2-player names, assigns distinct colors, and starts in handoff phase', () => {
    const engine = new GameEngine({ seed: 200 });
    const snapshot = engine.startSession({
      playerCount: 2,
      playerNames: ['  Mia   Marie\t\n ', '   '],
      allowAdultExtras: false,
    });

    expect(engine.getPhase()).toBe('handoff');
    expect(snapshot.allowAdultExtras).toBe(false);
    expect(snapshot.players).toHaveLength(2);
    expect(snapshot.players[0]?.name).toBe('Mia Marie');
    expect(snapshot.players[1]?.name).toBe(DEFAULT_PLAYER_NAMES[1]);
    expect(snapshot.players[0]?.colorHex).toBe(PLAYER_COLORS[0]);
    expect(snapshot.players[1]?.colorHex).toBe(PLAYER_COLORS[1]);
    expect(snapshot.players[0]?.colorHex).not.toBe(snapshot.players[1]?.colorHex);

    expect(sanitizePlayerName(undefined, 0)).toBe(DEFAULT_PLAYER_NAMES[0]);
    expect(sanitizePlayerName('   ', 1)).toBe(DEFAULT_PLAYER_NAMES[1]);
    expect(sanitizePlayerName('A'.repeat(40), 0)).toHaveLength(MAX_PLAYER_NAME_LENGTH);

    engine.confirmHandoff();
    expect(engine.getPhase()).toBe('playing');
    // Calling confirmHandoff outside 'handoff' is a safe no-op
    engine.confirmHandoff();
    expect(engine.getPhase()).toBe('playing');
  });

  it('alternates players in 2-player mode, tags Polaroids with distinct tilts, and guards invalid phase advances', () => {
    const engine = new GameEngine({ seed: 300 });
    const events: CoreEvent[] = [];
    engine.events.onAny((ev) => events.push(ev));

    // Guard before session start
    expect(() => engine.advanceToNextPatient()).toThrow();

    engine.startSession({
      playerCount: 2,
      playerNames: ['Lina', 'Ben'],
    });
    engine.confirmHandoff();

    // Guard: advancing during 'playing' in 2-player mode throws WITHOUT mutating state or emitting turnChanged
    expect(() => engine.advanceToNextPatient()).toThrow();
    expect(engine.session.getActivePlayer().name).toBe('Lina');
    expect(engine.getSessionSnapshot().patientNumber).toBe(1);
    expect(events.some((e) => e.type === 'session:turnChanged')).toBe(false);

    // Patient 1 healed by Lina
    const p1 = engine.recordHealedPatient(SAMPLE_PATIENT);
    expect(p1.healedByPlayerId).toBe(0);
    expect(p1.healedByName).toBe('Lina');
    expect(p1.healedByColorHex).toBe(PLAYER_COLORS[0]);

    const addedEvent = events.find((e) => e.type === 'gallery:added');
    expect(addedEvent).toBeDefined();
    if (addedEvent?.type === 'gallery:added') {
      expect(addedEvent.totalCount).toBe(1);
    }

    engine.transitionTo('victory');
    engine.advanceToNextPatient();

    // Turn switches to Ben with handoff screen
    expect(engine.getPhase()).toBe('handoff');
    expect(engine.session.getActivePlayer().name).toBe('Ben');
    expect(events.some((e) => e.type === 'session:turnChanged')).toBe(true);

    engine.confirmHandoff();
    const p2 = engine.recordHealedPatient({
      ...SAMPLE_PATIENT,
      patientLabel: 'Pirat Piet',
      species: 'pirate',
      visualSummary: {
        ...SAMPLE_PATIENT.visualSummary,
        hasGoldTooth: true,
      },
    });
    expect(p2.healedByPlayerId).toBe(1);
    expect(p2.healedByName).toBe('Ben');
    expect(p2.healedByColorHex).toBe(PLAYER_COLORS[1]);

    // Turn alternates back to Lina
    engine.transitionTo('victory');
    engine.advanceToNextPatient();
    expect(engine.session.getActivePlayer().name).toBe('Lina');

    const wall = engine.getSessionSnapshot().practiceWall;
    expect(wall).toHaveLength(2);
    expect(engine.getSessionSnapshot().players[0]?.healedCount).toBe(1);
    expect(engine.getSessionSnapshot().players[1]?.healedCount).toBe(1);
  });

  it('produces non-colliding alternating Polaroid tilts, scales all 5 difficulty tiers, and replays deterministically', () => {
    const runHistory = (seed: number) => {
      const engine = new GameEngine({ seed });
      engine.startSession({ playerCount: 1 });
      const levels: number[] = [engine.session.getDifficultyLevel()];
      const tilts: number[] = [];

      for (let i = 0; i < 11; i++) {
        const entry = engine.recordHealedPatient(SAMPLE_PATIENT);
        tilts.push(entry.tiltDeg);
        levels.push(engine.session.getDifficultyLevel());
        engine.transitionTo('victory');
        engine.advanceToNextPatient();
      }

      return { levels, tilts, patientNumber: engine.getSessionSnapshot().patientNumber };
    };

    const runA = runHistory(4444);
    const runB = runHistory(4444);

    expect(runA).toEqual(runB);
    expect(runA.patientNumber).toBe(12);
    expect(runA.levels).toEqual([1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 5]);

    for (let i = 1; i < runA.tilts.length; i++) {
      expect(runA.tilts[i]).not.toBe(runA.tilts[i - 1]);
      expect(Math.sign(runA.tilts[i] as number)).not.toBe(
        Math.sign(runA.tilts[i - 1] as number),
      );
    }
  });

  it('handles gallery open/close from all active phases, ignores setup gallery open, and restarts cleanly without flicker', () => {
    const engine = new GameEngine({ seed: 500 });
    const phases: string[] = [];
    engine.events.on('phase:changed', (ev) => phases.push(`${ev.previous}->${ev.next}`));

    // Opening gallery from setup is a no-op
    engine.openGallery();
    expect(engine.getPhase()).toBe('setup');

    engine.startSession({ playerCount: 2, playerNames: ['A', 'B'] });
    engine.openGallery();
    expect(engine.getPhase()).toBe('gallery');
    engine.closeGallery();
    expect(engine.getPhase()).toBe('handoff');

    engine.confirmHandoff();
    engine.recordHealedPatient(SAMPLE_PATIENT);

    // Snapshot immutability check
    const snap = engine.getSessionSnapshot();
    expect(snap.practiceWall).toHaveLength(1);

    engine.transitionTo('victory');
    engine.openGallery();
    engine.closeGallery();
    expect(engine.getPhase()).toBe('victory');

    // Restarting from victory transitions directly to playing without flickering through setup
    phases.length = 0;
    engine.startSession({ playerCount: 1 });
    expect(phases).toEqual(['victory->playing']);
    expect(engine.getSessionSnapshot().practiceWall).toEqual([]);
  });
});
