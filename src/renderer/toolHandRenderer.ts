import { Container, Graphics } from 'pixi.js';
import type { ToolId } from '@core/tools';
import type { ToolTraySnapshot } from '@core/toolTray';
import {
  COMIC_COLORS,
  COMIC_INK,
  COMIC_OUTLINE_MEDIUM,
  COMIC_OUTLINE_THICK,
  computeCelTones,
} from './comicPalette';
import { drawCelCircle, drawCelEllipse, drawSmoothTeardrop } from './comicPrimitives';

/**
 * Renders the animated, smoothly 3-tone cel-shaded comic dentist gloved hand
 * holding any of the 24 distinct comic tools on `stage.layers.hand`,
 * complete with tailored, exaggerated comic action animations.
 */
export class ToolHandRenderer {
  private readonly layer: Container;
  private readonly gfx = new Graphics();

  constructor(handLayer: Container) {
    this.layer = handLayer;
    this.layer.addChild(this.gfx);
  }

  render(tray: ToolTraySnapshot, elapsedMs: number): void {
    this.gfx.clear();
    if (!tray.activeToolId) return;

    const { x, y } = tray.handPosition;
    const toolId = tray.activeToolId;
    const intensity = tray.useIntensity;
    const phase = tray.actionPhaseRad;

    const jitter =
      intensity > 0.05
        ? Math.sin(phase * 3.5) *
          (toolId === 'drill' || toolId === 'shaver' ? 9 : 5) *
          intensity
        : 0;
    const tx = x + jitter;
    const ty = y + Math.cos(phase * 2.5) * 4 * intensity;

    if (intensity > 0.08) {
      this.drawToolActionFx(toolId, tx, ty, intensity, elapsedMs, phase);
    }

    this.drawToolBody(toolId, tx, ty, intensity, phase, elapsedMs);
    this.drawComicHand(tx + 78, ty + 82);
  }

  private drawComicHand(hx: number, hy: number): void {
    const sleeveTones = computeCelTones(COMIC_COLORS.tealPop);

    const traceSleeve = (g: Graphics): void => {
      g.moveTo(hx + 28, hy + 28)
        .quadraticCurveTo(hx + 104, hy + 82, hx + 170, hy + 148)
        .quadraticCurveTo(hx + 150, hy + 195, hx + 106, hy + 218)
        .quadraticCurveTo(hx + 34, hy + 152, hx - 12, hy + 78)
        .closePath();
    };
    traceSleeve(this.gfx);
    this.gfx.fill({ color: sleeveTones.base });
    this.gfx
      .moveTo(hx - 4, hy + 82)
      .quadraticCurveTo(hx + 46, hy + 146, hx + 114, hy + 206)
      .stroke({ color: sleeveTones.shadow, width: 18, cap: 'round', alpha: 0.68 });
    this.gfx
      .moveTo(hx + 32, hy + 42)
      .quadraticCurveTo(hx + 94, hy + 94, hx + 150, hy + 154)
      .stroke({ color: sleeveTones.highlight, width: 12, cap: 'round', alpha: 0.7 });
    traceSleeve(this.gfx);
    this.gfx.stroke({
      color: COMIC_INK,
      width: COMIC_OUTLINE_THICK,
      join: 'round',
    });

    drawCelEllipse(
      this.gfx,
      hx + 24,
      hy + 46,
      44,
      28,
      0xffffff,
      COMIC_OUTLINE_MEDIUM,
    );
    drawCelCircle(this.gfx, hx, hy, 45, 0xfffdf7, COMIC_OUTLINE_THICK);

    for (let i = 0; i < 3; i++) {
      drawCelEllipse(
        this.gfx,
        hx - 24 + i * 16,
        hy - 18 + i * 14,
        18,
        13.5,
        0xfffdf7,
        5,
      );
    }
    drawCelEllipse(this.gfx, hx - 18, hy + 24, 23, 14.5, 0xfffdf7, 5);
  }

