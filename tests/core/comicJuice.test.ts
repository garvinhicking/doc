import { describe, expect, it } from 'vitest';
import {
  ComicPopupState,
  DEFAULT_POPUP_DURATION_MS,
  MAX_ACTIVE_POPUPS,
  computePopupTransform,
} from '@core/comicPopups';
import { GameEngine } from '@core/engine';
import { FACE_ZONES } from '@core/misuse';
import { createMouthObstacle } from '@core/obstacles';
import { PatientController } from '@core/patient';
import { BIB_TRAY_POSITION, MOUTH_AIM_CENTER } from '@core/practiceRoom';
import { createPrng } from '@core/prng';
import {
  MAX_POLAROID_DATA_URL_LENGTH,
  isValidPolaroidDataUrl,
} from '@core/session';

describe('Comic Juice: Onomatopoeia Popups, Squash-Bounce & Live Polaroids', () => {
  it('animates popup entry overshoot, upward float, fade-out, bounds, and deterministic removal', () => {
    const underflow = computePopupTransform(-50, DEFAULT_POPUP_DURATION_MS);
    const start = computePopupTransform(0, DEFAULT_POPUP_DURATION_MS);
    const peak = computePopupTransform(
      DEFAULT_POPUP_DURATION_MS * 0.18,
      DEFAULT_POPUP_DURATION_MS,
    );
    const late = computePopupTransform(
      DEFAULT_POPUP_DURATION_MS * 0.9,
      DEFAULT_POPUP_DURATION_MS,
    );
    const overflow = computePopupTransform(
      DEFAULT_POPUP_DURATION_MS * 2,
      DEFAULT_POPUP_DURATION_MS,
    );

    expect(underflow.alpha).toBe(1);
    expect(underflow.offsetY).toBeCloseTo(0, 4);
    expect(start.alpha).toBe(1);
    expect(start.offsetY).toBeCloseTo(0, 4);
    expect(peak.scale).toBeGreaterThan(1); // elastic easeOutBack overshoot
    expect(late.alpha).toBeLessThan(0.5);
    expect(late.offsetY).toBeLessThan(-75);
    expect(overflow.alpha).toBe(0);
    expect(overflow.offsetY).toBeCloseTo(-92, 4);

    const state = new ComicPopupState();
    const prng = createPrng(42);
    const spawned = state.spawn(
      { text: 'BLING!', style: 'happy', position: { x: 960, y: 585 } },
      prng,
      100,
    );
    expect(spawned).not.toBeNull();
    expect(state.getSnapshot()).toHaveLength(1);

    // No-op guards & snapshot immutability
    state.tick(0);
    state.tick(-10);
    state.tick(Number.NaN);
    expect(state.getSnapshot()[0]!.ageMs).toBe(0);

    const snap = state.getSnapshot();
    (snap[0] as { text: string }).text = 'MUTATED';
    expect(state.getSnapshot()[0]!.text).toBe('BLING!');

    state.tick(500);
    expect(state.getSnapshot()).toHaveLength(1);
    expect(state.getSnapshot()[0]!.offsetY).toBeLessThan(-40);

    state.tick(500);
    expect(state.getSnapshot()).toHaveLength(0);
  });

  it('clamps out-of-bounds and NaN popup spawns deterministically across equal seeds', () => {
    const a = new ComicPopupState();
    const b = new ComicPopupState();
    const pA = a.spawn(
      {
        text: 'SCHNURR!',
        style: 'happy',
        position: { x: Number.NaN, y: -200 },
      },
      createPrng(1234),
      Number.NaN,
    );
    const pB = b.spawn(
      {
        text: 'SCHNURR!',
        style: 'happy',
        position: { x: Number.NaN, y: -200 },
      },
      createPrng(1234),
      Number.NaN,
    );

    expect(pA).not.toBeNull();
    expect(pB).not.toBeNull();
    expect(pA!.x).toBe(pB!.x);
    expect(pA!.y).toBe(pB!.y);
    expect(pA!.rotationRad).toBe(pB!.rotationRad);
    expect(pA!.x).toBeGreaterThanOrEqual(185);
    expect(pA!.x).toBeLessThanOrEqual(1735);
    expect(pA!.y).toBeGreaterThanOrEqual(220);
    expect(pA!.y).toBeLessThanOrEqual(820);
  });

  it('enforces cooldown debouncing and hard MAX_ACTIVE_POPUPS cap under 120Hz bursts', () => {
    const state = new ComicPopupState();
    const prng = createPrng(99);

    // Rapid 120Hz burst with same cooldownKey produces only 1 popup
    let spawnedCount = 0;
    for (let i = 0; i < 20; i++) {
      const p = state.spawn(
        {
          text: 'PLATSCH!',
          style: 'water',
          position: { x: 960, y: 400 },
          cooldownKey: 'misuse:water-splash',
          cooldownMs: 380,
        },
        prng,
        i * 8.33,
      );
      if (p) spawnedCount++;
    }
    expect(spawnedCount).toBe(1);

    // Distinct keys still respect MAX_ACTIVE_POPUPS cap
    for (let i = 0; i < MAX_ACTIVE_POPUPS + 8; i++) {
      state.spawn(
        {
          text: `POP${i}!`,
          style: 'step',
          position: { x: 960, y: 500 },
          cooldownKey: `unique-${i}`,
          cooldownMs: 0,
        },
        prng,
        1000 + i,
      );
    }
    expect(state.getSnapshot()).toHaveLength(MAX_ACTIVE_POPUPS);
  });

  it('triggers comic popups and bounce across roars, purrs, pranks, bib, lamps, obstacles, and pirate gold tooth', () => {
    const engine = new GameEngine({ seed: 2026 });
    engine.startSession(
      { playerCount: 1, playerNames: ['Mira'] },
      { forceSpecial: 'lion' },
    );
    engine.patient.setObstacle(null);

    const advanceMs = (ms: number): void => {
      for (let t = 0; t < ms; t += 50) {
        engine.tick(Math.min(50, ms - t));
      }
    };

    // Lion roars on open-mouth -> ROAAAR! popup + full bounce
    engine.applySpeechCommand('open-mouth');
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'ROAAAR!')).toBe(
      true,
    );
    expect(engine.getPatientSnapshot().animation.bounceEnergy).toBe(1);

    // Water splash in face -> PLATSCH! popup
    advanceMs(400);
    engine.applyToolAt('water-spray', FACE_ZONES.leftEye, 0.5);
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'PLATSCH!')).toBe(
      true,
    );

    // Bib tap -> KLIPP! popup
    engine.handlePointerSamples([
      { pointerId: 1, x: BIB_TRAY_POSITION.x, y: BIB_TRAY_POSITION.y, phase: 'down', timestampMs: 10 },
      { pointerId: 1, x: BIB_TRAY_POSITION.x, y: BIB_TRAY_POSITION.y, phase: 'up', timestampMs: 30 },
    ]);
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'KLIPP!')).toBe(
      true,
    );

    // Cat purrs on reassure -> SCHNURR! popup, and obstacle pull -> PLOPP!/WEG!
    engine.advanceToNextPatient({ forceSpecial: 'cat' });
    expect(engine.getPopupsSnapshot()).toHaveLength(0);
    engine.applySpeechCommand('reassure');
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'SCHNURR!')).toBe(
      true,
    );

    const candy = createMouthObstacle('giant-lollipop');
    engine.patient.setObstacle(candy);
    engine.handlePointerSamples([
      { pointerId: 1, x: candy.anchor.x, y: candy.anchor.y, phase: 'down', timestampMs: 10 },
      { pointerId: 1, x: candy.anchor.x, y: candy.anchor.y, phase: 'up', timestampMs: 30 },
    ]);
    engine.handlePointerSamples([
      { pointerId: 1, x: candy.anchor.x, y: candy.anchor.y, phase: 'down', timestampMs: 50 },
      { pointerId: 1, x: candy.anchor.x, y: candy.anchor.y, phase: 'up', timestampMs: 70 },
    ]);
    expect(
      engine
        .getPopupsSnapshot()
        .some((p) => p.text === 'PLOPP!' || p.text === 'WEG!'),
    ).toBe(true);

    // Shaving a long-beard obstacle after cooldown -> SCHNIPP!
    advanceMs(400);
    const beard = createMouthObstacle('long-beard');
    engine.patient.setObstacle(beard);
    engine.applyToolAt('shaver', beard.anchor, 1.2);
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'SCHNIPP!')).toBe(
      true,
    );

    // Turning on & aiming all 3 lamps -> HELL! (also triggers when toggling an already-aimed lamp back on)
    const room = engine.getPracticeRoomSnapshot();
    for (const lamp of room.lamps) {
      engine.handlePointerSamples([
        { pointerId: 1, x: lamp.controlAnchor.x, y: lamp.controlAnchor.y, phase: 'down', timestampMs: 10 },
        { pointerId: 1, x: lamp.controlAnchor.x, y: lamp.controlAnchor.y, phase: 'up', timestampMs: 30 },
      ]);
      engine.handlePointerSamples([
        { pointerId: 1, x: lamp.anchor.x, y: lamp.anchor.y, phase: 'down', timestampMs: 50 },
        { pointerId: 1, x: MOUTH_AIM_CENTER.x, y: MOUTH_AIM_CENTER.y, phase: 'move', timestampMs: 80 },
        { pointerId: 1, x: MOUTH_AIM_CENTER.x, y: MOUTH_AIM_CENTER.y, phase: 'up', timestampMs: 100 },
      ]);
    }
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'HELL!')).toBe(
      true,
    );

    // Let popups expire, toggle lamp 0 off & back on -> HELL! fires via lamp-control too
    advanceMs(1100);
    const lamp0 = engine.getPracticeRoomSnapshot().lamps[0]!;
    engine.handlePointerSamples([
      { pointerId: 1, x: lamp0.controlAnchor.x, y: lamp0.controlAnchor.y, phase: 'down', timestampMs: 10 },
      { pointerId: 1, x: lamp0.controlAnchor.x, y: lamp0.controlAnchor.y, phase: 'up', timestampMs: 30 },
    ]);
    engine.handlePointerSamples([
      { pointerId: 1, x: lamp0.controlAnchor.x, y: lamp0.controlAnchor.y, phase: 'down', timestampMs: 50 },
      { pointerId: 1, x: lamp0.controlAnchor.x, y: lamp0.controlAnchor.y, phase: 'up', timestampMs: 70 },
    ]);
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'HELL!')).toBe(
      true,
    );

    // Starting a new session resets active popups; Pirate gold tooth cure emits GOLD!
    engine.startSession(
      { playerCount: 1, playerNames: ['Mira'] },
      { forceSpecial: 'pirate' },
    );
    expect(engine.getPopupsSnapshot()).toHaveLength(0);
    engine.patient.setObstacle(null);
    const pirateRoom = engine.getPracticeRoomSnapshot();
    for (const lamp of pirateRoom.lamps) {
      engine.handlePointerSamples([
        { pointerId: 1, x: lamp.controlAnchor.x, y: lamp.controlAnchor.y, phase: 'down', timestampMs: 10 },
        { pointerId: 1, x: lamp.controlAnchor.x, y: lamp.controlAnchor.y, phase: 'up', timestampMs: 30 },
      ]);
      engine.handlePointerSamples([
        { pointerId: 1, x: lamp.anchor.x, y: lamp.anchor.y, phase: 'down', timestampMs: 50 },
        { pointerId: 1, x: MOUTH_AIM_CENTER.x, y: MOUTH_AIM_CENTER.y, phase: 'move', timestampMs: 80 },
        { pointerId: 1, x: MOUTH_AIM_CENTER.x, y: MOUTH_AIM_CENTER.y, phase: 'up', timestampMs: 100 },
      ]);
    }
    engine.applySpeechCommand('open-mouth');
    const goldItem = engine
      .getTreatmentSnapshot()
      .items.find((i) => i.resultVisual === 'gold-tooth');
    expect(goldItem).toBeDefined();
    for (const step of goldItem!.steps) {
      engine.applyToolAt(step.toolId, goldItem!.anchor, 1.5);
    }
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'GOLD!')).toBe(
      true,
    );
  });

  it('decays patient squash-&-stretch bounce identically across 60Hz/120Hz and guards invalid intensities', () => {
    const prng60 = createPrng(7);
    const prng120 = createPrng(7);
    const p60 = new PatientController(prng60);
    const p120 = new PatientController(prng120);

    // Invalid/negative intensities are ignored; > 1 clamps to 1; weaker trigger does not overwrite stronger
    p60.triggerBounce(Number.NaN);
    p60.triggerBounce(-0.5);
    expect(p60.getSnapshot().animation.bounceEnergy).toBe(0);

    p60.triggerBounce(5);
    expect(p60.getSnapshot().animation.bounceEnergy).toBe(1);
    p60.triggerBounce(0.3);
    expect(p60.getSnapshot().animation.bounceEnergy).toBe(1);

    p120.triggerBounce(1);

    // Simulate 275ms (half of 550ms decay) at 60Hz vs 120Hz
    for (let i = 0; i < 16; i++) {
      p60.tick(275 / 16, prng60, 0);
    }
    for (let i = 0; i < 32; i++) {
      p120.tick(275 / 32, prng120, 0);
    }
    expect(p60.getSnapshot().animation.bounceEnergy).toBeCloseTo(0.5, 4);
    expect(p120.getSnapshot().animation.bounceEnergy).toBeCloseTo(0.5, 4);

    // Remaining 300ms decays cleanly to exact 0
    for (let i = 0; i < 20; i++) {
      p60.tick(15, prng60, 0);
      p120.tick(15, prng120, 0);
    }
    expect(p60.getSnapshot().animation.bounceEnergy).toBe(0);
    expect(p120.getSnapshot().animation.bounceEnergy).toBe(0);
  });

  it('validates and attaches live Polaroid thumbnails while rejecting unsafe or oversized URLs', () => {
    const validJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
    const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
    const validWebp = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAv';
    const oversized = `data:image/png;base64,${'A'.repeat(MAX_POLAROID_DATA_URL_LENGTH)}`;

    expect(isValidPolaroidDataUrl(validJpeg)).toBe(true);
    expect(isValidPolaroidDataUrl(validPng)).toBe(true);
    expect(isValidPolaroidDataUrl(validWebp)).toBe(true);
    expect(isValidPolaroidDataUrl('data:image/png;base64,')).toBe(false);
    expect(isValidPolaroidDataUrl(oversized)).toBe(false);
    expect(isValidPolaroidDataUrl('javascript:alert(1)')).toBe(false);
    expect(isValidPolaroidDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(
      false,
    );
    expect(isValidPolaroidDataUrl('https://example.com/pic.png')).toBe(false);

    const engine = new GameEngine({ seed: 55 });
    engine.startSession({ playerCount: 1, playerNames: ['Lea'] });
    const added = engine.recordHealedPatient(engine.patient.toPolaroidInput());

    let updatedEvents = 0;
    engine.events.on('gallery:updated', () => {
      updatedEvents++;
    });

    // Unsafe URL rejected
    expect(
      engine.attachPolaroidThumbnail(added.id, 'javascript:alert(1)'),
    ).toBe(false);
    expect(updatedEvents).toBe(0);

    // Unknown ID rejected
    expect(engine.attachPolaroidThumbnail('polaroid-999', validJpeg)).toBe(
      false,
    );
    expect(updatedEvents).toBe(0);

    // Valid JPEG accepted and persisted
    expect(engine.attachPolaroidThumbnail(added.id, validJpeg)).toBe(true);
    expect(updatedEvents).toBe(1);
    expect(engine.getSessionSnapshot().practiceWall[0]?.thumbnailDataUrl).toBe(
      validJpeg,
    );
  });
});
