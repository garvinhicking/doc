import { Container, Graphics } from 'pixi.js';
import type { PatientProfile } from '@core/patient';
import type { VictoryCelebrationSnapshot } from '@core/victory';
import {
  COMIC_COLORS,
  COMIC_INK,
  COMIC_OUTLINE_MEDIUM,
  COMIC_OUTLINE_THICK,
  computeCelTones,
  parseHexColor,
} from './comicPalette';
import { drawCelCircle } from './comicPrimitives';

const DISCO_RAY_COLORS = [
  0xff2a55,
  0xffd60a,
  0x00bbf9,
  0x06d6a0,
  0x9b5de5,
  0xff7b00,
] as const;

/**
 * Renders the exuberant 3-tone cel-shaded 2D Comic Victory Celebration:
 * - Descending spinning glossy disco ball + rainbow party beams
 * - Falling multicolored comic confetti
 * - Sparkling tooth glints across the gleaming grin
 * - Smooth curved matching cheering arms springing joyfully upward!
 */
export class VictoryRenderer {
  private readonly armsGfx = new Graphics();
  private readonly partyGfx = new Graphics();

  constructor(bodyLayer: Container, effectsLayer: Container) {
    bodyLayer.addChild(this.armsGfx);
    effectsLayer.addChild(this.partyGfx);
  }

  render(
    victory: VictoryCelebrationSnapshot,
    patient: PatientProfile,
  ): void {
    this.armsGfx.clear();
    this.partyGfx.clear();
    if (!victory.active) return;

    this.drawCheeringArms(victory, patient);
    this.drawDiscoBall(victory);
    this.drawToothSparkles(victory);
    this.drawConfetti(victory);
  }

