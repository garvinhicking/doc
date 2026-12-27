import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CAMERA_VIEW,
  computeTargetCamera,
  computeViewportMetrics,
  viewportToWorld,
} from '@core/input';
import {
  BIB_TRAY_POSITION,
  LAMP_ANCHORS,
  LAMP_CONTROL_ANCHORS,
  LAMP_CONTROL_HIT_RADIUS,
  LAMP_HEAD_HIT_RADIUS,
  MOUTH_AIM_CENTER,
  PracticeRoomState,
} from '@core/practiceRoom';
import { createPrng } from '@core/prng';
import { WORLD_HEIGHT, WORLD_WIDTH, distanceBetween } from '@core/types';

describe('Treatment Camera Zoom, Top-Lamp Clearance & Hidden-Lamp Ghost Guard', () => {
  it('zooms in strongly (>2x) in mobile portrait during treatment and resets cleanly when inactive', () => {
    const portraitZoom = computeTargetCamera('mobile-portrait', true);
    expect(portraitZoom.zoom).toBeGreaterThanOrEqual(2.0);
    expect(portraitZoom.focusX).toBe(960);

    const landscapeZoom = computeTargetCamera('mobile-landscape', true);
    expect(landscapeZoom.zoom).toBeGreaterThan(1.15);

    const desktopZoom = computeTargetCamera('desktop', true);
    expect(desktopZoom.zoom).toBeGreaterThan(1.15);

    expect(computeTargetCamera('mobile-portrait', false)).toEqual(
      DEFAULT_CAMERA_VIEW,
    );
    expect(computeTargetCamera('desktop', false)).toEqual(DEFAULT_CAMERA_VIEW);
  });

  it('maintains exact 1:1 viewportToWorld roundtrip parity at any zoom factor and clamps invalid/negative camera values', () => {
    const camera = computeTargetCamera('mobile-portrait', true);
    const metrics = computeViewportMetrics(393, 852, camera);

    // Center of viewport maps 1:1 to camera focus point
    const worldCenter = viewportToWorld(393 / 2, 852 / 2, metrics);
    expect(worldCenter.x).toBeCloseTo(camera.focusX, 3);
    expect(worldCenter.y).toBeCloseTo(camera.focusY, 3);

    // Default zoom=1 matches unzoomed centered letterboxing identically
    const mDefault = computeViewportMetrics(393, 852);
    const mExplicit = computeViewportMetrics(393, 852, DEFAULT_CAMERA_VIEW);
    expect(mExplicit).toEqual(mDefault);

    // Extreme, negative, and NaN zoom / out-of-bounds focus clamp safely
    const clampedHigh = computeViewportMetrics(800, 600, {
      zoom: 99,
      focusX: 960,
      focusY: 540,
    });
    expect(clampedHigh.scale).toBeCloseTo(
      computeViewportMetrics(800, 600).scale * 3,
      5,
    );

    const clampedNeg = computeViewportMetrics(800, 600, {
      zoom: -5,
      focusX: -999,
      focusY: 9999,
    });
    expect(clampedNeg.scale).toBeCloseTo(
      computeViewportMetrics(800, 600).scale,
      5,
    );
    const clampedCenter = viewportToWorld(400, 300, clampedNeg);
    expect(clampedCenter.x).toBeCloseTo(0, 3);
    expect(clampedCenter.y).toBeCloseTo(WORLD_HEIGHT, 3);
    expect(clampedCenter.x).toBeGreaterThanOrEqual(0);
    expect(clampedCenter.x).toBeLessThanOrEqual(WORLD_WIDTH);

    const clampedNaN = computeViewportMetrics(800, 600, {
      zoom: Number.NaN,
      focusX: Number.NaN,
      focusY: Number.NaN,
    });
    expect(clampedNaN).toEqual(computeViewportMetrics(800, 600));
  });

  it('places the top lamp and its control strictly above the head without overlapping hit radii', () => {
    expect(LAMP_ANCHORS.top.y).toBeLessThanOrEqual(80);
    expect(LAMP_CONTROL_ANCHORS.top.y).toBeLessThanOrEqual(80);
    expect(
      distanceBetween(LAMP_ANCHORS.top, LAMP_CONTROL_ANCHORS.top),
    ).toBeGreaterThan(LAMP_HEAD_HIT_RADIUS + LAMP_CONTROL_HIT_RADIUS);
  });

  it('ignores hidden lamp/control hitboxes once all 3 lamps are aimed while keeping unattached bib interactive', () => {
    const room = new PracticeRoomState(createPrng(77));
    for (const lamp of room.getSnapshot().lamps) {
      room.activateLampControl(lamp.slot);
      room.aimLampAt(lamp.slot, MOUTH_AIM_CENTER);
    }
    expect(room.getTreatmentReadiness().lightsOn).toBe(true);
    expect(room.getTreatmentReadiness().lightsAimed).toBe(true);

    // Taps & drags on all 3 hidden lamp heads and controls return null and never turn them off
    for (const lamp of room.getSnapshot().lamps) {
      expect(room.handleWorldTap(lamp.anchor)).toBeNull();
      expect(room.handleWorldTap(lamp.controlAnchor)).toBeNull();
      expect(
        room.handleWorldDrag(lamp.anchor, { x: 400, y: 400 }),
      ).toBeNull();
      expect(
        room.handleWorldDrag(lamp.controlAnchor, {
          x: lamp.controlAnchor.x,
          y: lamp.controlAnchor.y + 40,
        }),
      ).toBeNull();
    }
    expect(room.getSnapshot().lamps.every((l) => l.isOn && l.aimedAtMouth)).toBe(
      true,
    );

    // Unattached bib remains fully interactive even after lamps hide
    const bibTap = room.handleWorldTap(BIB_TRAY_POSITION);
    expect(bibTap?.kind).toBe('bib-attached');
    expect(room.getSnapshot().bib.attached).toBe(true);
  });
});