  private drawToolBody(
    toolId: ToolId,
    tx: number,
    ty: number,
    intensity: number,
    phase: number,
    elapsedMs: number,
  ): void {
    const drawHandle = (color: number): void => {
      const tones = computeCelTones(color);
      this.gfx
        .moveTo(tx + 18, ty + 18)
        .lineTo(tx + 88, ty + 90)
        .stroke({ color: COMIC_INK, width: 27, cap: 'round' });
      this.gfx
        .moveTo(tx + 18, ty + 18)
        .lineTo(tx + 88, ty + 90)
        .stroke({ color: tones.base, width: 16, cap: 'round' });
      this.gfx
        .moveTo(tx + 21, ty + 14)
        .lineTo(tx + 82, ty + 76)
        .stroke({ color: tones.rim, width: 4.5, cap: 'round', alpha: 0.75 });
    };

    const drawSqueezeTube = (bodyColor: number, stripeColor: number): void => {
      const tones = computeCelTones(bodyColor);
      const squeeze = 1 - intensity * 0.14;
      // Nozzle tip
      this.gfx
        .moveTo(tx - 10, ty - 10)
        .lineTo(tx + 12, ty + 4)
        .lineTo(tx + 4, ty + 12)
        .closePath()
        .fill({ color: 0xffffff })
        .stroke({ color: COMIC_INK, width: 4, join: 'round' });
      // Plump diagonal tube body
      this.gfx
        .moveTo(tx + 10, ty + 2)
        .lineTo(tx + 72, ty + 54)
        .lineTo(tx + 54, ty + 72)
        .lineTo(tx + 2, ty + 10)
        .closePath()
        .fill({ color: tones.base })
        .stroke({ color: COMIC_INK, width: 5, join: 'round' });
      // Accent stripe + gloss
      this.gfx
        .moveTo(tx + 24, ty + 22)
        .lineTo(tx + 54, ty + 52)
        .stroke({ color: stripeColor, width: 10 * squeeze, cap: 'round' });
      this.gfx
        .moveTo(tx + 18, ty + 14)
        .lineTo(tx + 58, ty + 48)
        .stroke({ color: tones.rim, width: 4, cap: 'round', alpha: 0.8 });
      // Crimped tube tail
      this.gfx
        .moveTo(tx + 52, ty + 76)
        .lineTo(tx + 76, ty + 52)
        .stroke({ color: COMIC_INK, width: 8, cap: 'round' });
    };

    switch (toolId) {
      case 'drill': {
        drawHandle(COMIC_COLORS.dangerRed);
        const metal = computeCelTones(COMIC_COLORS.trayMetal);
        // Chunky angled handpiece head
        drawCelCircle(this.gfx, tx + 20, ty + 18, 17, COMIC_COLORS.dangerRed, 4.5);
        // Spinning spiral drill bit cone
        const spinShift = (elapsedMs * 0.04) % 8;
        const traceBit = (g: Graphics): void => {
          g.moveTo(tx - 14, ty - 14)
            .quadraticCurveTo(tx + 12, ty - 6, tx + 18, ty + 6)
            .quadraticCurveTo(tx + 10, ty + 18, tx + 6, ty + 18)
            .quadraticCurveTo(tx - 6, ty + 12, tx - 14, ty - 14)
            .closePath();
        };
        traceBit(this.gfx);
        this.gfx.fill({ color: metal.base });
        this.gfx
          .moveTo(tx - 6 + spinShift * 0.4, ty - 2)
          .lineTo(tx + 8, ty + 10)
          .stroke({ color: metal.shadow, width: 3.5, cap: 'round' });
        this.gfx
          .moveTo(tx - 4, ty - 6)
          .lineTo(tx + 12, ty + 3)
          .stroke({ color: metal.rim, width: 3.5, cap: 'round', alpha: 0.85 });
        traceBit(this.gfx);
        this.gfx.stroke({ color: COMIC_INK, width: 4.5, join: 'round' });
        break;
      }

      case 'syringe': {
        const push = intensity * 18;
        // Thin needle tip
        this.gfx
          .moveTo(tx - 24, ty - 24)
          .lineTo(tx + 4, ty + 4)
          .stroke({ color: COMIC_INK, width: 5, cap: 'round' });
        // Transparent glass barrel + glowing turquoise anesthetic liquid
        this.gfx
          .moveTo(tx + 4, ty + 4)
          .lineTo(tx + 62, ty + 62)
          .stroke({ color: COMIC_INK, width: 28, cap: 'round' });
        this.gfx
          .moveTo(tx + 4, ty + 4)
          .lineTo(tx + 62, ty + 62)
          .stroke({ color: 0xe6f9ff, width: 20, cap: 'round' });
        this.gfx
          .moveTo(tx + 6, ty + 6)
          .lineTo(tx + Math.max(14, 48 - push), ty + Math.max(14, 48 - push))
          .stroke({ color: COMIC_COLORS.tealPop, width: 16, cap: 'round' });
        // Measurement ticks
        for (const t of [18, 30, 42]) {
          this.gfx
            .moveTo(tx + t - 5, ty + t + 5)
            .lineTo(tx + t + 3, ty + t - 3)
            .stroke({ color: COMIC_INK, width: 2.5, cap: 'round' });
        }
        // Plunger rod + thumb ring
        this.gfx
          .moveTo(tx + 56 - push * 0.6, ty + 56 - push * 0.6)
          .lineTo(tx + 82 - push * 0.6, ty + 82 - push * 0.6)
          .stroke({ color: COMIC_INK, width: 9, cap: 'round' });
        drawCelCircle(
          this.gfx,
          tx + 84 - push * 0.6,
          ty + 84 - push * 0.6,
          12,
          COMIC_COLORS.yellowPop,
          4,
        );
        break;
      }

      case 'water-spray':
      case 'mouthwash': {
        const bodyCol =
          toolId === 'mouthwash' ? COMIC_COLORS.greenPop : COMIC_COLORS.tealPop;
        drawHandle(bodyCol);
        // Bent chrome spray nozzle + glowing liquid bottle bulb
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .quadraticCurveTo(tx + 6, ty - 6, tx - 14, ty - 8)
          .stroke({ color: COMIC_INK, width: 11, cap: 'round' });
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .quadraticCurveTo(tx + 6, ty - 6, tx - 14, ty - 8)
          .stroke({ color: COMIC_COLORS.trayMetal, width: 5, cap: 'round' });
        drawCelCircle(
          this.gfx,
          tx + 26,
          ty + 26,
          16,
          toolId === 'mouthwash' ? 0x72efdd : COMIC_COLORS.yellowPop,
          4.5,
        );
        break;
      }

      case 'toothbrush': {
        drawHandle(COMIC_COLORS.yellowPop);
        const scrub = Math.sin(phase * 3) * 8 * intensity;
        this.gfx
          .roundRect(tx - 20 + scrub, ty - 16, 42, 24, 10)
          .fill({ color: 0xffffff })
          .stroke({ color: COMIC_INK, width: 4.5 });
        for (let bx = -13; bx <= 15; bx += 7) {
          this.gfx
            .moveTo(tx + bx + scrub, ty - 13)
            .lineTo(tx + bx + scrub, ty + 4)
            .stroke({
              color: bx % 2 === 0 ? COMIC_COLORS.tealPop : COMIC_COLORS.dangerRed,
              width: 4,
              cap: 'round',
            });
        }
        break;
      }

      case 'foam-paste': {
        drawSqueezeTube(COMIC_COLORS.greenPop, COMIC_COLORS.tealPop);
        drawCelCircle(this.gfx, tx - 12, ty - 12, 11 + intensity * 5, 0xffffff, 3.5);
        break;
      }

      case 'dryer': {
        drawHandle(COMIC_COLORS.orangePop);
        drawCelEllipse(this.gfx, tx + 6, ty + 4, 30, 22, COMIC_COLORS.orangePop, 5);
        // Wide blower muzzle
        this.gfx
          .roundRect(tx - 30, ty - 14, 18, 28, 7)
          .fill({ color: COMIC_COLORS.yellowPop })
          .stroke({ color: COMIC_INK, width: 4.5 });
        break;
      }

      case 'xray': {
        drawHandle(COMIC_COLORS.purplePop);
        // Translucent high-tech comic X-ray scanner bezel (lets the X-ray roots shine right through!)
        this.gfx
          .roundRect(tx - 54, ty - 48, 108, 96, 22)
          .fill({ color: 0x091826, alpha: 0.24 })
          .stroke({ color: COMIC_INK, width: 12 });
        this.gfx
          .roundRect(tx - 54, ty - 48, 108, 96, 22)
          .stroke({ color: COMIC_COLORS.greenPop, width: 6 });
        // Corner targeting brackets
        for (const [cx, cy] of [
          [-38, -32],
          [38, -32],
          [-38, 32],
          [38, 32],
        ] as const) {
          this.gfx
            .circle(tx + cx, ty + cy, 4)
            .fill({ color: COMIC_COLORS.yellowPop });
        }
        // Live sweeping green laser scanline
        const scanY = ty - 34 + ((elapsedMs * 0.09) % 68);
        this.gfx
          .moveTo(tx - 44, scanY)
          .lineTo(tx + 44, scanY)
          .stroke({ color: COMIC_COLORS.greenPop, width: 4, cap: 'round', alpha: 0.85 });
        break;
      }

      case 'shaver': {
        drawHandle(COMIC_COLORS.orangePop);
        const metal = computeCelTones(COMIC_COLORS.trayMetal);
        this.gfx
          .roundRect(tx - 26, ty - 20, 52, 30, 12)
          .fill({ color: metal.base });
        this.gfx
          .roundRect(tx - 22, ty - 1, 44, 8, 4)
          .fill({ color: metal.shadow, alpha: 0.72 });
        // Shaver foil teeth
        for (let sx = -18; sx <= 18; sx += 9) {
          this.gfx
            .moveTo(tx + sx, ty - 20)
            .lineTo(tx + sx, ty - 9)
            .stroke({ color: COMIC_INK, width: 3, cap: 'round' });
        }
        this.gfx
          .roundRect(tx - 26, ty - 20, 52, 30, 12)
          .stroke({ color: COMIC_INK, width: 5 });
        break;
      }

      case 'pliers': {
        const pinch = Math.sin(phase * 3) * 11 * intensity;
        drawHandle(COMIC_COLORS.trayMetalShadow);
        drawCelCircle(this.gfx, tx + 16, ty + 16, 11, COMIC_COLORS.dangerRed, 4);
        // Heavy curved tooth-extracting jaws
        this.gfx
          .moveTo(tx + 14, ty + 14)
          .bezierCurveTo(tx - 8, ty + 12, tx - 22, ty - 2, tx - 16, ty - 14 - pinch * 0.5)
          .moveTo(tx + 14, ty + 14)
          .bezierCurveTo(tx + 12, ty - 8, tx - 2, ty - 22, tx - 14 - pinch * 0.5, ty - 16)
          .stroke({ color: COMIC_INK, width: 11, cap: 'round' });
        this.gfx
          .moveTo(tx + 14, ty + 14)
          .bezierCurveTo(tx - 8, ty + 12, tx - 22, ty - 2, tx - 16, ty - 14 - pinch * 0.5)
          .moveTo(tx + 14, ty + 14)
          .bezierCurveTo(tx + 12, ty - 8, tx - 2, ty - 22, tx - 14 - pinch * 0.5, ty - 16)
          .stroke({ color: COMIC_COLORS.trayMetal, width: 4.5, cap: 'round' });
        break;
      }

      case 'expander': {
        const spread = 8 + Math.sin(phase * 2.5) * 10 * intensity;
        drawHandle(COMIC_COLORS.purplePop);
        // Twin outward-pushing orthodontic spreader paddles
        this.gfx
          .moveTo(tx + 16, ty + 16)
          .lineTo(tx - 16 - spread, ty - 2)
          .moveTo(tx + 16, ty + 16)
          .lineTo(tx - 2, ty - 16 - spread)
          .stroke({ color: COMIC_INK, width: 9, cap: 'round' });
        drawCelCircle(this.gfx, tx - 16 - spread, ty - 2, 9, COMIC_COLORS.yellowPop, 3.5);
        drawCelCircle(this.gfx, tx - 2, ty - 16 - spread, 9, COMIC_COLORS.yellowPop, 3.5);
        break;
      }

      case 'debris-picker': {
        const pinch = Math.sin(phase * 3) * 8 * intensity;
        drawHandle(COMIC_COLORS.orangePop);
        // Fine precision comic tweezers
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .lineTo(tx - 18, ty - 6 - pinch * 0.4)
          .moveTo(tx + 18, ty + 18)
          .lineTo(tx - 6 - pinch * 0.4, ty - 18)
          .stroke({ color: COMIC_INK, width: 6.5, cap: 'round' });
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .lineTo(tx - 18, ty - 6 - pinch * 0.4)
          .moveTo(tx + 18, ty + 18)
          .lineTo(tx - 6 - pinch * 0.4, ty - 18)
          .stroke({ color: COMIC_COLORS.trayMetal, width: 2.5, cap: 'round' });
        break;
      }

      case 'crown': {
        drawHandle(COMIC_COLORS.trayMetal);
        const gold = computeCelTones(COMIC_COLORS.gold);
        // 3-pointed royal golden comic tooth crown!
        const traceCrown = (g: Graphics): void => {
          g.moveTo(tx - 22, ty + 14)
            .lineTo(tx - 24, ty - 14)
            .lineTo(tx - 8, ty - 2)
            .lineTo(tx, ty - 20)
            .lineTo(tx + 8, ty - 2)
            .lineTo(tx + 24, ty - 14)
            .lineTo(tx + 22, ty + 14)
            .closePath();
        };
        traceCrown(this.gfx);
        this.gfx.fill({ color: gold.base });
        this.gfx
          .roundRect(tx - 18, ty + 5, 36, 7, 3)
          .fill({ color: gold.shadow, alpha: 0.7 });
        this.gfx.circle(tx, ty - 19, 4.5).fill({ color: gold.rim });
        traceCrown(this.gfx);
        this.gfx.stroke({ color: COMIC_INK, width: 4.5, join: 'round' });
        break;
      }

      case 'replacement-tooth': {
        drawHandle(COMIC_COLORS.trayMetal);
        const tooth = computeCelTones(0xf8fbff);
        // Twin cute cartoon roots beneath the replacement crown
        for (const rx of [-7, 7]) {
          this.gfx
            .moveTo(tx + rx - 5, ty + 4)
            .quadraticCurveTo(tx + rx, ty + 23, tx + rx + 5, ty + 4)
            .closePath()
            .fill({ color: tooth.shadow })
            .stroke({ color: COMIC_INK, width: 3.5, join: 'round' });
        }
        // Sculpted pearly replacement tooth crown
        this.gfx
          .roundRect(tx - 18, ty - 22, 36, 30, 12)
          .fill({ color: tooth.base });
        this.gfx
          .roundRect(tx + 4, ty - 18, 11, 22, 4)
          .fill({ color: tooth.shadow, alpha: 0.6 });
        this.gfx
          .roundRect(tx - 13, ty - 17, 9, 14, 4)
          .fill({ color: 0xffffff, alpha: 0.95 });
        this.gfx
          .roundRect(tx - 18, ty - 22, 36, 30, 12)
          .stroke({ color: COMIC_INK, width: 4.5 });
        break;
      }

      case 'bridge': {
        drawHandle(COMIC_COLORS.trayMetal);
        // Double-arch ceramic dental bridge
        for (const dx of [-16, 16]) {
          this.gfx
            .roundRect(tx + dx - 12, ty - 15, 24, 28, 8)
            .fill({ color: 0xf8fbff })
            .stroke({ color: COMIC_INK, width: 4 });
        }
        this.gfx
          .roundRect(tx - 24, ty - 6, 48, 10, 4)
          .fill({ color: COMIC_COLORS.tealPop })
          .stroke({ color: COMIC_INK, width: 3.5 });
        break;
      }

      case 'braces': {
        drawHandle(COMIC_COLORS.trayMetal);
        // Metallic wire + colorful comic orthodontic bracket
        this.gfx
          .moveTo(tx - 28, ty)
          .lineTo(tx + 28, ty)
          .stroke({ color: COMIC_INK, width: 9, cap: 'round' });
        this.gfx
          .moveTo(tx - 28, ty)
          .lineTo(tx + 28, ty)
          .stroke({ color: COMIC_COLORS.trayMetal, width: 4, cap: 'round' });
        this.gfx
          .roundRect(tx - 14, ty - 14, 28, 28, 7)
          .fill({ color: COMIC_COLORS.tealPop })
          .stroke({ color: COMIC_INK, width: 4.5 });
        this.gfx.circle(tx, ty, 5).fill({ color: COMIC_COLORS.yellowPop });
        break;
      }

      case 'lip-balm': {
        drawHandle(0xff8fab);
        // Cute lipstick-style pink balm bullet
        drawCelEllipse(this.gfx, tx + 2, ty + 2, 13, 20, 0xff4d79, 4.5);
        this.gfx
          .roundRect(tx + 6, ty + 14, 22, 18, 5)
          .fill({ color: COMIC_COLORS.gold })
          .stroke({ color: COMIC_INK, width: 4 });
        break;
      }

      case 'glue': {
        drawSqueezeTube(COMIC_COLORS.yellowPop, COMIC_COLORS.orangePop);
        drawSmoothTeardrop(this.gfx, tx - 14, ty - 14, tx - 2, ty - 2, 7, COMIC_COLORS.yellowPop, 3);
        break;
      }

      case 'filling': {
        drawSqueezeTube(0xf8fbff, COMIC_COLORS.tealPop);
        drawCelCircle(this.gfx, tx - 10, ty - 10, 9, 0xfff8e7, 3);
        break;
      }

      case 'sealant': {
        drawSqueezeTube(0x90e0ef, COMIC_COLORS.purplePop);
        drawCelCircle(this.gfx, tx - 10, ty - 10, 9, 0x48cae4, 3);
        break;
      }

      case 'suction': {
        drawHandle(COMIC_COLORS.tealPop);
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .quadraticCurveTo(tx + 4, ty - 16, tx - 18, ty - 8)
          .stroke({ color: COMIC_INK, width: 15, cap: 'round' });
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .quadraticCurveTo(tx + 4, ty - 16, tx - 18, ty - 8)
          .stroke({ color: COMIC_COLORS.yellowPop, width: 7, cap: 'round' });
        drawCelCircle(this.gfx, tx - 18, ty - 8, 9, 0xffffff, 3.5);
        break;
      }

      case 'floss': {
        drawHandle(COMIC_COLORS.greenPop);
        const twang = Math.sin(phase * 5) * 6 * intensity;
        // Y-shaped dental floss fork
        this.gfx
          .moveTo(tx + 16, ty + 16)
          .quadraticCurveTo(tx - 4, ty + 14, tx - 18, ty + 2)
          .moveTo(tx + 16, ty + 16)
          .quadraticCurveTo(tx + 14, ty - 4, tx + 2, ty - 18)
          .stroke({ color: COMIC_INK, width: 8, cap: 'round' });
        // Stretched vibrating mint floss thread
        this.gfx
          .moveTo(tx - 18, ty + 2)
          .quadraticCurveTo(tx - 8 + twang, ty - 8 - twang, tx + 2, ty - 18)
          .stroke({ color: 0xffffff, width: 4, cap: 'round' });
        break;
      }

      case 'tongue-cleaner': {
        drawHandle(COMIC_COLORS.dangerRed);
        // Smooth U-shaped wide tongue scraper loop
        this.gfx
          .moveTo(tx + 14, ty + 14)
          .bezierCurveTo(tx - 16, ty + 12, tx - 26, ty - 14, tx - 12, ty - 22)
          .bezierCurveTo(tx + 4, ty - 28, tx + 18, ty - 10, tx + 14, ty + 14)
          .stroke({ color: COMIC_INK, width: 10, cap: 'round', join: 'round' });
        this.gfx
          .moveTo(tx + 14, ty + 14)
          .bezierCurveTo(tx - 16, ty + 12, tx - 26, ty - 14, tx - 12, ty - 22)
          .bezierCurveTo(tx + 4, ty - 28, tx + 18, ty - 10, tx + 14, ty + 14)
          .stroke({ color: COMIC_COLORS.yellowPop, width: 4, cap: 'round', join: 'round' });
        break;
      }

      case 'scraper': {
        drawHandle(COMIC_COLORS.tealPop);
        // Curved stainless dental scaler hook
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .quadraticCurveTo(tx + 2, ty + 2, tx - 14, ty - 6)
          .quadraticCurveTo(tx - 24, ty - 12, tx - 14, ty - 22)
          .stroke({ color: COMIC_INK, width: 9, cap: 'round' });
        this.gfx
          .moveTo(tx + 18, ty + 18)
          .quadraticCurveTo(tx + 2, ty + 2, tx - 14, ty - 6)
          .quadraticCurveTo(tx - 24, ty - 12, tx - 14, ty - 22)
          .stroke({ color: COMIC_COLORS.trayMetal, width: 4, cap: 'round' });
        break;
      }
    }
  }