  private drawCheeringArms(
    victory: VictoryCelebrationSnapshot,
    patient: PatientProfile,
  ): void {
    const skin = parseHexColor(patient.appearance.skinColorHex, 0xffdbb4);
    const shirt = parseHexColor(patient.appearance.shirtColorHex, 0x3a86ff);
    const skinTones = computeCelTones(skin);
    const shirtTones = computeCelTones(shirt);
    const lift = victory.armLift;
    const wave = Math.sin(victory.armWaveRad) * 34;

    for (const side of [-1, 1] as const) {
      const shoulderX = 960 + side * 255;
      const shoulderY = 855;
      const elbowX = 960 + side * (365 + lift * 45);
      const elbowY = 820 - lift * 215;
      const handX = 960 + side * (405 + lift * 25) + side * wave;
      const handY = 760 - lift * 440 + Math.abs(wave) * 0.4;

      // Smooth curved sleeve with 3-tone shadow & highlight stripes
      this.armsGfx
        .moveTo(shoulderX, shoulderY)
        .quadraticCurveTo(
          (shoulderX + elbowX) / 2 + side * 24,
          (shoulderY + elbowY) / 2 + 16,
          elbowX,
          elbowY,
        )
        .stroke({ color: COMIC_INK, width: 78, cap: 'round', join: 'round' });
      this.armsGfx
        .moveTo(shoulderX, shoulderY)
        .quadraticCurveTo(
          (shoulderX + elbowX) / 2 + side * 24,
          (shoulderY + elbowY) / 2 + 16,
          elbowX,
          elbowY,
        )
        .stroke({ color: shirtTones.base, width: 60, cap: 'round', join: 'round' });
      this.armsGfx
        .moveTo(shoulderX, shoulderY + 14)
        .quadraticCurveTo(
          (shoulderX + elbowX) / 2 + side * 30,
          (shoulderY + elbowY) / 2 + 30,
          elbowX,
          elbowY + 12,
        )
        .stroke({ color: shirtTones.shadow, width: 16, cap: 'round', alpha: 0.72 });
      this.armsGfx
        .moveTo(shoulderX, shoulderY - 12)
        .quadraticCurveTo(
          (shoulderX + elbowX) / 2 + side * 12,
          (shoulderY + elbowY) / 2,
          elbowX,
          elbowY - 10,
        )
        .stroke({ color: shirtTones.highlight, width: 14, cap: 'round', alpha: 0.65 });

      // Smooth curved forearm with 3-tone shadow & cel highlight
      this.armsGfx
        .moveTo(elbowX, elbowY)
        .quadraticCurveTo(
          (elbowX + handX) / 2 + side * 14,
          (elbowY + handY) / 2,
          handX,
          handY,
        )
        .stroke({ color: COMIC_INK, width: 64, cap: 'round', join: 'round' });
      this.armsGfx
        .moveTo(elbowX, elbowY)
        .quadraticCurveTo(
          (elbowX + handX) / 2 + side * 14,
          (elbowY + handY) / 2,
          handX,
          handY,
        )
        .stroke({ color: skinTones.base, width: 48, cap: 'round', join: 'round' });
      this.armsGfx
        .moveTo(elbowX + side * 10, elbowY + 8)
        .quadraticCurveTo(
          (elbowX + handX) / 2 + side * 22,
          (elbowY + handY) / 2 + 8,
          handX + side * 10,
          handY + 6,
        )
        .stroke({ color: skinTones.shadow, width: 14, cap: 'round', alpha: 0.68 });
      this.armsGfx
        .moveTo(elbowX - side * 8, elbowY - 8)
        .lineTo(handX - side * 8, handY)
        .stroke({ color: skinTones.highlight, width: 10, cap: 'round', alpha: 0.6 });

      // Unified 2-pass cel-shaded waving cartoon hand (3 fingers + thumb integrated seamlessly!)
      const palmY = handY - 12;
      const thumbX = handX - side * 38;
      const thumbY = palmY - 2;
      const fingerSpecs = [
        { x: handX - 20, y: palmY - 38, rx: 12.5, ry: 22 },
        { x: handX, y: palmY - 44, rx: 13, ry: 25 },
        { x: handX + 20, y: palmY - 38, rx: 12.5, ry: 22 },
      ];
      // Pass 1: Unified outer ink outline
      for (const f of fingerSpecs) {
        this.armsGfx
          .ellipse(f.x, f.y, f.rx + COMIC_OUTLINE_MEDIUM, f.ry + COMIC_OUTLINE_MEDIUM)
          .fill({ color: COMIC_INK });
      }
      this.armsGfx
        .ellipse(thumbX, thumbY, 18 + COMIC_OUTLINE_MEDIUM, 12 + COMIC_OUTLINE_MEDIUM)
        .fill({ color: COMIC_INK });
      this.armsGfx
        .circle(handX, palmY, 40 + COMIC_OUTLINE_THICK)
        .fill({ color: COMIC_INK });
      // Pass 2: Seamless skin base across palm, fingers & thumb
      for (const f of fingerSpecs) {
        this.armsGfx.ellipse(f.x, f.y, f.rx, f.ry).fill({ color: skinTones.base });
      }
      this.armsGfx.ellipse(thumbX, thumbY, 18, 12).fill({ color: skinTones.base });
      this.armsGfx.circle(handX, palmY, 40).fill({ color: skinTones.base });
      // Pass 3: Soft 3-tone shading (shadow crescent + highlights + subtle finger crease lines)
      this.armsGfx
        .ellipse(handX + 12, palmY + 14, 28, 22)
        .fill({ color: skinTones.shadow, alpha: 0.55 });
      this.armsGfx
        .ellipse(handX - 14, palmY - 14, 16, 10)
        .fill({ color: skinTones.highlight, alpha: 0.72 });
      for (const f of fingerSpecs) {
        this.armsGfx
          .ellipse(f.x - 3, f.y - 8, 5, 8)
          .fill({ color: skinTones.highlight, alpha: 0.65 });
      }
      // Subtle knuckle/finger divider ticks
      for (const dx of [-10, 10]) {
        this.armsGfx
          .moveTo(handX + dx, palmY - 34)
          .lineTo(handX + dx, palmY - 18)
          .stroke({ color: COMIC_INK, width: 3.5, cap: 'round' });
      }
    }
  }

