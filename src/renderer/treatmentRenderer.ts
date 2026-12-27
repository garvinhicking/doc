import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { ToothSlotLayout } from '@core/patient';
import type { PatientPosture } from '@core/practiceRoom';
import {
  getTreatmentStageVisual,
  type TreatmentItem,
  type TreatmentPlanSnapshot,
} from '@core/treatments';
import type { Vec2 } from '@core/types';
import { COMIC_COLORS, COMIC_INK, computeCelTones } from './comicPalette';
import {
  drawCelCircle,
  drawComicStarburst,
  drawSmoothTeardrop,
  worldToHeadLocal,
} from './comicPrimitives';

/**
 * Renders all 15 dental/mouth conditions with visible multi-step intermediate stages,
 * cured comic rewards (gold tooth, crown, braces, bridge), the live comic X-ray window
 * revealing tooth roots & glowing root inflammation, the blinking question-mark hint ring,
 * and the live 0%..100% action progress bar directly inside the patient's head layer.
 */
export class TreatmentRenderer {
  private readonly headLayer: Container;
  private readonly layer = new Container();
  private readonly gfx = new Graphics();
  private readonly xrayGfx = new Graphics();
  private readonly xrayMaskGfx = new Graphics();
  private readonly gaugeText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif',
      fontSize: 28,
      fontWeight: '900',
      fill: COMIC_INK,
      stroke: { color: 0xffffff, width: 5, join: 'round' },
    }),
  });

  constructor(headLayer: Container) {
    this.headLayer = headLayer;
    this.gaugeText.anchor.set(0.5);
    this.gaugeText.visible = false;
    this.xrayGfx.mask = this.xrayMaskGfx;
    this.layer.addChild(this.gfx, this.xrayMaskGfx, this.xrayGfx, this.gaugeText);
    headLayer.addChild(this.layer);
  }

  render(
    plan: TreatmentPlanSnapshot,
    posture: PatientPosture,
    elapsedMs: number,
    isVictory = false,
    teethLayout: readonly ToothSlotLayout[] = [],
    xrayScanPosition: Vec2 | null = null,
  ): void {
    this.gfx.clear();
    this.xrayGfx.clear();
    this.xrayMaskGfx.clear();
    this.gaugeText.visible = false;
    if (isVictory) return;

    const pulse = 0.5 + 0.5 * Math.sin(elapsedMs * 0.012);

    for (const item of plan.items) {
      if (item.targetType !== 'lips' && !posture.mouthOpen) {
        continue;
      }

      if (item.cured) {
        this.drawCuredVisual(item, elapsedMs);
      } else {
        this.drawActiveCondition(item, elapsedMs, teethLayout);
      }
    }

    // Live Comic X-Ray window locked 1:1 to hand scanner frame in headLayer-local coordinates!
    if (xrayScanPosition && posture.mouthOpen) {
      const localScanPos = worldToHeadLocal(
        xrayScanPosition,
        this.headLayer.pivot,
        this.headLayer.position,
        this.headLayer.scale,
      );
      this.drawXrayOverlay(plan, teethLayout, localScanPos, elapsedMs, pulse);
    }

    // Blinking ?-button target highlight ring
    if (plan.activeHint) {
      const hintItem = plan.items.find((i) => i.id === plan.activeHint?.itemId);
      const visible =
        hintItem && (hintItem.targetType === 'lips' || posture.mouthOpen);
      if (visible) {
        const { x, y } = plan.activeHint.anchor;
        const r = (hintItem.targetType === 'tooth' ? 38 : 66) + pulse * 14;
        this.gfx
          .circle(x, y, r)
          .stroke({ color: COMIC_COLORS.yellowPop, width: 9, alpha: 0.95 });
        this.gfx
          .circle(x, y, r + 6)
          .stroke({ color: COMIC_COLORS.dangerRed, width: 4, alpha: 0.9 });
      }
    }

    // Live 0%..100% progress bar with 3-tone shine & comic drop shadow
    if (plan.activeProgressGauge) {
      const { anchor, percent } = plan.activeProgressGauge;
      const gx = anchor.x;
      const gy = anchor.y - 68;
      const w = 128;
      const h = 26;

      this.gfx
        .roundRect(gx - w / 2 + 5, gy - h / 2 + 5, w, h, 12)
        .fill({ color: COMIC_INK, alpha: 0.85 });
      this.gfx
        .roundRect(gx - w / 2, gy - h / 2, w, h, 12)
        .fill({ color: COMIC_COLORS.cream })
        .stroke({ color: COMIC_INK, width: 4 });
      const fillW = Math.max(10, ((w - 8) * percent) / 100);
      this.gfx
        .roundRect(gx - w / 2 + 4, gy - h / 2 + 4, fillW, h - 8, 8)
        .fill({ color: COMIC_COLORS.greenPop });
      this.gfx
        .roundRect(gx - w / 2 + 8, gy - h / 2 + 6, Math.max(4, fillW - 8), 5, 3)
        .fill({ color: 0xffffff, alpha: 0.55 });

      this.gaugeText.text = `${percent}%`;
      this.gaugeText.position.set(gx, gy - 26);
      this.gaugeText.visible = true;
    }
  }

  private drawActiveCondition(
    item: TreatmentItem,
    elapsedMs: number,
    teethLayout: readonly ToothSlotLayout[],
  ): void {
    const { x, y } = item.anchor;
    const stage = getTreatmentStageVisual(item);

    if (item.extracted) {
      this.gfx
        .roundRect(x - 19, y - 21, 38, 42, 12)
        .fill({ color: COMIC_COLORS.mouthDeep })
        .stroke({ color: COMIC_INK, width: 4 });
      if (stage.hasGlue) {
        drawCelCircle(this.gfx, x, y, 12, COMIC_COLORS.yellowPop, 3);
      }
      return;
    }

    switch (item.kind) {
      case 'rotten-tooth': {
        const tones = computeCelTones(0x70973b);
        this.gfx
          .roundRect(x - 18, y - 20, 36, 40, 11)
          .fill({ color: tones.base })
          .stroke({ color: COMIC_INK, width: 4 });
        this.gfx.circle(x - 5, y - 4, 6).fill({ color: tones.deepShadow });
        this.gfx.circle(x + 7, y + 6, 5).fill({ color: tones.deepShadow });
        this.gfx.circle(x - 8, y - 10, 3).fill({ color: tones.highlight, alpha: 0.7 });
        break;
      }
      case 'broken-tooth': {
        this.gfx
          .moveTo(x - 15, y - 15)
          .quadraticCurveTo(x - 2, y + 4, x + 6, y - 6)
          .quadraticCurveTo(x + 12, y + 6, x + 15, y + 14)
          .stroke({
            color: stage.drilledClean ? COMIC_COLORS.tealPop : COMIC_INK,
            width: 5,
            cap: 'round',
            join: 'round',
          });
        if (stage.hasGlue) {
          drawCelCircle(this.gfx, x, y, 11, COMIC_COLORS.yellowPop, 3);
        }
        break;
      }
      case 'cavity': {
        if (stage.hasSealant) {
          // Glossy cyan protective sealant cap waiting for warm dryer
          drawCelCircle(this.gfx, x, y, 13, 0x48cae4, 3.5);
        } else if (stage.hasFilling) {
          // Creamy fresh filling plug waiting for sealant
          drawCelCircle(this.gfx, x, y, 12.5, 0xfff8e7, 3.5);
        } else if (stage.drilledClean) {
          // Cleanly drilled preparation hole ready for filling
          this.gfx
            .circle(x, y, 13)
            .fill({ color: 0xbde0fe })
            .stroke({ color: COMIC_INK, width: 3.5 });
          this.gfx.circle(x - 3, y - 3, 4.5).fill({ color: 0xffffff, alpha: 0.75 });
        } else {
          this.gfx
            .circle(x, y, 13.5)
            .fill({ color: 0x2b1d2e })
            .stroke({ color: COMIC_INK, width: 3.5 });
          this.gfx.circle(x + 3, y + 3, 6).fill({ color: 0x160e19 });
        }
        break;
      }
      case 'food-debris': {
        const dx = x + 16;
        if (item.debrisVisual === 'carrot-piece') {
          drawSmoothTeardrop(
            this.gfx,
            dx + 2,
            y + 22,
            dx,
            y - 18,
            11,
            COMIC_COLORS.orangePop,
            3.5,
          );
        } else if (item.debrisVisual === 'fishbone') {
          this.gfx
            .moveTo(dx - 16, y)
            .lineTo(dx + 18, y)
            .stroke({ color: 0xfffdf5, width: 6, cap: 'round' });
          for (const bx of [-6, 2, 10]) {
            this.gfx
              .moveTo(dx + bx, y - 12)
              .lineTo(dx + bx, y + 12)
              .stroke({ color: COMIC_INK, width: 3, cap: 'round' });
          }
        } else if (item.debrisVisual === 'dino-bone') {
          this.gfx
            .roundRect(dx - 24, y - 7, 48, 14, 7)
            .fill({ color: 0xfff8e7 })
            .stroke({ color: COMIC_INK, width: 4 });
          drawCelCircle(this.gfx, dx - 24, y - 6, 7.5, 0xfff8e7, 3);
          drawCelCircle(this.gfx, dx + 24, y + 6, 7.5, 0xfff8e7, 3);
        } else {
          const col =
            item.debrisVisual === 'popcorn'
              ? COMIC_COLORS.yellowPop
              : item.debrisVisual === 'cookie'
                ? 0xb07d4f
                : 0x2b9348;
          drawCelCircle(this.gfx, dx, y, 12.5, col, 3.5);
        }
        break;
      }
      case 'loose-tooth': {
        const wiggle = Math.sin(elapsedMs * 0.025) * 6;
        const tones = computeCelTones(0xfff3b0);
        this.gfx
          .roundRect(x - 18 + wiggle, y - 20, 36, 40, 11)
          .fill({ color: tones.base });
        this.gfx
          .roundRect(x + 4 + wiggle, y - 16, 12, 32, 5)
          .fill({ color: tones.shadow, alpha: 0.6 });
        this.gfx
          .roundRect(x - 13 + wiggle, y - 15, 8, 16, 3)
          .fill({ color: tones.rim, alpha: 0.85 });
        this.gfx
          .roundRect(x - 18 + wiggle, y - 20, 36, 40, 11)
          .stroke({ color: COMIC_COLORS.dangerRed, width: 4.5 });
        break;
      }
      case 'periodontitis': {
        const gumY = (item.toothIndex ?? 0) < 8 ? y - 24 : y + 24;
        const gumColor = stage.hasMouthwash
          ? 0xff758f
          : COMIC_COLORS.dangerRed;
        this.gfx
          .ellipse(x, gumY, 27, 13)
          .fill({ color: gumColor, alpha: 0.88 })
          .stroke({ color: COMIC_INK, width: 3 });
        this.gfx
          .ellipse(x - 6, gumY - 3, 10, 4)
          .fill({ color: 0xff8fa3, alpha: 0.75 });
        if (stage.hasMouthwash) {
          // Minty antibacterial rinse bubbles waiting for water-spray
          for (const bx of [-14, 0, 14]) {
            drawCelCircle(this.gfx, x + bx, gumY, 6, COMIC_COLORS.greenPop, 2);
          }
        }
        break;
      }
      case 'crooked-tooth': {
        const tones = computeCelTones(stage.isExpanded ? 0xf8fbff : 0xffe6a7);
        const angle = stage.crookedAngleRad;
        const slot =
          item.toothIndex !== null
            ? teethLayout.find((t) => t.index === item.toothIndex)
            : undefined;
        const slotW = slot?.width ?? 36;
        const slotH = slot?.height ?? 44;

        if (Math.abs(angle) > 0.01) {
          // Fully mask the straight tooth behind using actual tooth slot dimensions (covers buck & extra-pointy teeth!)
          this.gfx
            .roundRect(
              x - slotW / 2 - 4,
              y - slotH / 2 - 9,
              slotW + 8,
              slotH + 18,
              11,
            )
            .fill({ color: COMIC_COLORS.mouthDark });

          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const hw = Math.min(18, slotW * 0.48);
          const hh = Math.min(22, slotH * 0.48);
          const toWorld = (lx: number, ly: number): [number, number] => [
            x + lx * cos - ly * sin,
            y + lx * sin + ly * cos,
          ];

          const [tlx, tly] = toWorld(-hw, -hh);
          const [trx, try_] = toWorld(hw, -hh);
          const [brx, bry] = toWorld(hw, hh);
          const [blx, bly] = toWorld(-hw, hh);
          const [tcx, tcy] = toWorld(0, -hh - 3);
          const [rcx, rcy] = toWorld(hw + 2, 0);
          const [bcx, bcy] = toWorld(0, hh + 3);
          const [lcx, lcy] = toWorld(-hw - 2, 0);

          const traceCrooked = (g: Graphics): void => {
            g.moveTo(tlx, tly)
              .quadraticCurveTo(tcx, tcy, trx, try_)
              .quadraticCurveTo(rcx, rcy, brx, bry)
              .quadraticCurveTo(bcx, bcy, blx, bly)
              .quadraticCurveTo(lcx, lcy, tlx, tly)
              .closePath();
          };
          traceCrooked(this.gfx);
          this.gfx.fill({ color: tones.base });

          // Right-side 3-tone cel shadow + upper-left enamel gloss streak
          const [s1x, s1y] = toWorld(hw * 0.3, -hh + 3);
          const [s2x, s2y] = toWorld(hw - 1, -hh + 3);
          const [s3x, s3y] = toWorld(hw - 1, hh - 3);
          const [s4x, s4y] = toWorld(hw * 0.3, hh - 3);
          this.gfx
            .poly([s1x, s1y, s2x, s2y, s3x, s3y, s4x, s4y])
            .fill({ color: tones.shadow, alpha: 0.62 });

          const [h1x, h1y] = toWorld(-hw * 0.55, -hh * 0.55);
          const [h2x, h2y] = toWorld(-hw * 0.45, hh * 0.15);
          this.gfx
            .moveTo(h1x, h1y)
            .lineTo(h2x, h2y)
            .stroke({ color: tones.rim, width: 4.5, cap: 'round', alpha: 0.9 });

          traceCrooked(this.gfx);
          this.gfx.stroke({ color: COMIC_INK, width: 4.5, join: 'round' });

          // Directional comic straighten indicator dot
          drawCelCircle(
            this.gfx,
            x + Math.sign(angle) * 14,
            y - 16,
            6,
            COMIC_COLORS.orangePop,
            2.5,
          );
        } else {
          // Straightened after expander, ready for colorful braces!
          this.gfx
            .roundRect(x - 17, y - 20, 34, 40, 10)
            .fill({ color: tones.base });
          this.gfx
            .roundRect(x + 4, y - 16, 10, 32, 4)
            .fill({ color: tones.shadow, alpha: 0.55 });
          this.gfx
            .roundRect(x - 12, y - 15, 7, 16, 3)
            .fill({ color: 0xffffff, alpha: 0.92 });
          this.gfx
            .roundRect(x - 17, y - 20, 34, 40, 10)
            .stroke({ color: COMIC_COLORS.tealPop, width: 4.5 });
        }
        break;
      }
      case 'dry-lips':
      case 'chapped-lips': {
        const crackColor =
          item.kind === 'chapped-lips' ? COMIC_COLORS.dangerRed : 0xc97b84;
        for (const offset of [-110, -45, 20, 85]) {
          this.gfx
            .moveTo(x + offset, y - 8)
            .quadraticCurveTo(x + offset + 10, y + 6, x + offset - 2, y + 18)
            .stroke({ color: crackColor, width: 4.5, cap: 'round' });
        }
        break;
      }
      case 'coated-tongue': {
        this.gfx
          .ellipse(x, y, 78, 28)
          .fill({ color: 0xb5e48c, alpha: 0.85 })
          .stroke({ color: COMIC_INK, width: 3.5 });
        this.gfx
          .ellipse(x - 22, y - 6, 26, 9)
          .fill({ color: 0xd9ed92, alpha: 0.75 });
        break;
      }
      case 'root-inflammation': {
        const rootY = (item.toothIndex ?? 0) < 8 ? y - 28 : y + 28;
        const glowColor = stage.hasMouthwash
          ? 0xff758f
          : item.xrayRevealed
            ? COMIC_COLORS.dangerRed
            : COMIC_COLORS.purplePop;
        drawCelCircle(
          this.gfx,
          x,
          rootY,
          item.xrayRevealed ? 16 : 11,
          glowColor,
          3.5,
        );
        if (stage.hasMouthwash && !stage.hasFilling) {
          // Soothing green antibacterial rinse bubbles around root
          for (const bx of [-12, 12]) {
            drawCelCircle(this.gfx, x + bx, rootY, 5.5, COMIC_COLORS.greenPop, 2);
          }
        }
        if (stage.hasSealant) {
          drawCelCircle(this.gfx, x, y, 12, 0x48cae4, 3);
        } else if (stage.hasFilling) {
          drawCelCircle(this.gfx, x, y, 11.5, 0xfff8e7, 3);
        }
        break;
      }
      case 'tartar-buildup': {
        const tones = computeCelTones(0xd4a373);
        this.gfx
          .roundRect(x - 18, y + 2, 36, 18, 9)
          .fill({ color: tones.base });
        this.gfx
          .roundRect(x - 14, y + 11, 28, 7, 4)
          .fill({ color: tones.shadow, alpha: 0.65 });
        this.gfx
          .roundRect(x - 13, y + 4, 14, 4, 2)
          .fill({ color: tones.highlight, alpha: 0.8 });
        this.gfx
          .roundRect(x - 18, y + 2, 36, 18, 9)
          .stroke({ color: COMIC_INK, width: 3.5 });
        break;
      }
      case 'chocolate-stain': {
        if (stage.hasBrushed) {
          // Clean soapy wet rinse sheen waiting for water-spray (brown chocolate is gone!)
          this.gfx
            .ellipse(x, y, 15, 16)
            .fill({ color: 0xe0fbfc, alpha: 0.85 })
            .stroke({ color: COMIC_COLORS.tealPop, width: 2.5 });
          drawCelCircle(this.gfx, x - 7, y - 6, 5, 0xffffff, 2);
          drawCelCircle(this.gfx, x + 7, y + 5, 4.5, 0xffffff, 2);
        } else {
          this.gfx
            .ellipse(x, y, 14, 16)
            .fill({ color: 0x6f4e37, alpha: 0.9 })
            .stroke({ color: COMIC_INK, width: 3 });
          this.gfx
            .circle(x - 4, y - 5, 4)
            .fill({ color: 0x9c6644, alpha: 0.75 });
        }
        break;
      }
      case 'missing-gap': {
        this.gfx
          .roundRect(x - 19, y - 21, 38, 42, 11)
          .fill({ color: COMIC_COLORS.mouthDeep })
          .stroke({ color: COMIC_COLORS.yellowPop, width: 4 });
        if (stage.hasGlue) {
          drawCelCircle(this.gfx, x, y, 12, COMIC_COLORS.yellowPop, 3);
        }
        break;
      }
      case 'icicles': {
        drawSmoothTeardrop(this.gfx, x, y + 36, x, y - 14, 14, 0x90e0ef, 4);
        break;
      }
    }

    // Fluffy foaming toothpaste bubbles after foam-paste step (waiting for toothbrush!)
    if (stage.hasFoam) {
      for (const [ox, oy, r] of [
        [-11, -7, 8],
        [9, -9, 7],
        [0, 6, 9],
        [12, 8, 6.5],
      ] as const) {
        drawCelCircle(this.gfx, x + ox, y + oy, r, 0xffffff, 2.5);
      }
    }

    // Frosty numbed-tooth ring + sparkle dots after syringe step
    if (item.numbed) {
      this.gfx
        .circle(x, y, 26)
        .stroke({ color: 0x00bbf9, width: 4, alpha: 0.85 });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + elapsedMs * 0.004;
        this.gfx
          .circle(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 4)
          .fill({ color: 0xe0fbfc });
      }
    }
  }

  private drawXrayOverlay(
    plan: TreatmentPlanSnapshot,
    teethLayout: readonly ToothSlotLayout[],
    scanPos: Vec2,
    elapsedMs: number,
    pulse: number,
  ): void {
    // Only project X-ray vision while the scanner lens is near the mouth/jaw
    if (Math.abs(scanPos.x - 960) > 310 || Math.abs(scanPos.y - 585) > 220) {
      return;
    }

    // Razor-sharp Pixi mask matching the exact 96x84 interior of the 108x96 hand scanner bezel!
    const halfW = 48;
    const halfH = 42;
    this.xrayMaskGfx
      .roundRect(scanPos.x - halfW, scanPos.y - halfH, halfW * 2, halfH * 2, 18)
      .fill({ color: 0xffffff });

    // Translucent dark X-ray projection field inside the clipped bezel
    this.xrayGfx
      .roundRect(scanPos.x - halfW, scanPos.y - halfH, halfW * 2, halfH * 2, 18)
      .fill({ color: 0x071a26, alpha: 0.68 });

    // Render glowing cyan cartoon tooth roots for every tooth intersecting the clipped lens
    for (const tooth of teethLayout) {
      if (
        Math.abs(tooth.center.x - scanPos.x) > halfW + 32 ||
        Math.abs(tooth.center.y - scanPos.y) > halfH + 46
      ) {
        continue;
      }

      const rootDir = tooth.arch === 'upper' ? -1 : 1;
      const baseY = tooth.center.y + rootDir * (tooth.height * 0.42);
      const tipY = baseY + rootDir * 34;

      // Translucent X-ray crown outline
      this.xrayGfx
        .roundRect(
          tooth.center.x - tooth.width * 0.4,
          tooth.center.y - tooth.height * 0.42,
          tooth.width * 0.8,
          tooth.height * 0.84,
          8,
        )
        .fill({ color: 0x90e0ef, alpha: 0.35 })
        .stroke({ color: 0xcaf0f8, width: 2.5, alpha: 0.85 });

      // Twin cartoon roots curving into the gum
      for (const side of [-1, 1]) {
        this.xrayGfx
          .moveTo(tooth.center.x + side * 6, baseY)
          .quadraticCurveTo(
            tooth.center.x + side * 11,
            baseY + rootDir * 18,
            tooth.center.x + side * 5,
            tipY,
          )
          .stroke({ color: 0xcaf0f8, width: 5, cap: 'round', alpha: 0.88 });
      }
    }

    // Highlight any root-inflammation inside the X-ray lens with a pulsing neon-red starburst!
    for (const item of plan.items) {
      if (item.cured || item.kind !== 'root-inflammation') continue;
      const rootDir = (item.toothIndex ?? 0) < 8 ? -1 : 1;
      const rootY = item.anchor.y + rootDir * 36;
      if (
        Math.abs(item.anchor.x - scanPos.x) > halfW + 24 ||
        Math.abs(rootY - scanPos.y) > halfH + 24
      ) {
        continue;
      }

      drawComicStarburst(
        this.xrayGfx,
        item.anchor.x,
        rootY,
        22 + pulse * 8,
        10 + pulse * 3,
        8,
        COMIC_COLORS.dangerRed,
        3,
      );
      this.xrayGfx
        .circle(item.anchor.x, rootY, 6 + Math.sin(elapsedMs * 0.02) * 2)
        .fill({ color: COMIC_COLORS.yellowPop });
    }
  }

  private drawCuredVisual(item: TreatmentItem, elapsedMs: number): void {
    const { x, y } = item.anchor;
    if (item.targetType !== 'tooth') return;

    if (item.resultVisual === 'gold-tooth') {
      const goldTones = computeCelTones(COMIC_COLORS.gold);
      this.gfx
        .roundRect(x - 19, y - 21, 38, 42, 11)
        .fill({ color: goldTones.base })
        .stroke({ color: COMIC_INK, width: 4.5 });
      this.gfx
        .roundRect(x - 14, y - 16, 11, 22, 4)
        .fill({ color: goldTones.rim, alpha: 0.92 });
      const twinkle = 5 + Math.sin(elapsedMs * 0.015) * 3;
      this.gfx.circle(x + 8, y - 8, twinkle).fill({ color: 0xffffff });
    } else if (item.resultVisual === 'crown') {
      const crownTones = computeCelTones(0xfff8e7);
      this.gfx
        .roundRect(x - 19, y - 21, 38, 42, 11)
        .fill({ color: crownTones.base });
      this.gfx
        .roundRect(x + 4, y - 16, 12, 32, 4)
        .fill({ color: crownTones.shadow, alpha: 0.58 });
      this.gfx
        .roundRect(x - 14, y - 16, 9, 20, 4)
        .fill({ color: 0xffffff, alpha: 0.92 });
      this.gfx
        .roundRect(x - 19, y - 21, 38, 42, 11)
        .stroke({ color: COMIC_COLORS.gold, width: 5 });
    } else if (item.resultVisual === 'braces') {
      this.gfx
        .moveTo(x - 24, y)
        .lineTo(x + 24, y)
        .stroke({ color: COMIC_COLORS.trayMetal, width: 5, cap: 'round' });
      this.gfx
        .roundRect(x - 10, y - 10, 20, 20, 5)
        .fill({ color: COMIC_COLORS.tealPop })
        .stroke({ color: COMIC_INK, width: 3.5 });
    } else if (item.resultVisual === 'bridge') {
      const bridgeTones = computeCelTones(0xf8fbff);
      this.gfx
        .roundRect(x - 21, y - 21, 42, 42, 12)
        .fill({ color: bridgeTones.base });
      this.gfx
        .roundRect(x + 5, y - 16, 13, 32, 5)
        .fill({ color: bridgeTones.shadow, alpha: 0.55 });
      this.gfx
        .roundRect(x - 16, y - 16, 10, 20, 4)
        .fill({ color: 0xffffff, alpha: 0.95 });
      this.gfx
        .roundRect(x - 21, y - 21, 42, 42, 12)
        .stroke({ color: COMIC_COLORS.tealPop, width: 4.5 });
    } else if (item.resultVisual === 'filled') {
      drawCelCircle(this.gfx, x, y, 9.5, 0x90e0ef, 3);
    }
  }
}