  private drawToolActionFx(
    toolId: ToolId,
    tx: number,
    ty: number,
    intensity: number,
    elapsedMs: number,
    phase: number,
  ): void {
    const t = (elapsedMs * 0.015) % (Math.PI * 2);

    if (toolId === 'drill') {
      for (let i = 0; i < 6; i++) {
        const a = t + (i * Math.PI) / 3;
        const r = 18 + ((elapsedMs * 0.12 + i * 9) % 34);
        drawCelCircle(
          this.gfx,
          tx + Math.cos(a) * r,
          ty + Math.sin(a) * r,
          6.5 * intensity,
          COMIC_COLORS.yellowPop,
          2.5,
        );
      }
    } else if (toolId === 'syringe') {
      // Squirting glowing blue numbing droplets from needle tip
      for (let i = 0; i < 3; i++) {
        const dist = 26 + ((elapsedMs * 0.12 + i * 16) % 36);
        drawSmoothTeardrop(
          this.gfx,
          tx - dist,
          ty - dist + (i - 1) * 10,
          tx - dist + 10,
          ty - dist + 10 + (i - 1) * 10,
          6,
          0x48cae4,
          2.5,
        );
      }
    } else if (toolId === 'shaver') {
      // Flying comical clipped hair bits!
      for (let i = 0; i < 5; i++) {
        const a = t * 1.3 + i * 1.25;
        const r = 18 + ((elapsedMs * 0.11 + i * 11) % 38);
        const hx = tx + Math.cos(a) * r;
        const hy = ty + Math.sin(a) * r;
        this.gfx
          .moveTo(hx - 5, hy - 3)
          .lineTo(hx + 6, hy + 4)
          .stroke({ color: COMIC_INK, width: 4, cap: 'round' });
      }
    } else if (toolId === 'suction') {
      // Swirling inward suction air streams!
      for (let i = 0; i < 3; i++) {
        const dist = 54 - ((elapsedMs * 0.12 + i * 18) % 44);
        const a = -2.4 + (i - 1) * 0.45;
        this.gfx
          .moveTo(tx - 18 + Math.cos(a) * dist, ty - 8 + Math.sin(a) * dist)
          .lineTo(tx - 18 + Math.cos(a) * (dist * 0.55), ty - 8 + Math.sin(a) * (dist * 0.55))
          .stroke({ color: 0x72efdd, width: 5, cap: 'round', alpha: 0.9 });
      }
    } else if (toolId === 'water-spray' || toolId === 'mouthwash') {
      const col = toolId === 'mouthwash' ? 0x06d6a0 : 0x00bbf9;
      for (let i = -2; i <= 2; i++) {
        const spread = i * 16;
        const dist = 20 + ((elapsedMs * 0.14 + Math.abs(i) * 12) % 52);
        drawCelCircle(
          this.gfx,
          tx - dist * 0.8 + spread * 0.4,
          ty - dist * 0.6 + spread,
          8.5,
          col,
          2.5,
        );
      }
    } else if (toolId === 'foam-paste' || toolId === 'toothbrush') {
      for (let i = 0; i < 5; i++) {
        const a = t * 0.7 + i * 1.25;
        const r = 14 + Math.sin(t + i) * 10;
        drawCelCircle(
          this.gfx,
          tx + Math.cos(a) * 26,
          ty + Math.sin(a) * 22,
          Math.max(6, r),
          0xffffff,
          3,
        );
      }
    } else if (toolId === 'dryer') {
      for (let i = 0; i < 3; i++) {
        const dist = 22 + ((elapsedMs * 0.1 + i * 24) % 68);
        this.gfx
          .moveTo(tx - dist - 14, ty - dist - 10)
          .quadraticCurveTo(tx - dist, ty - dist + 8, tx - dist + 14, ty - dist - 10)
          .stroke({ color: COMIC_COLORS.orangePop, width: 6, cap: 'round' });
      }
    } else if (toolId === 'lip-balm') {
      // Cute floating glossy pink comic hearts!
      for (let i = 0; i < 3; i++) {
        const a = t + (i * Math.PI * 2) / 3;
        const hx = tx + Math.cos(a) * 28;
        const hy = ty + Math.sin(a) * 24;
        const s = 7 + (i % 2) * 2;
        this.gfx
          .moveTo(hx, hy + s)
          .bezierCurveTo(hx - s * 1.4, hy, hx - s * 1.1, hy - s * 1.2, hx, hy - s * 0.35)
          .bezierCurveTo(hx + s * 1.1, hy - s * 1.2, hx + s * 1.4, hy, hx, hy + s)
          .closePath()
          .fill({ color: 0xff5d8f })
          .stroke({ color: COMIC_INK, width: 2.5, join: 'round' });
      }
    } else if (
      toolId === 'scraper' ||
      toolId === 'tongue-cleaner' ||
      toolId === 'floss' ||
      toolId === 'debris-picker'
    ) {
      // Flying clean sparkle flecks!
      for (let i = 0; i < 4; i++) {
        const a = phase + i * 1.55;
        const r = 16 + ((elapsedMs * 0.1 + i * 10) % 30);
        drawCelCircle(
          this.gfx,
          tx + Math.cos(a) * r,
          ty + Math.sin(a) * r,
          5.5,
          0xffffff,
          2.5,
        );
      }
    } else if (toolId === 'glue' || toolId === 'filling' || toolId === 'sealant') {
      const dropCol =
        toolId === 'glue'
          ? COMIC_COLORS.yellowPop
          : toolId === 'sealant'
            ? 0x48cae4
            : 0xfff8e7;
      drawCelCircle(
        this.gfx,
        tx - 12,
        ty - 12,
        10 + Math.sin(t * 2) * 3,
        dropCol,
        3,
      );
    } else if (toolId !== 'xray') {
      this.gfx
        .circle(tx, ty, 20 + Math.sin(t * 2) * 8)
        .stroke({ color: COMIC_COLORS.yellowPop, width: 5, alpha: intensity });
    }
  }
}