  private drawDiscoBall(victory: VictoryCelebrationSnapshot): void {
    const cx = 960;
    const bounce = Math.sin(victory.discoBallDrop * Math.PI) * 26;
    const cy =
      -90 +
      victory.discoBallDrop * 205 +
      (victory.discoBallDrop < 1 ? bounce : 0);
    const radius = 74;

    for (let i = 0; i < DISCO_RAY_COLORS.length; i++) {
      const a =
        victory.discoRotationRad + (i * Math.PI * 2) / DISCO_RAY_COLORS.length;
      const spread = 0.14;
      const len = 1180;
      this.partyGfx
        .poly([
          cx,
          cy,
          cx + Math.cos(a - spread) * len,
          cy + Math.sin(a - spread) * len,
          cx + Math.cos(a + spread) * len,
          cy + Math.sin(a + spread) * len,
        ])
        .fill({ color: DISCO_RAY_COLORS[i]!, alpha: 0.14 });
    }

    this.partyGfx
      .moveTo(cx, 0)
      .lineTo(cx, cy - radius)
      .stroke({ color: COMIC_INK, width: 10 });

    drawCelCircle(this.partyGfx, cx, cy, radius, 0xdbe4ee, COMIC_OUTLINE_THICK);

    for (let row = -2; row <= 2; row++) {
      const ty = cy + row * 24;
      const halfSpan = Math.sqrt(Math.max(0, radius * radius - row * row * 576));
      for (let col = -3; col <= 3; col++) {
        const shift = ((victory.discoRotationRad * 35) % 24) - 12;
        const tx = cx + col * 24 + shift;
        if (Math.abs(tx - cx) + 10 < halfSpan) {
          const tileColor =
            Math.abs(row + col) % 3 === 0
              ? 0xffffff
              : Math.abs(row + col) % 3 === 1
                ? 0x90e0ef
                : 0xffd60a;
          this.partyGfx
            .roundRect(tx - 8, ty - 8, 16, 16, 3)
            .fill({ color: tileColor })
            .stroke({ color: COMIC_INK, width: 2.5 });
        }
      }
    }

    // Glossy spherical specular arc over mosaic tiles for crisp 3D disco-ball sheen
    this.partyGfx
      .moveTo(cx - 46, cy - 18)
      .quadraticCurveTo(cx - 34, cy - 52, cx + 2, cy - 52)
      .stroke({ color: 0xffffff, width: 10, cap: 'round', alpha: 0.8 });
    this.partyGfx
      .circle(cx - 24, cy - 28, 7)
      .fill({ color: 0xffffff, alpha: 0.85 });
  }

  private drawToothSparkles(victory: VictoryCelebrationSnapshot): void {
    for (const sp of victory.toothSparkles) {
      if (sp.scale <= 0.1) continue;
      const outer = 28 * sp.scale;
      const inner = 8 * sp.scale;
      const pts: number[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? outer : inner;
        pts.push(sp.x + Math.cos(a) * r, sp.y + Math.sin(a) * r);
      }
      this.partyGfx
        .poly(pts)
        .fill({ color: COMIC_COLORS.yellowPop })
        .stroke({ color: COMIC_INK, width: 3, join: 'round' });
      this.partyGfx.circle(sp.x, sp.y, inner * 0.7).fill({ color: 0xffffff });
    }
  }

  private drawConfetti(victory: VictoryCelebrationSnapshot): void {
    for (const c of victory.confetti) {
      const col = parseHexColor(c.colorHex, COMIC_COLORS.yellowPop);
      const cos = Math.cos(c.rotationRad);
      const sin = Math.sin(c.rotationRad);
      const hw = c.size * 0.6;
      const hh = c.size * 0.34;

      if (c.shape === 'star') {
        const pts: number[] = [];
        for (let i = 0; i < 8; i++) {
          const a = c.rotationRad + (i * Math.PI) / 4;
          const r = i % 2 === 0 ? c.size * 0.65 : c.size * 0.28;
          pts.push(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
        }
        this.partyGfx
          .poly(pts)
          .fill({ color: col })
          .stroke({ color: COMIC_INK, width: 2.5, join: 'round' });
      } else {
        const corners = [
          [-hw, -hh],
          [hw, -hh],
          [hw, hh],
          [-hw, hh],
        ] as const;
        const pts: number[] = [];
        for (const [lx, ly] of corners) {
          pts.push(c.x + lx * cos - ly * sin, c.y + lx * sin + ly * cos);
        }
        this.partyGfx
          .poly(pts)
          .fill({ color: col })
          .stroke({
            color: COMIC_INK,
            width: COMIC_OUTLINE_MEDIUM * 0.45,
            join: 'round',
          });
      }
    }
  }
}
