import { Container, Graphics } from 'pixi.js';
import {
  MOUTH_CAVITY_RX,
  MOUTH_CAVITY_RY,
  type PatientProfile,
  type ToothSlotLayout,
} from '@core/patient';
import { MOUTH_AIM_CENTER, type PatientPosture } from '@core/practiceRoom';
import {
  COMIC_COLORS,
  COMIC_INK,
  COMIC_OUTLINE_MEDIUM,
  COMIC_OUTLINE_THICK,
  computeCelTones,
  mixColor,
  parseHexColor,
} from './comicPalette';
import {
  drawCelCircle,
  drawCelEllipse,
  drawComicStarburst,
  drawSmoothTeardrop,
} from './comicPrimitives';

/**
 * Lush 2D Cel-Shading Comic Patient Renderer ("Day of the Tentacle" / "Sam & Max" style).
 * Uses smooth organic Bezier silhouettes and 3-tone cel shading (base, warm shadow, crisp rim highlights)
 * across every head, hair, tooth, lip, animal feature, and obstacle while preserving all core hitboxes.
 */
export class PatientRenderer {
  readonly bodyLayer = new Container();
  readonly bibSlot = new Container();
  readonly headLayer = new Container();

  private readonly bodyGfx = new Graphics();
  private readonly headGfx = new Graphics();
  private readonly faceDetailsGfx = new Graphics();
  private readonly hairGfx = new Graphics();
  private readonly fxGfx = new Graphics();

  constructor(parentLayer: Container) {
    this.bodyLayer.addChild(this.bodyGfx);
    this.headLayer.addChild(
      this.headGfx,
      this.faceDetailsGfx,
      this.hairGfx,
      this.fxGfx,
    );
    parentLayer.addChild(this.bodyLayer, this.bibSlot, this.headLayer);
  }

  render(
    patient: PatientProfile,
    posture: PatientPosture,
    elapsedMs: number,
    isVictory = false,
    hasGoldTooth = false,
  ): void {
    this.bodyGfx.clear();
    this.headGfx.clear();
    this.faceDetailsGfx.clear();
    this.hairGfx.clear();
    this.fxGfx.clear();

    const { appearance, animation } = patient;
    const skin = parseHexColor(appearance.skinColorHex, 0xffdbb4);
    const skinShadow = parseHexColor(appearance.skinShadowHex, 0xe8b68c);
    const hair = parseHexColor(appearance.hairColorHex, 0x3a2416);
    const shirt = parseHexColor(appearance.shirtColorHex, 0x3a86ff);

    const idleY = Math.sin(animation.idlePhaseRad) * 6;
    const tickleX =
      animation.tickleBounce > 0
        ? Math.sin(elapsedMs * 0.04) * 14 * animation.tickleBounce
        : 0;
    const shakeX =
      animation.headShake > 0
        ? Math.sin(elapsedMs * 0.055) * 32 * animation.headShake
        : 0;
    const turnX = animation.headTurnX * 68;

    const headOffsetX = tickleX + shakeX + turnX;
    const headOffsetY = idleY;
    const bounceSquash =
      animation.bounceEnergy > 0.001
        ? Math.sin(animation.bouncePhaseRad) * 0.075 * animation.bounceEnergy
        : 0;
    this.headLayer.pivot.set(960, 468);
    this.headLayer.position.set(960 + headOffsetX, 468 + headOffsetY);
    this.headLayer.scale.set(1 + bounceSquash, 1 - bounceSquash);
    this.bodyLayer.position.set(headOffsetX * 0.18, idleY * 0.4);

    // 1. Rounded Shoulders, Shaded Collar, Neck & Necklace
    this.drawBodyAndNeck(skin, skinShadow, shirt, patient);

    // 2. Smooth Curved Special Species Back Silhouettes
    const cx = 960;
    const cy = 468;
    this.drawSpecialBackFeatures(cx, cy, hair, skin, patient);

    // 3. Soft Organic Bezier Head, Rounded Ears & 3-Tone Cel Shading
    this.drawEarsAndHead(cx, cy, skin, skinShadow, patient);

    // 4. Cheeks / Makeup & Jaw Stubble (under mouth)
    this.drawMakeup(cx, cy, patient);
    this.drawJawStubble(cx, cy, hair, patient);

    // 5. Plush Sculpted Lips, Deep Mouth Cavity, Scalloped Gums, 16 Rounded Teeth & Tongue
    this.drawMouth(
      cx,
      MOUTH_AIM_CENTER.y,
      patient,
      posture,
      elapsedMs,
      isVictory,
      hasGoldTooth,
    );

    // 6. Sculpted Over-mouth / Chin Beards
    this.drawOverlayBeard(cx, cy, hair, patient, posture);

    // 7. Rounded Cartoon Nose & Piercing
    this.drawNoseAndPiercing(cx, cy, skin, skinShadow, patient);

    // 7b. Contoured Superhero Domino Mask BEFORE eyes
    if (patient.specialTraits.specialSpecies === 'superhero') {
      this.drawSuperheroMask(cx, cy, patient);
    }

    // 8. Layered Expressive Eyes & Tapered Curved Eyebrows
    this.drawEyesAndBrows(cx, cy, skin, patient, posture, elapsedMs);

    // 9. Curved Bezier Hairstyles, Gloss Arcs & Special Front Accessories
    this.drawHair(cx, cy, hair, patient);
    this.drawSpecialFrontFeatures(cx, cy, patient);

    // 10. Plump Shaded Mouth Obstacles
    this.drawMouthObstacle(patient, elapsedMs);

    // 11. Smooth Teardrop Sweat & Tears
    this.drawEmotionFx(cx, cy, patient, elapsedMs);
  }

  private drawBodyAndNeck(
    skin: number,
    skinShadow: number,
    shirt: number,
    patient: PatientProfile,
  ): void {
    const cx = 960;
    const shirtTones = computeCelTones(shirt);
    const skinTones = computeCelTones(skin);

    // Smooth curved shoulders & torso
    this.bodyGfx
      .moveTo(cx - 325, 1085)
      .bezierCurveTo(cx - 310, 880, cx - 265, 795, cx - 125, 772)
      .lineTo(cx + 125, 772)
      .bezierCurveTo(cx + 265, 795, cx + 310, 880, cx + 325, 1085)
      .closePath()
      .fill({ color: shirtTones.base });

    // Right shoulder warm cel-shadow + soft left shoulder rim light
    this.bodyGfx
      .moveTo(cx + 115, 778)
      .bezierCurveTo(cx + 255, 800, cx + 302, 885, cx + 318, 1085)
      .lineTo(cx + 185, 1085)
      .bezierCurveTo(cx + 195, 920, cx + 170, 835, cx + 95, 785)
      .closePath()
      .fill({ color: shirtTones.shadow, alpha: 0.72 });

    this.bodyGfx
      .moveTo(cx - 250, 885)
      .quadraticCurveTo(cx - 210, 805, cx - 125, 790)
      .stroke({ color: shirtTones.highlight, width: 14, cap: 'round', alpha: 0.7 });

    // Clean comic shirt outline
    this.bodyGfx
      .moveTo(cx - 325, 1085)
      .bezierCurveTo(cx - 310, 880, cx - 265, 795, cx - 125, 772)
      .lineTo(cx + 125, 772)
      .bezierCurveTo(cx + 265, 795, cx + 310, 880, cx + 325, 1085)
      .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });

    // Rounded comic neckline collar
    this.bodyGfx
      .ellipse(cx, 784, 118, 38)
      .fill({ color: shirtTones.deepShadow })
      .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM });

    // Curved neck with cel-shaded right side & soft chin shadow
    this.bodyGfx
      .moveTo(cx - 86, 690)
      .quadraticCurveTo(cx - 92, 755, cx - 96, 795)
      .quadraticCurveTo(cx, 822, cx + 96, 795)
      .quadraticCurveTo(cx + 92, 755, cx + 86, 690)
      .closePath()
      .fill({ color: skinTones.base });

    // Neck right cel-shadow & deep chin cast shadow
    this.bodyGfx
      .moveTo(cx + 30, 705)
      .quadraticCurveTo(cx + 62, 755, cx + 52, 804)
      .lineTo(cx + 94, 794)
      .quadraticCurveTo(cx + 90, 752, cx + 84, 692)
      .closePath()
      .fill({ color: skinShadow, alpha: 0.65 });

    this.bodyGfx
      .ellipse(cx, 738, 86, 36)
      .fill({ color: skinTones.deepShadow, alpha: 0.42 });

    this.bodyGfx
      .moveTo(cx - 86, 690)
      .quadraticCurveTo(cx - 92, 755, cx - 96, 795)
      .quadraticCurveTo(cx, 822, cx + 96, 795)
      .quadraticCurveTo(cx + 92, 755, cx + 86, 690)
      .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });

    // Necklace (if attached)
    const { necklaceStyle, necklaceAttached } = patient.appearance;
    if (necklaceAttached && necklaceStyle !== 'none') {
      const yBase = 796;
      if (necklaceStyle === 'gold-chain') {
        this.bodyGfx
          .moveTo(cx - 102, yBase - 14)
          .quadraticCurveTo(cx, yBase + 48, cx + 102, yBase - 14)
          .stroke({ color: COMIC_INK, width: 16, cap: 'round' });
        this.bodyGfx
          .moveTo(cx - 102, yBase - 14)
          .quadraticCurveTo(cx, yBase + 48, cx + 102, yBase - 14)
          .stroke({ color: COMIC_COLORS.gold, width: 9, cap: 'round' });
        this.bodyGfx
          .moveTo(cx - 58, yBase + 10)
          .quadraticCurveTo(cx, yBase + 34, cx + 52, yBase + 12)
          .stroke({ color: 0xfff8c9, width: 3.5, cap: 'round', alpha: 0.85 });
      } else {
        const beadColor =
          necklaceStyle === 'pearls' ? 0xfffdf7 : COMIC_COLORS.tealPop;
        for (let i = -4; i <= 4; i++) {
          const t = i / 4;
          const bx = cx + t * 98;
          const by = yBase + 24 * (1 - t * t);
          drawCelCircle(
            this.bodyGfx,
            bx,
            by,
            11.5,
            i % 2 === 0 ? beadColor : COMIC_COLORS.yellowPop,
            3.5,
          );
        }
      }
    }
  }

  private drawEarsAndHead(
    cx: number,
    cy: number,
    skin: number,
    skinShadow: number,
    patient: PatientProfile,
  ): void {
    const skinTones = computeCelTones(skin);

    // Smooth plump cartoon ears with shaded inner curve
    for (const dir of [-1, 1]) {
      const ex = cx + dir * 278;
      const ey = cy - 16;
      drawCelEllipse(this.headGfx, ex, ey, 45, 62, skin, COMIC_OUTLINE_THICK);
      this.headGfx
        .ellipse(ex - dir * 8, ey + 6, 19, 30)
        .fill({ color: skinShadow, alpha: 0.85 });
      this.headGfx
        .moveTo(ex - dir * 14, ey - 10)
        .quadraticCurveTo(ex + dir * 6, ey + 2, ex - dir * 6, ey + 24)
        .stroke({ color: COMIC_INK, width: 4, cap: 'round' });

      const { earringStyle, earringsAttached } = patient.appearance;
      if (earringsAttached && earringStyle !== 'none') {
        const ly = ey + 58;
        if (earringStyle === 'hoops') {
          this.headGfx
            .circle(ex + dir * 8, ly + 10, 18)
            .stroke({ color: COMIC_INK, width: 9 });
          this.headGfx
            .circle(ex + dir * 8, ly + 10, 18)
            .stroke({ color: COMIC_COLORS.gold, width: 4.5 });
          this.headGfx
            .circle(ex + dir * 2, ly + 2, 3.5)
            .fill({ color: 0xffffff, alpha: 0.9 });
        } else if (earringStyle === 'studs') {
          drawCelCircle(this.headGfx, ex + dir * 6, ly, 10.5, COMIC_COLORS.tealPop, 4);
        } else {
          drawComicStarburst(
            this.headGfx,
            ex + dir * 8,
            ly + 8,
            18,
            8.5,
            5,
            COMIC_COLORS.yellowPop,
            3.5,
          );
        }
      }
    }

    // Soft, plush, cubic-Bezier organic cartoon head (zero harsh polygon corners!)
    const traceHeadPath = (g: Graphics): void => {
      g.moveTo(cx, cy - 270)
        // Upper right forehead & temple
        .bezierCurveTo(cx + 165, cy - 270, cx + 266, cy - 188, cx + 278, cy - 35)
        // Plump right comic cheek & jaw curve
        .bezierCurveTo(cx + 292, cy + 125, cx + 236, cy + 258, cx + 96, cy + 282)
        // Soft rounded chin
        .bezierCurveTo(cx + 38, cy + 292, cx - 38, cy + 292, cx - 96, cy + 282)
        // Plump left comic cheek & jaw curve
        .bezierCurveTo(cx - 236, cy + 258, cx - 292, cy + 125, cx - 278, cy - 35)
        // Upper left temple & crown
        .bezierCurveTo(cx - 266, cy - 188, cx - 165, cy - 270, cx, cy - 270)
        .closePath();
    };

    // Base skin fill
    traceHeadPath(this.headGfx);
    this.headGfx.fill({ color: skinTones.base });

    // Smooth sweeping right-side & under-chin cel-shadow crescent hugging exact head contour
    this.headGfx
      .moveTo(cx + 150, cy - 228)
      .bezierCurveTo(cx + 235, cy - 178, cx + 272, cy - 115, cx + 278, cy - 35)
      .bezierCurveTo(cx + 292, cy + 125, cx + 236, cy + 258, cx + 96, cy + 282)
      .bezierCurveTo(cx + 38, cy + 292, cx - 22, cy + 291, cx - 64, cy + 286)
      .bezierCurveTo(cx + 76, cy + 266, cx + 178, cy + 206, cx + 214, cy + 94)
      .bezierCurveTo(cx + 238, cy + 4, cx + 225, cy - 135, cx + 150, cy - 228)
      .closePath()
      .fill({ color: skinShadow, alpha: 0.65 });

    // Creamy left-side forehead & temple rim highlight (gives instant 3D cartoon volume!)
    this.headGfx
      .moveTo(cx - 185, cy - 182)
      .bezierCurveTo(cx - 238, cy - 108, cx - 252, cy - 10, cx - 236, cy + 72)
      .stroke({ color: skinTones.highlight, width: 22, cap: 'round', alpha: 0.65 });

    // Soft forehead specular oval & gentle cheek gloss
    this.headGfx
      .ellipse(cx - 72, cy - 196, 68, 26)
      .fill({ color: skinTones.highlight, alpha: 0.5 });

    // Soft subtle hair-shadow band on top of forehead
    this.headGfx
      .ellipse(cx, cy - 216, 198, 30)
      .fill({ color: skinShadow, alpha: 0.32 });

    // Final crisp, rounded comic ink contour
    traceHeadPath(this.headGfx);
    this.headGfx.stroke({
      color: COMIC_INK,
      width: COMIC_OUTLINE_THICK,
      join: 'round',
    });
  }

  private drawMakeup(cx: number, cy: number, patient: PatientProfile): void {
    const { makeupStyle, makeupColorHex, makeupIntegrity } = patient.appearance;
    if (makeupStyle === 'none' || makeupIntegrity <= 0.05) return;

    const makeupColor = parseHexColor(makeupColorHex, 0xff4d6d);
    const alpha = 0.52 * makeupIntegrity;

    if (makeupStyle === 'blush' || makeupStyle === 'full-glam') {
      for (const side of [-1, 1]) {
        this.faceDetailsGfx
          .ellipse(cx + side * 194, cy + 24, 42, 24)
          .fill({ color: makeupColor, alpha });
        // Cute cartoon cheek shine dot
        this.faceDetailsGfx
          .ellipse(cx + side * 184, cy + 16, 11, 6)
          .fill({ color: 0xffffff, alpha: alpha * 0.7 });
      }
    }

    if (makeupStyle === 'eyeshadow' || makeupStyle === 'full-glam') {
      this.faceDetailsGfx
        .ellipse(cx - 112, cy - 134, 52, 22)
        .fill({ color: makeupColor, alpha: alpha * 1.1 });
      this.faceDetailsGfx
        .ellipse(cx + 112, cy - 134, 52, 22)
        .fill({ color: makeupColor, alpha: alpha * 1.1 });
    }
  }

  private drawJawStubble(
    cx: number,
    cy: number,
    hair: number,
    patient: PatientProfile,
  ): void {
    const { beardStyle, beardCoverage } = patient.appearance;
    if (beardStyle !== 'stubble' || beardCoverage <= 0.05) return;

    this.faceDetailsGfx
      .ellipse(cx, cy + 178, 212, 92)
      .fill({ color: hair, alpha: 0.24 * beardCoverage });
  }

  private drawMouth(
    cx: number,
    mouthY: number,
    patient: PatientProfile,
    posture: PatientPosture,
    elapsedMs: number,
    isVictory = false,
    hasGoldTooth = false,
  ): void {
    const { appearance, animation, teethLayout } = patient;
    const lipBase =
      appearance.makeupStyle !== 'none' && appearance.makeupIntegrity > 0.1
        ? parseHexColor(appearance.lipglossColorHex, 0xff4d79)
        : 0xeb6b7d;
    const lipTones = computeCelTones(lipBase);

    if (isVictory) {
      // Big beaming curved cartoon victory grin with sparkling white teeth (plus Pirate gold tooth!)
      const traceSmile = (g: Graphics): void => {
        g.moveTo(cx - 196, mouthY - 22)
          .quadraticCurveTo(cx, mouthY - 4, cx + 196, mouthY - 22)
          .bezierCurveTo(cx + 180, mouthY + 64, cx + 92, mouthY + 104, cx, mouthY + 104)
          .bezierCurveTo(cx - 92, mouthY + 104, cx - 180, mouthY + 64, cx - 196, mouthY - 22)
          .closePath();
      };

      // Soft outer lip rim
      this.faceDetailsGfx
        .ellipse(cx, mouthY + 34, 212, 82)
        .fill({ color: lipTones.base, alpha: 0.25 });

      traceSmile(this.faceDetailsGfx);
      this.faceDetailsGfx.fill({ color: COMIC_COLORS.toothWhite });

      // Subtle cel-shadow along bottom of grin
      this.faceDetailsGfx
        .moveTo(cx - 165, mouthY + 46)
        .quadraticCurveTo(cx, mouthY + 98, cx + 165, mouthY + 46)
        .quadraticCurveTo(cx, mouthY + 108, cx - 165, mouthY + 46)
        .fill({ color: COMIC_COLORS.toothShadow, alpha: 0.65 });

      if (hasGoldTooth) {
        const goldTones = computeCelTones(COMIC_COLORS.gold);
        // Contoured gold tooth reaching seamlessly from upper lip arch to curved bite line
        this.faceDetailsGfx
          .moveTo(cx + 52, mouthY - 15)
          .quadraticCurveTo(cx + 79, mouthY - 17, cx + 106, mouthY - 18)
          .lineTo(cx + 106, mouthY + 34)
          .quadraticCurveTo(cx + 79, mouthY + 38, cx + 52, mouthY + 39)
          .closePath()
          .fill({ color: goldTones.base });
        this.faceDetailsGfx
          .moveTo(cx + 88, mouthY - 16)
          .lineTo(cx + 106, mouthY - 17)
          .lineTo(cx + 106, mouthY + 34)
          .lineTo(cx + 88, mouthY + 36)
          .closePath()
          .fill({ color: goldTones.shadow, alpha: 0.65 });
        this.faceDetailsGfx
          .roundRect(cx + 58, mouthY - 10, 15, 36, 5)
          .fill({ color: goldTones.rim, alpha: 0.92 });
      }

      // Crisp curved tooth divider lines
      this.faceDetailsGfx
        .moveTo(cx - 172, mouthY + 26)
        .quadraticCurveTo(cx, mouthY + 48, cx + 172, mouthY + 26)
        .stroke({ color: COMIC_INK, width: 4, cap: 'round' });
      for (const dx of [-106, -52, 0, 52, 106]) {
        this.faceDetailsGfx
          .moveTo(cx + dx, mouthY - 16)
          .lineTo(cx + dx, mouthY + 66)
          .stroke({ color: COMIC_INK, width: 4, cap: 'round' });
      }

      traceSmile(this.faceDetailsGfx);
      this.faceDetailsGfx.stroke({
        color: COMIC_INK,
        width: COMIC_OUTLINE_THICK,
        join: 'round',
      });
      return;
    }

    if (!posture.mouthOpen) {
      // Soft sculpted closed lips with cupid's bow & glossy lower-lip shine
      const smileCurve =
        animation.emotion === 'happy' ||
        animation.emotion === 'relieved' ||
        animation.emotion === 'tickled'
          ? 52
          : animation.emotion === 'sad' ||
              animation.emotion === 'scared' ||
              animation.emotion === 'angry'
            ? -34
            : 14;

      // Plump upper & lower lip cushion
      this.faceDetailsGfx
        .moveTo(cx - 132, mouthY)
        .quadraticCurveTo(cx, mouthY + smileCurve + 24, cx + 132, mouthY)
        .quadraticCurveTo(cx, mouthY + smileCurve - 26, cx - 132, mouthY)
        .fill({ color: lipTones.base })
        .stroke({ color: COMIC_INK, width: 5, join: 'round' });

      // Gloss highlight on lower lip
      this.faceDetailsGfx
        .moveTo(cx - 46, mouthY + smileCurve * 0.62 + 8)
        .quadraticCurveTo(cx, mouthY + smileCurve * 0.72 + 14, cx + 46, mouthY + smileCurve * 0.62 + 8)
        .stroke({ color: lipTones.rim, width: 6, cap: 'round', alpha: 0.75 });

      // Expressive mouth crease line
      this.faceDetailsGfx
        .moveTo(cx - 132, mouthY)
        .quadraticCurveTo(cx, mouthY + smileCurve, cx + 132, mouthY)
        .stroke({ color: COMIC_INK, width: 7.5, cap: 'round' });
      return;
    }

    // Wide open comic mouth with sculpted 3-tone plush lips!
    const lipRx = MOUTH_CAVITY_RX + 24;
    const lipRy = MOUTH_CAVITY_RY + 18;

    // Subtle soft shadow cast under lower lip onto chin
    this.faceDetailsGfx
      .ellipse(cx, mouthY + lipRy - 4, lipRx * 0.56, 16)
      .fill({ color: COMIC_INK, alpha: 0.14 });

    // Sculpted outer lip contour with subtle cupid's bow on top
    const traceOuterLips = (g: Graphics): void => {
      g.moveTo(cx - lipRx, mouthY)
        .bezierCurveTo(
          cx - lipRx,
          mouthY - lipRy * 0.85,
          cx - 72,
          mouthY - lipRy - 10,
          cx,
          mouthY - lipRy + 4,
        )
        .bezierCurveTo(
          cx + 72,
          mouthY - lipRy - 10,
          cx + lipRx,
          mouthY - lipRy * 0.85,
          cx + lipRx,
          mouthY,
        )
        .bezierCurveTo(
          cx + lipRx,
          mouthY + lipRy * 0.92,
          cx + 125,
          mouthY + lipRy + 6,
          cx,
          mouthY + lipRy + 6,
        )
        .bezierCurveTo(
          cx - 125,
          mouthY + lipRy + 6,
          cx - lipRx,
          mouthY + lipRy * 0.92,
          cx - lipRx,
          mouthY,
        )
        .closePath();
    };

    traceOuterLips(this.faceDetailsGfx);
    this.faceDetailsGfx.fill({ color: lipTones.base });

    // Lower lip cel-shadow & glossy specular streak
    this.faceDetailsGfx
      .ellipse(cx, mouthY + lipRy - 10, 128, 12)
      .fill({ color: lipTones.shadow, alpha: 0.55 });
    this.faceDetailsGfx
      .moveTo(cx - 72, mouthY + lipRy - 4)
      .quadraticCurveTo(cx, mouthY + lipRy + 4, cx + 68, mouthY + lipRy - 5)
      .stroke({ color: lipTones.rim, width: 7, cap: 'round', alpha: 0.8 });

    traceOuterLips(this.faceDetailsGfx);
    this.faceDetailsGfx.stroke({
      color: COMIC_INK,
      width: COMIC_OUTLINE_THICK,
      join: 'round',
    });

    // Dark mouth cavity + deeper throat oval for real 3D depth!
    this.faceDetailsGfx
      .ellipse(cx, mouthY, MOUTH_CAVITY_RX, MOUTH_CAVITY_RY)
      .fill({ color: COMIC_COLORS.mouthDark })
      .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM });
    this.faceDetailsGfx
      .ellipse(cx, mouthY + 4, MOUTH_CAVITY_RX * 0.72, MOUTH_CAVITY_RY * 0.62)
      .fill({ color: COMIC_COLORS.mouthDeep, alpha: 0.85 });

    // Soft shaded upper & lower gums with genuinely scalloped tooth-neck arches
    this.faceDetailsGfx
      .ellipse(cx, mouthY - 94, 198, 32)
      .fill({ color: COMIC_COLORS.gumPink });
    this.faceDetailsGfx
      .ellipse(cx, mouthY - 104, 178, 16)
      .fill({ color: COMIC_COLORS.gumShadow, alpha: 0.55 });

    this.faceDetailsGfx
      .ellipse(cx, mouthY + 96, 198, 32)
      .fill({ color: COMIC_COLORS.gumPink });
    this.faceDetailsGfx
      .ellipse(cx, mouthY + 106, 178, 16)
      .fill({ color: COMIC_COLORS.gumShadow, alpha: 0.55 });

    // Scalloped gum papillae hugging each tooth socket
    for (const tooth of teethLayout) {
      const collarY =
        tooth.arch === 'upper'
          ? tooth.center.y - tooth.height * 0.48
          : tooth.center.y + tooth.height * 0.48;
      this.faceDetailsGfx
        .ellipse(tooth.center.x, collarY, tooth.width * 0.58, 13)
        .fill({ color: COMIC_COLORS.gumPink });
      this.faceDetailsGfx
        .ellipse(
          tooth.center.x,
          collarY + (tooth.arch === 'upper' ? -4 : 4),
          tooth.width * 0.42,
          5.5,
        )
        .fill({ color: COMIC_COLORS.gumShadow, alpha: 0.48 });
    }

    // All 16 rounded 3-tone cel-shaded teeth
    for (const tooth of teethLayout) {
      const isBrokenFang =
        patient.specialTraits.brokenVampireFangSlot === tooth.index;
      this.drawSingleTooth(tooth, appearance.toothShape, isBrokenFang);
    }

    // Yeti icicles (smooth glossy icicles with bright ice rim)
    if (patient.specialTraits.hasIcicles) {
      for (const tooth of teethLayout) {
        if (tooth.arch !== 'upper' || tooth.col % 2 !== 0) continue;
        const ix = tooth.center.x;
        const iy = tooth.center.y + tooth.height / 2 - 4;
        drawSmoothTeardrop(
          this.faceDetailsGfx,
          ix,
          iy + 34,
          ix,
          iy,
          10,
          0x90e0ef,
          3,
        );
        this.faceDetailsGfx
          .moveTo(ix - 3, iy + 6)
          .lineTo(ix - 1, iy + 22)
          .stroke({ color: 0xffffff, width: 2.5, cap: 'round', alpha: 0.85 });
      }
    }

    // Plush curved tongue with shadow & wet gloss!
    if (posture.tongueOut) {
      const wag = Math.sin(elapsedMs * 0.012) * 8;
      const traceTongue = (g: Graphics): void => {
        g.moveTo(cx - 86, mouthY + 22)
          .bezierCurveTo(
            cx - 94,
            mouthY + 130,
            cx - 65 + wag,
            mouthY + 206,
            cx + wag,
            mouthY + 208,
          )
          .bezierCurveTo(
            cx + 65 + wag,
            mouthY + 206,
            cx + 94,
            mouthY + 130,
            cx + 86,
            mouthY + 22,
          )
          .quadraticCurveTo(cx, mouthY + 10, cx - 86, mouthY + 22)
          .closePath();
      };

      traceTongue(this.faceDetailsGfx);
      this.faceDetailsGfx.fill({ color: COMIC_COLORS.tonguePink });
      // Side shadow & glossy specular bubble
      this.faceDetailsGfx
        .ellipse(cx + 34 + wag * 0.4, mouthY + 128, 28, 52)
        .fill({ color: COMIC_COLORS.tongueShadow, alpha: 0.42 });
      this.faceDetailsGfx
        .ellipse(cx - 30 + wag * 0.3, mouthY + 95, 16, 32)
        .fill({ color: 0xffa6be, alpha: 0.65 });
      this.faceDetailsGfx
        .moveTo(cx + wag * 0.25, mouthY + 34)
        .quadraticCurveTo(cx + wag * 0.55, mouthY + 105, cx + wag * 0.72, mouthY + 168)
        .stroke({ color: COMIC_COLORS.tongueShadow, width: 6, cap: 'round' });
      traceTongue(this.faceDetailsGfx);
      this.faceDetailsGfx.stroke({
        color: COMIC_INK,
        width: COMIC_OUTLINE_MEDIUM,
        join: 'round',
      });
    } else {
      drawCelEllipse(
        this.faceDetailsGfx,
        cx,
        mouthY + 38,
        112,
        36,
        COMIC_COLORS.tonguePink,
        5,
      );
      this.faceDetailsGfx
        .moveTo(cx - 46, mouthY + 36)
        .quadraticCurveTo(cx, mouthY + 24, cx + 46, mouthY + 36)
        .stroke({ color: COMIC_COLORS.tongueShadow, width: 4, cap: 'round', alpha: 0.65 });
    }

    // Glossy comic drool strand
    if (posture.droolLevel > 0.22) {
      const droolLen = 35 + posture.droolLevel * 115;
      const sway = Math.sin(elapsedMs * 0.008) * 6;
      const dx = cx + 210;
      const dy = mouthY + 56;
      this.fxGfx
        .moveTo(dx, dy)
        .quadraticCurveTo(dx + sway, dy + droolLen * 0.55, dx + sway * 1.4, dy + droolLen)
        .stroke({ color: 0x72efdd, width: 14, cap: 'round', alpha: 0.9 });
      drawCelCircle(
        this.fxGfx,
        dx + sway * 1.4,
        dy + droolLen + 6,
        12.5,
        0x72efdd,
        3.5,
      );
    }
  }

  private drawSingleTooth(
    tooth: ToothSlotLayout,
    shape: string,
    isBrokenFang = false,
  ): void {
    const { x, y } = tooth.center;
    const hw = tooth.width / 2;
    const hh = tooth.height / 2;

    if (isBrokenFang && tooth.arch === 'upper') {
      const traceBroken = (g: Graphics): void => {
        g.moveTo(x - hw, y - hh)
          .lineTo(x + hw, y - hh)
          .lineTo(x + hw * 0.72, y + hh * 0.2)
          .lineTo(x + hw * 0.14, y - hh * 0.12)
          .lineTo(x - hw * 0.34, y + hh * 0.44)
          .lineTo(x - hw * 0.84, y + hh * 0.08)
          .closePath();
      };
      traceBroken(this.faceDetailsGfx);
      this.faceDetailsGfx.fill({ color: COMIC_COLORS.toothWhite });
      // Right-side shadow & left enamel highlight
      this.faceDetailsGfx
        .moveTo(x + hw * 0.2, y - hh)
        .lineTo(x + hw, y - hh)
        .lineTo(x + hw * 0.72, y + hh * 0.2)
        .lineTo(x + hw * 0.14, y - hh * 0.12)
        .closePath()
        .fill({ color: COMIC_COLORS.toothShadow, alpha: 0.65 });
      this.faceDetailsGfx
        .moveTo(x - hw * 0.65, y - hh + 5)
        .lineTo(x - hw * 0.45, y + hh * 0.12)
        .stroke({ color: 0xffffff, width: 3.5, cap: 'round', alpha: 0.9 });
      traceBroken(this.faceDetailsGfx);
      this.faceDetailsGfx.stroke({ color: COMIC_INK, width: 4.5, join: 'round' });
      return;
    }

    if (shape === 'extra-pointy') {
      const tipY = tooth.arch === 'upper' ? y + hh + 4 : y - hh - 4;
      const baseY = tooth.arch === 'upper' ? y - hh : y + hh;
      const traceFang = (g: Graphics): void => {
        g.moveTo(x - hw, baseY)
          .quadraticCurveTo(x - hw * 0.65, y, x, tipY)
          .quadraticCurveTo(x + hw * 0.65, y, x + hw, baseY)
          .closePath();
      };
      traceFang(this.faceDetailsGfx);
      this.faceDetailsGfx.fill({ color: COMIC_COLORS.toothWhite });
      // Right-half cel shadow following fang curve
      this.faceDetailsGfx
        .moveTo(x + hw * 0.12, baseY)
        .quadraticCurveTo(x + hw * 0.25, y, x, tipY)
        .quadraticCurveTo(x + hw * 0.65, y, x + hw, baseY)
        .closePath()
        .fill({ color: COMIC_COLORS.toothShadow, alpha: 0.65 });
      this.faceDetailsGfx
        .moveTo(x - hw * 0.45, baseY + (tooth.arch === 'upper' ? 6 : -6))
        .lineTo(x - hw * 0.12, y)
        .stroke({ color: 0xffffff, width: 3.5, cap: 'round', alpha: 0.92 });
      traceFang(this.faceDetailsGfx);
      this.faceDetailsGfx.stroke({ color: COMIC_INK, width: 4.5, join: 'round' });
      return;
    }

    // Softly sculpted rounded tooth crown with contoured 3-tone shading & gloss!
    const radius = shape === 'round-cute' ? 14 : shape === 'wide-square' ? 7 : 11;
    this.faceDetailsGfx
      .roundRect(x - hw, y - hh, tooth.width, tooth.height, radius)
      .fill({ color: COMIC_COLORS.toothWhite });

    // Contoured right-and-root cel-shadow curving smoothly inside the tooth silhouette
    const rootY = tooth.arch === 'upper' ? y - hh : y + hh;
    const tipEdgeY = tooth.arch === 'upper' ? y + hh : y - hh;
    this.faceDetailsGfx
      .moveTo(x + hw * 0.28, rootY)
      .lineTo(x + hw - 2, rootY)
      .quadraticCurveTo(x + hw, y, x + hw - 2, tipEdgeY)
      .quadraticCurveTo(x + hw * 0.35, tipEdgeY, x + hw * 0.12, tipEdgeY)
      .quadraticCurveTo(x + hw * 0.44, y, x + hw * 0.28, rootY)
      .closePath()
      .fill({ color: COMIC_COLORS.toothShadow, alpha: 0.64 });

    // Glossy enamel shine streak on upper-left
    this.faceDetailsGfx
      .roundRect(x - hw + 5, y - hh + 5, tooth.width * 0.26, tooth.height * 0.42, 4)
      .fill({ color: 0xffffff, alpha: 0.92 });

    this.faceDetailsGfx
      .roundRect(x - hw, y - hh, tooth.width, tooth.height, radius)
      .stroke({ color: COMIC_INK, width: 4.2 });
  }

  private drawOverlayBeard(
    cx: number,
    cy: number,
    hair: number,
    patient: PatientProfile,
    posture: PatientPosture,
  ): void {
    const { beardStyle, beardCoverage } = patient.appearance;
    if (
      beardStyle === 'none' ||
      beardStyle === 'stubble' ||
      beardCoverage <= 0.05
    ) {
      return;
    }

    const hairTones = computeCelTones(hair);
    const alpha = Math.min(1, beardCoverage + 0.15);

    if (beardStyle === 'mustache') {
      const my = posture.mouthOpen ? cy - 26 : cy + 48;
      // Plush curled cartoon handlebar mustache
      const traceMustache = (g: Graphics): void => {
        g.moveTo(cx, my + 4)
          .bezierCurveTo(cx - 28, my - 18, cx - 86, my - 10, cx - 118, my + 16)
          .bezierCurveTo(cx - 94, my + 38, cx - 34, my + 32, cx, my + 18)
          .bezierCurveTo(cx + 34, my + 32, cx + 94, my + 38, cx + 118, my + 16)
          .bezierCurveTo(cx + 86, my - 10, cx + 28, my - 18, cx, my + 4)
          .closePath();
      };
      traceMustache(this.faceDetailsGfx);
      this.faceDetailsGfx.fill({ color: hairTones.base, alpha });
      this.faceDetailsGfx
        .moveTo(cx + 14, my + 18)
        .quadraticCurveTo(cx + 68, my + 32, cx + 110, my + 16)
        .stroke({ color: hairTones.shadow, width: 9, cap: 'round', alpha: alpha * 0.65 });
      this.faceDetailsGfx
        .moveTo(cx - 72, my + 8)
        .quadraticCurveTo(cx - 35, my - 2, cx - 12, my + 6)
        .stroke({ color: hairTones.highlight, width: 5, cap: 'round', alpha: alpha * 0.7 });
      traceMustache(this.faceDetailsGfx);
      this.faceDetailsGfx.stroke({ color: COMIC_INK, width: 5, join: 'round' });
      return;
    }

    if (beardStyle === 'goatee') {
      const traceGoatee = (g: Graphics): void => {
        g.moveTo(cx - 72, cy + 258)
          .quadraticCurveTo(cx, cy + 246, cx + 72, cy + 258)
          .bezierCurveTo(cx + 68, cy + 312, cx + 32, cy + 338, cx, cy + 340)
          .bezierCurveTo(cx - 32, cy + 338, cx - 68, cy + 312, cx - 72, cy + 258)
          .closePath();
      };
      traceGoatee(this.faceDetailsGfx);
      this.faceDetailsGfx.fill({ color: hairTones.base, alpha });
      this.faceDetailsGfx
        .moveTo(cx + 20, cy + 258)
        .bezierCurveTo(cx + 55, cy + 272, cx + 52, cy + 318, cx, cy + 338)
        .bezierCurveTo(cx + 22, cy + 312, cx + 28, cy + 280, cx + 20, cy + 258)
        .closePath()
        .fill({ color: hairTones.shadow, alpha: alpha * 0.65 });
      this.faceDetailsGfx
        .moveTo(cx - 46, cy + 276)
        .quadraticCurveTo(cx - 32, cy + 305, cx - 12, cy + 318)
        .stroke({ color: hairTones.highlight, width: 6, cap: 'round', alpha: alpha * 0.65 });
      traceGoatee(this.faceDetailsGfx);
      this.faceDetailsGfx.stroke({ color: COMIC_INK, width: 6, join: 'round' });
      return;
    }

    if (beardStyle === 'full-beard') {
      const traceFull = (g: Graphics): void => {
        g.moveTo(cx - 254, cy + 112)
          .bezierCurveTo(cx - 248, cy + 265, cx - 128, cy + 340, cx, cy + 342)
          .bezierCurveTo(cx + 128, cy + 340, cx + 248, cy + 265, cx + 254, cy + 112)
          .bezierCurveTo(cx + 220, cy + 215, cx + 125, cy + 272, cx, cy + 272)
          .bezierCurveTo(cx - 125, cy + 272, cx - 220, cy + 215, cx - 254, cy + 112)
          .closePath();
      };
      traceFull(this.faceDetailsGfx);
      this.faceDetailsGfx.fill({ color: hairTones.base, alpha });
      this.faceDetailsGfx
        .moveTo(cx + 254, cy + 112)
        .bezierCurveTo(cx + 248, cy + 265, cx + 128, cy + 340, cx, cy + 342)
        .bezierCurveTo(cx + 92, cy + 312, cx + 178, cy + 246, cx + 220, cy + 165)
        .closePath()
        .fill({ color: hairTones.shadow, alpha: alpha * 0.62 });
      this.faceDetailsGfx
        .moveTo(cx - 196, cy + 218)
        .quadraticCurveTo(cx - 125, cy + 286, cx - 38, cy + 305)
        .stroke({ color: hairTones.highlight, width: 9, cap: 'round', alpha: alpha * 0.58 });
      traceFull(this.faceDetailsGfx);
      this.faceDetailsGfx.stroke({ color: COMIC_INK, width: 6, join: 'round' });
      return;
    }

    // Fluffy curved wizard long-beard (shave gag!) with 3-tone shading
    const extraLen = 120 * beardCoverage;
    const traceLong = (g: Graphics): void => {
      g.moveTo(cx - 236, cy + 72)
        .bezierCurveTo(
          cx - 230,
          cy + 230 + extraLen * 0.45,
          cx - 122,
          cy + 316 + extraLen,
          cx,
          cy + 326 + extraLen,
        )
        .bezierCurveTo(
          cx + 122,
          cy + 316 + extraLen,
          cx + 230,
          cy + 230 + extraLen * 0.45,
          cx + 236,
          cy + 72,
        )
        .bezierCurveTo(cx + 190, cy + 188, cx + 95, cy + 228, cx, cy + 228)
        .bezierCurveTo(cx - 95, cy + 228, cx - 190, cy + 188, cx - 236, cy + 72)
        .closePath();
    };
    traceLong(this.faceDetailsGfx);
    this.faceDetailsGfx.fill({ color: hairTones.base, alpha });
    this.faceDetailsGfx
      .moveTo(cx + 236, cy + 72)
      .bezierCurveTo(
        cx + 230,
        cy + 230 + extraLen * 0.45,
        cx + 122,
        cy + 316 + extraLen,
        cx,
        cy + 326 + extraLen,
      )
      .bezierCurveTo(
        cx + 88,
        cy + 278 + extraLen * 0.72,
        cx + 168,
        cy + 210 + extraLen * 0.35,
        cx + 206,
        cy + 125,
      )
      .closePath()
      .fill({ color: hairTones.shadow, alpha: alpha * 0.62 });
    this.faceDetailsGfx
      .moveTo(cx - 170, cy + 192)
      .quadraticCurveTo(cx - 110, cy + 266 + extraLen * 0.55, cx - 26, cy + 292 + extraLen * 0.85)
      .stroke({ color: hairTones.highlight, width: 10, cap: 'round', alpha: alpha * 0.6 });
    traceLong(this.faceDetailsGfx);
    this.faceDetailsGfx.stroke({ color: COMIC_INK, width: 6, join: 'round' });
  }

  private drawNoseAndPiercing(
    cx: number,
    cy: number,
    skin: number,
    skinShadow: number,
    patient: PatientProfile,
  ): void {
    const species = patient.specialTraits.specialSpecies;
    const sniffOffsetY = patient.specialTraits.nervousEyeScan
      ? Math.sin(patient.animation.sniffPhase) * 4
      : 0;
    const ny = cy - 56 + sniffOffsetY;

    if (species === 'dog' || species === 'lion') {
      // Plush 3-tone animal muzzle cushions + big glossy snout above upper lip (leaves mouth 100% clear)
      const muzzleCol = mixColor(skin, 0xfff8e7, 0.52);
      for (const dir of [-1, 1]) {
        drawCelEllipse(this.faceDetailsGfx, cx + dir * 42, ny + 12, 42, 24, muzzleCol, 4.5);
        for (const dx of [-12, 0, 12]) {
          this.faceDetailsGfx
            .circle(cx + dir * 42 + dx, ny + 14, 3)
            .fill({ color: COMIC_INK, alpha: 0.7 });
        }
      }
      drawCelEllipse(this.faceDetailsGfx, cx, ny - 6, 34, 22, 0x2b1b22, 5);
      this.faceDetailsGfx
        .ellipse(cx - 10, ny - 13, 10, 5)
        .fill({ color: 0xffffff, alpha: 0.55 });
    } else if (species === 'cat' || species === 'rabbit') {
      // Cute bunny/kitty cheek pads + glossy pink heart-button nose!
      const padCol = mixColor(skin, 0xffffff, 0.45);
      for (const dir of [-1, 1]) {
        drawCelEllipse(this.faceDetailsGfx, cx + dir * 32, ny + 12, 30, 18, padCol, 4);
      }
      this.faceDetailsGfx
        .moveTo(cx - 22, ny - 10)
        .quadraticCurveTo(cx, ny - 20, cx + 22, ny - 10)
        .quadraticCurveTo(cx + 12, ny + 12, cx, ny + 14)
        .quadraticCurveTo(cx - 12, ny + 12, cx - 22, ny - 10)
        .closePath()
        .fill({ color: 0xff6b9d })
        .stroke({ color: COMIC_INK, width: 4.5, join: 'round' });
      this.faceDetailsGfx
        .ellipse(cx - 6, ny - 6, 7, 3.5)
        .fill({ color: 0xffffff, alpha: 0.78 });
    } else if (species === 'dinosaur') {
      // Expressive comic dino nostrils & snout ridge with 3-tone scale gleam!
      for (const dir of [-1, 1]) {
        this.faceDetailsGfx
          .ellipse(cx + dir * 34, ny - 4, 15, 9)
          .fill({ color: 0x1b4332 })
          .stroke({ color: COMIC_INK, width: 4 });
        this.faceDetailsGfx
          .ellipse(cx + dir * 30, ny - 15, 8, 3.5)
          .fill({ color: 0x95d5b2, alpha: 0.78 });
        this.faceDetailsGfx
          .moveTo(cx + dir * 46, ny - 14)
          .quadraticCurveTo(cx + dir * 34, ny - 24, cx + dir * 20, ny - 16)
          .stroke({ color: COMIC_INK, width: 4.5, cap: 'round' });
      }
    } else if (species === 'sloth') {
      // Wide adorable sloth button nose + rosy grin cushions
      drawCelEllipse(this.faceDetailsGfx, cx, ny + 2, 34, 18, 0x3b262a, 5);
      for (const dir of [-1, 1]) {
        this.faceDetailsGfx
          .circle(cx + dir * 13, ny + 4, 5)
          .fill({ color: 0x160f12 });
      }
      this.faceDetailsGfx
        .ellipse(cx - 8, ny - 5, 9, 4)
        .fill({ color: 0xffffff, alpha: 0.45 });
    } else if (species === 'meerkat') {
      // Curious twitching dark meerkat sniffer snout
      drawCelEllipse(this.faceDetailsGfx, cx, ny + 4, 24, 16, 0x3b262a, 4.5);
      this.faceDetailsGfx
        .ellipse(cx - 6, ny - 1, 7, 3.5)
        .fill({ color: 0xffffff, alpha: 0.55 });
    } else {
      // Soft cast shadow beneath human/yeti/superhero/pirate/vampire nose
      this.faceDetailsGfx
        .ellipse(cx + 4, ny + 26, 26, 10)
        .fill({ color: skinShadow, alpha: 0.72 });

      const noseColor = mixColor(skin, skinShadow, 0.35);
      const noseTones = computeCelTones(noseColor);

      this.faceDetailsGfx
        .moveTo(cx - 18, ny - 26)
        .bezierCurveTo(cx - 32, ny + 18, cx - 14, ny + 26, cx + 6, ny + 24)
        .bezierCurveTo(cx + 34, ny + 22, cx + 38, ny - 6, cx + 12, ny - 24)
        .quadraticCurveTo(cx - 4, ny - 34, cx - 18, ny - 26)
        .closePath()
        .fill({ color: noseTones.base });

      this.faceDetailsGfx
        .ellipse(cx + 6, ny + 14, 18, 7)
        .fill({ color: noseTones.shadow, alpha: 0.55 });

      this.faceDetailsGfx
        .ellipse(cx - 4, ny - 4, 10, 6)
        .fill({ color: noseTones.rim, alpha: 0.85 });

      this.faceDetailsGfx
        .moveTo(cx - 18, ny - 26)
        .bezierCurveTo(cx - 32, ny + 18, cx - 14, ny + 26, cx + 6, ny + 24)
        .bezierCurveTo(cx + 34, ny + 22, cx + 38, ny - 6, cx + 12, ny - 24)
        .stroke({ color: COMIC_INK, width: 5.5, cap: 'round', join: 'round' });
    }

    const { piercingStyle, piercingAttached } = patient.appearance;
    if (!piercingAttached || piercingStyle === 'none') return;

    if (piercingStyle === 'nose-ring') {
      this.faceDetailsGfx
        .circle(cx + 24, cy - 40 + sniffOffsetY, 11)
        .stroke({ color: COMIC_INK, width: 8 });
      this.faceDetailsGfx
        .circle(cx + 24, cy - 40 + sniffOffsetY, 11)
        .stroke({ color: COMIC_COLORS.gold, width: 4 });
    } else if (piercingStyle === 'eyebrow-ring') {
      this.faceDetailsGfx
        .circle(cx + 168, cy - 180, 10)
        .stroke({ color: COMIC_INK, width: 7 });
      this.faceDetailsGfx
        .circle(cx + 168, cy - 180, 10)
        .stroke({ color: COMIC_COLORS.gold, width: 3.5 });
    } else if (piercingStyle === 'lip-stud') {
      drawCelCircle(
        this.faceDetailsGfx,
        cx + 104,
        cy + 254,
        9.5,
        COMIC_COLORS.tealPop,
        4,
      );
    }
  }

  private drawEyesAndBrows(
    cx: number,
    cy: number,
    skin: number,
    patient: PatientProfile,
    posture: PatientPosture,
    elapsedMs: number,
  ): void {
    const { appearance, animation } = patient;
    const eyeColor = parseHexColor(appearance.eyeColorHex, 0x0077b6);
    const eyeTones = computeCelTones(eyeColor);
    const browColor = parseHexColor(appearance.eyebrowColorHex, 0x231f20);
    const browTones = computeCelTones(browColor);
    const closedAmount = posture.eyesClosed
      ? 1
      : Math.max(animation.blinkProgress, animation.drowsiness * 0.88);
    const wideScale = 1 + animation.wideEyesIntensity * 0.24;
    const scaredJitterX =
      animation.emotion === 'scared' ? Math.sin(elapsedMs * 0.06) * 2.8 : 0;
    const gazeOffsetX = animation.eyeLookX * 14 + scaredJitterX;

    // Furrowed cartoon anger creases between eyebrows
    if (animation.emotion === 'angry') {
      for (const dir of [-1, 1]) {
        this.faceDetailsGfx
          .moveTo(cx + dir * 16, cy - 172)
          .quadraticCurveTo(cx + dir * 10, cy - 156, cx + dir * 14, cy - 142)
          .stroke({ color: COMIC_INK, width: 4.5, cap: 'round' });
      }
    }

    for (const side of [-1, 1] as const) {
      const ex = cx + side * 112;
      const ey = cy - 118;
      const rx = (appearance.eyeShape === 'almond' ? 48 : 43) * wideScale;
      const ry =
        (appearance.eyeShape === 'wide-goofy'
          ? 48
          : appearance.eyeShape === 'sleepy'
            ? 31
            : 41) * wideScale;

      // Sloth cute soft shaded eye patches
      if (patient.specialTraits.specialSpecies === 'sloth') {
        drawCelEllipse(
          this.faceDetailsGfx,
          ex + side * 6,
          ey + 4,
          rx + 24,
          ry + 18,
          0x6f4e37,
          4,
        );
      }

      if (animation.emotion === 'tickled' && !posture.eyesClosed) {
        // Joyful laughing "^ ^" comic eyes when tickled!
        this.faceDetailsGfx
          .moveTo(ex - rx * 0.82, ey + 10)
          .quadraticCurveTo(ex, ey - 28, ex + rx * 0.82, ey + 10)
          .stroke({ color: COMIC_INK, width: 8.5, cap: 'round' });
        this.faceDetailsGfx
          .moveTo(ex + side * (rx * 0.88), ey + 4)
          .lineTo(ex + side * (rx * 1.06), ey - 4)
          .moveTo(ex + side * (rx * 0.88), ey + 14)
          .lineTo(ex + side * (rx * 1.04), ey + 16)
          .stroke({ color: COMIC_INK, width: 4, cap: 'round' });
      } else if (closedAmount >= 0.85) {
        this.faceDetailsGfx
          .moveTo(ex - rx, ey + 6)
          .quadraticCurveTo(ex, ey + 24, ex + rx, ey + 6)
          .stroke({ color: COMIC_INK, width: 7.5, cap: 'round' });
      } else {
        const openRy = Math.max(8, ry * (1 - closedAmount));
        // Soft eye socket rim
        this.faceDetailsGfx
          .ellipse(ex, ey + 4, rx + 3, openRy + 3)
          .fill({ color: COMIC_INK, alpha: 0.1 });

        // Crisp white sclera + subtle upper-lid cel shadow
        this.faceDetailsGfx
          .ellipse(ex, ey, rx, openRy)
          .fill({ color: 0xffffff });
        this.faceDetailsGfx
          .ellipse(ex, ey - openRy * 0.56, rx * 0.9, openRy * 0.36)
          .fill({ color: 0xdbe4ee, alpha: 0.58 });

        const pupilRadius = animation.emotion === 'scared' ? 8 : 13;
        const irisRadius = Math.min(openRy - 3, 24);
        if (irisRadius > 6) {
          const ix = ex + side * 3 + gazeOffsetX;
          const iy = ey + 2;
          // 2-tone rich iris depth (outer dark limbus + bright inner iris + dark pupil)
          this.faceDetailsGfx
            .circle(ix, iy, irisRadius)
            .fill({ color: eyeTones.shadow })
            .stroke({ color: COMIC_INK, width: 3.5 });
          this.faceDetailsGfx
            .circle(ix, iy + 2, irisRadius * 0.78)
            .fill({ color: eyeTones.base });
          this.faceDetailsGfx
            .circle(ix, iy + 5, irisRadius * 0.55)
            .fill({ color: eyeTones.highlight, alpha: 0.45 });
          this.faceDetailsGfx
            .circle(ix, iy, Math.min(pupilRadius, irisRadius - 2))
            .fill({ color: COMIC_INK });

          // Double glossy cartoon catchlights (or twinkling star!)
          if (appearance.eyeShape === 'star-bright' && openRy > 20) {
            drawComicStarburst(
              this.faceDetailsGfx,
              ix - 5,
              iy - 5,
              11,
              5,
              4,
              0xffffff,
              1.5,
            );
          } else {
            this.faceDetailsGfx
              .circle(ix - 7, iy - 7, 6.5)
              .fill({ color: 0xffffff });
            this.faceDetailsGfx
              .circle(ix + 6, iy + 6, 3)
              .fill({ color: 0xffffff, alpha: 0.85 });
          }
        }

        // Smooth expressive eye outline (skin-colored angry eyelid wedge hides sclera above slant!)
        if (animation.emotion === 'angry') {
          const leftY = ey - openRy * 0.42 + side * 12;
          const rightY = ey - openRy * 0.42 - side * 12;
          this.faceDetailsGfx
            .moveTo(ex - rx - 3, leftY)
            .lineTo(ex + rx + 3, rightY)
            .lineTo(ex + rx + 3, ey - openRy - 6)
            .lineTo(ex - rx - 3, ey - openRy - 6)
            .closePath()
            .fill({ color: skin });
          this.faceDetailsGfx
            .ellipse(ex, ey, rx, openRy)
            .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM });
          this.faceDetailsGfx
            .moveTo(ex - rx * 0.94, leftY)
            .lineTo(ex + rx * 0.94, rightY)
            .stroke({ color: COMIC_INK, width: 9.5, cap: 'round' });
        } else {
          this.faceDetailsGfx
            .ellipse(ex, ey, rx, openRy)
            .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM });
          this.faceDetailsGfx
            .moveTo(ex - rx * 0.9, ey - openRy * 0.25)
            .quadraticCurveTo(ex, ey - openRy - 4, ex + rx * 0.9, ey - openRy * 0.25)
            .stroke({ color: COMIC_INK, width: 8.5, cap: 'round' });
        }
      }

      const intact =
        side === -1
          ? appearance.leftEyebrowIntact
          : appearance.rightEyebrowIntact;
      if (!intact) continue;

      const browY = ey - ry - 18;
      const tilt =
        animation.emotion === 'angry'
          ? side * -18
          : animation.emotion === 'sad' || animation.emotion === 'scared'
            ? side * 16
            : 0;
      const thick =
        appearance.eyebrowShape === 'bushy' ||
        appearance.eyebrowShape === 'unibrow'
          ? 18
          : appearance.eyebrowShape === 'thin'
            ? 8.5
            : 13.5;

      if (appearance.eyebrowShape === 'unibrow' && side === 1) {
        this.faceDetailsGfx
          .moveTo(cx - 158, browY)
          .quadraticCurveTo(cx, browY + 12, cx + 158, browY)
          .stroke({ color: COMIC_INK, width: thick + 9, cap: 'round' });
        this.faceDetailsGfx
          .moveTo(cx - 158, browY)
          .quadraticCurveTo(cx, browY + 12, cx + 158, browY)
          .stroke({ color: browTones.base, width: thick, cap: 'round' });
      } else if (appearance.eyebrowShape === 'zig-zag') {
        const pts = [
          ex - 48,
          browY + 4 - tilt * 0.4,
          ex - 20,
          browY - 12,
          ex + 4,
          browY + 6,
          ex + 28,
          browY - 12,
          ex + 48,
          browY + 2 + tilt * 0.4,
        ];
        this.faceDetailsGfx
          .poly(pts, false)
          .stroke({ color: COMIC_INK, width: thick + 7, join: 'round', cap: 'round' });
        this.faceDetailsGfx
          .poly(pts, false)
          .stroke({ color: browTones.base, width: thick, join: 'round', cap: 'round' });
      } else if (appearance.eyebrowShape !== 'unibrow') {
        this.faceDetailsGfx
          .moveTo(ex - 46, browY - tilt * 0.5)
          .quadraticCurveTo(ex, browY - 16, ex + 46, browY + tilt * 0.5)
          .stroke({ color: COMIC_INK, width: thick + 8, cap: 'round' });
        this.faceDetailsGfx
          .moveTo(ex - 46, browY - tilt * 0.5)
          .quadraticCurveTo(ex, browY - 16, ex + 46, browY + tilt * 0.5)
          .stroke({ color: browTones.base, width: thick, cap: 'round' });
        this.faceDetailsGfx
          .moveTo(ex - 26, browY - 6 - tilt * 0.25)
          .quadraticCurveTo(ex, browY - 14, ex + 24, browY - 5 + tilt * 0.25)
          .stroke({ color: browTones.highlight, width: 3.5, cap: 'round', alpha: 0.65 });
      }
    }
  }

  private drawHair(
    cx: number,
    cy: number,
    hair: number,
    patient: PatientProfile,
  ): void {
    const { hairstyle, hairWetness } = patient.appearance;
    const wetColor =
      hairWetness > 0.05 ? mixColor(hair, 0x16121f, hairWetness * 0.42) : hair;
    const tones = computeCelTones(wetColor);

    const drawGlossArc = (x1: number, y1: number, qx: number, qy: number, x2: number, y2: number): void => {
      this.hairGfx
        .moveTo(x1, y1)
        .quadraticCurveTo(qx, qy, x2, y2)
        .stroke({ color: tones.highlight, width: 10, cap: 'round', alpha: 0.68 });
    };

    const drawShadowArc = (
      x1: number,
      y1: number,
      qx: number,
      qy: number,
      x2: number,
      y2: number,
      width = 18,
    ): void => {
      this.hairGfx
        .moveTo(x1, y1)
        .quadraticCurveTo(qx, qy, x2, y2)
        .stroke({ color: tones.shadow, width, cap: 'round', alpha: 0.65 });
    };

    switch (hairstyle) {
      case 'spiky': {
        // Swoopy curved flame-like comic spikes (rounded cartoon locks, 3-tone cel-shaded!)
        const traceSpiky = (g: Graphics): void => {
          g.moveTo(cx - 256, cy - 145)
            .quadraticCurveTo(cx - 268, cy - 268, cx - 208, cy - 308)
            .quadraticCurveTo(cx - 170, cy - 252, cx - 125, cy - 266)
            .quadraticCurveTo(cx - 104, cy - 332, cx - 44, cy - 344)
            .quadraticCurveTo(cx - 14, cy - 275, cx + 28, cy - 272)
            .quadraticCurveTo(cx + 68, cy - 336, cx + 132, cy - 332)
            .quadraticCurveTo(cx + 152, cy - 262, cx + 186, cy - 256)
            .quadraticCurveTo(cx + 245, cy - 292, cx + 258, cy - 242)
            .quadraticCurveTo(cx + 272, cy - 180, cx + 252, cy - 142)
            .quadraticCurveTo(cx + 150, cy - 216, cx, cy - 202)
            .quadraticCurveTo(cx - 150, cy - 216, cx - 256, cy - 145)
            .closePath();
        };
        traceSpiky(this.hairGfx);
        this.hairGfx.fill({ color: tones.base });
        drawShadowArc(cx + 16, cy - 216, cx + 148, cy - 224, cx + 244, cy - 158, 22);
        drawGlossArc(cx - 148, cy - 236, cx - 40, cy - 275, cx + 92, cy - 242);
        traceSpiky(this.hairGfx);
        this.hairGfx.stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        break;
      }
      case 'pigtails': {
        for (const dir of [-1, 1]) {
          drawCelEllipse(
            this.hairGfx,
            cx + dir * 298,
            cy - 115,
            72,
            104,
            wetColor,
            COMIC_OUTLINE_THICK,
          );
          // Cute colorful hair scrunchies!
          drawCelCircle(
            this.hairGfx,
            cx + dir * 246,
            cy - 186,
            22,
            COMIC_COLORS.yellowPop,
            4.5,
          );
        }
        drawCelEllipse(this.hairGfx, cx, cy - 232, 258, 84, wetColor, COMIC_OUTLINE_THICK);
        break;
      }
      case 'buns': {
        for (const dir of [-1, 1]) {
          drawCelCircle(this.hairGfx, cx + dir * 194, cy - 282, 70, wetColor, COMIC_OUTLINE_THICK);
        }
        drawCelEllipse(this.hairGfx, cx, cy - 226, 250, 76, wetColor, COMIC_OUTLINE_THICK);
        break;
      }
      case 'mohawk': {
        // Compact punk mohawk staying comfortably below top lamp (960, 125)
        const traceMohawk = (g: Graphics): void => {
          g.moveTo(cx - 68, cy - 224)
            .bezierCurveTo(cx - 82, cy - 275, cx - 50, cy - 296, cx - 14, cy - 294)
            .quadraticCurveTo(cx + 4, cy - 276, cx + 18, cy - 284)
            .bezierCurveTo(cx + 54, cy - 300, cx + 88, cy - 270, cx + 70, cy - 224)
            .quadraticCurveTo(cx, cy - 210, cx - 68, cy - 224)
            .closePath();
        };
        traceMohawk(this.hairGfx);
        this.hairGfx.fill({ color: tones.base });
        drawShadowArc(cx + 12, cy - 228, cx + 52, cy - 236, cx + 62, cy - 266, 16);
        drawGlossArc(cx - 42, cy - 266, cx - 6, cy - 282, cx + 24, cy - 262);
        traceMohawk(this.hairGfx);
        this.hairGfx.stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        break;
      }
      case 'pompadour': {
        const tracePomp = (g: Graphics): void => {
          g.moveTo(cx - 250, cy - 155)
            .bezierCurveTo(cx - 252, cy - 295, cx - 115, cy - 352, cx + 65, cy - 355)
            .bezierCurveTo(cx + 225, cy - 358, cx + 296, cy - 292, cx + 252, cy - 154)
            .bezierCurveTo(cx + 150, cy - 222, cx - 140, cy - 220, cx - 250, cy - 155)
            .closePath();
        };
        tracePomp(this.hairGfx);
        this.hairGfx.fill({ color: tones.base });
        drawShadowArc(cx - 40, cy - 218, cx + 145, cy - 212, cx + 246, cy - 178, 24);
        drawGlossArc(cx - 150, cy - 285, cx + 20, cy - 328, cx + 175, cy - 278);
        tracePomp(this.hairGfx);
        this.hairGfx.stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        break;
      }
      case 'curly': {
        const puffs = [
          [-218, -196, 66],
          [-148, -256, 72],
          [-46, -282, 76],
          [56, -280, 74],
          [152, -252, 70],
          [220, -192, 66],
        ] as const;
        for (const [dx, dy, r] of puffs) {
          drawCelCircle(this.hairGfx, cx + dx, cy + dy, r, wetColor, COMIC_OUTLINE_MEDIUM);
        }
        break;
      }
      case 'bob': {
        const traceBob = (g: Graphics): void => {
          g.moveTo(cx - 266, cy + 44)
            .bezierCurveTo(cx - 292, cy - 90, cx - 275, cy - 245, cx - 140, cy - 288)
            .quadraticCurveTo(cx, cy - 322, cx + 140, cy - 288)
            .bezierCurveTo(cx + 275, cy - 245, cx + 292, cy - 90, cx + 266, cy + 44)
            .quadraticCurveTo(cx + 236, cy + 68, cx + 222, cy + 28)
            .bezierCurveTo(cx + 234, cy - 90, cx + 220, cy - 188, cx + 145, cy - 200)
            .quadraticCurveTo(cx, cy - 186, cx - 145, cy - 200)
            .bezierCurveTo(cx - 220, cy - 188, cx - 234, cy - 90, cx - 222, cy + 28)
            .quadraticCurveTo(cx - 236, cy + 68, cx - 266, cy + 44)
            .closePath();
        };
        traceBob(this.hairGfx);
        this.hairGfx.fill({ color: tones.base });
        drawShadowArc(cx + 150, cy - 230, cx + 268, cy - 110, cx + 248, cy + 32, 22);
        drawGlossArc(cx - 165, cy - 242, cx, cy - 278, cx + 165, cy - 242);
        traceBob(this.hairGfx);
        this.hairGfx.stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        break;
      }
      case 'slick': {
        const traceSlick = (g: Graphics): void => {
          g.moveTo(cx - 252, cy - 145)
            .bezierCurveTo(cx - 246, cy - 258, cx - 120, cy - 296, cx, cy - 296)
            .bezierCurveTo(cx + 120, cy - 296, cx + 246, cy - 258, cx + 252, cy - 145)
            .quadraticCurveTo(cx + 140, cy - 214, cx, cy - 204)
            .quadraticCurveTo(cx - 140, cy - 214, cx - 252, cy - 145)
            .closePath();
        };
        traceSlick(this.hairGfx);
        this.hairGfx.fill({ color: tones.base });
        drawShadowArc(cx + 18, cy - 216, cx + 156, cy - 218, cx + 240, cy - 162, 18);
        drawGlossArc(cx - 135, cy - 248, cx, cy - 272, cx + 135, cy - 244);
        traceSlick(this.hairGfx);
        this.hairGfx.stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        break;
      }
      case 'side-swoop':
      default: {
        const traceSwoop = (g: Graphics): void => {
          g.moveTo(cx - 262, cy - 128)
            .bezierCurveTo(cx - 256, cy - 256, cx - 125, cy - 308, cx + 18, cy - 308)
            .bezierCurveTo(cx + 165, cy - 308, cx + 266, cy - 245, cx + 266, cy - 134)
            .bezierCurveTo(cx + 178, cy - 212, cx + 45, cy - 196, cx - 42, cy - 166)
            .bezierCurveTo(cx - 122, cy - 188, cx - 195, cy - 196, cx - 262, cy - 128)
            .closePath();
        };
        traceSwoop(this.hairGfx);
        this.hairGfx.fill({ color: tones.base });
        drawShadowArc(cx + 42, cy - 208, cx + 178, cy - 216, cx + 254, cy - 152, 20);
        drawGlossArc(cx - 132, cy - 252, cx + 16, cy - 282, cx + 168, cy - 242);
        traceSwoop(this.hairGfx);
        this.hairGfx.stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        break;
      }
    }

    if (hairWetness > 0.12) {
      // Wet darkened hair locks clinging to the forehead hairline
      for (const sx of [-165, -72, 24, 138]) {
        this.hairGfx
          .moveTo(cx + sx, cy - 196)
          .quadraticCurveTo(
            cx + sx + 10,
            cy - 166,
            cx + sx + 2,
            cy - 144 + hairWetness * 16,
          )
          .stroke({
            color: tones.deepShadow,
            width: 11 * Math.min(1, hairWetness + 0.3),
            cap: 'round',
            alpha: 0.78,
          });
      }
      const dropPhase = patient.animation.dripPhaseRad;
      for (let i = 0; i < 4; i++) {
        const dx = cx - 180 + i * 120;
        const fall = ((dropPhase + i * 1.4) % (Math.PI * 2)) / (Math.PI * 2);
        const dy = cy - 185 + fall * 150;
        drawSmoothTeardrop(
          this.fxGfx,
          dx,
          dy - 14,
          dx,
          dy + 6,
          7 * Math.min(1, hairWetness + 0.35),
          0x00bbf9,
          3,
        );
      }
    }
  }

  private drawEmotionFx(
    cx: number,
    cy: number,
    patient: PatientProfile,
    elapsedMs: number,
  ): void {
    const { sweatDropIntensity, tearIntensity } = patient.animation;

    if (sweatDropIntensity > 0.1) {
      const slide = (elapsedMs * 0.04) % 34;
      drawSmoothTeardrop(
        this.fxGfx,
        cx + 214,
        cy - 186 + slide,
        cx + 214,
        cy - 144 + slide,
        14,
        0x00bbf9,
        4,
      );
      this.fxGfx
        .circle(cx + 209, cy - 158 + slide, 3.5)
        .fill({ color: 0xffffff, alpha: sweatDropIntensity });
    }

    if (tearIntensity > 0.1) {
      const drop = (elapsedMs * 0.07) % 68;
      const wobble = Math.sin(elapsedMs * 0.015) * 2.5;
      for (const side of [-1, 1]) {
        const ex = cx + side * 112;
        const rimY = cy - 82;
        // Glossy, wobbling cartoon crocodile-tear pools along the lower eyelids!
        this.fxGfx
          .ellipse(ex, rimY + wobble * 0.3, 34 * tearIntensity, 10 + wobble * 0.5)
          .fill({ color: 0x48cae4, alpha: 0.88 })
          .stroke({ color: COMIC_INK, width: 3.5 });
        this.fxGfx
          .ellipse(ex - 10, rimY - 2, 11 * tearIntensity, 3.5)
          .fill({ color: 0xffffff, alpha: 0.85 });

        drawSmoothTeardrop(
          this.fxGfx,
          cx + side * 128,
          rimY + 6 + drop,
          cx + side * 128,
          rimY + 36 + drop,
          10.5,
          0x48cae4,
          3.5,
        );
      }
    }
  }

  private drawSpecialBackFeatures(
    cx: number,
    cy: number,
    hair: number,
    skin: number,
    patient: PatientProfile,
  ): void {
    const species = patient.specialTraits.specialSpecies;
    if (!species) return;
    const hairTones = computeCelTones(hair);
    const skinTones = computeCelTones(skin);

    // All top silhouettes stay strictly clear of the top lamp at (960, 125).
    if (species === 'lion') {
      // Seamless 2-pass cloudy scalloped lion mane (zero internal Venn-diagram strokes!)
      const tuftCount = 16;
      const tufts: Array<{ x: number; y: number; a: number }> = [];
      for (let i = 0; i < tuftCount; i++) {
        const a = (i * Math.PI * 2) / tuftCount;
        tufts.push({
          x: cx + Math.cos(a) * 320,
          y: cy + 24 + Math.sin(a) * 238,
          a,
        });
      }
      // Pass 1: Unified outer ink outline
      for (const t of tufts) {
        this.headGfx
          .circle(t.x, t.y, 64 + COMIC_OUTLINE_THICK)
          .fill({ color: COMIC_INK });
      }
      // Pass 2: Seamless base fill
      for (const t of tufts) {
        this.headGfx.circle(t.x, t.y, 64).fill({ color: hairTones.base });
      }
      // Pass 3: Directional 3-tone shading & warm highlights on mane lobes
      for (const t of tufts) {
        const isLowerRight = Math.cos(t.a) + Math.sin(t.a) > 0.1;
        if (isLowerRight) {
          this.headGfx
            .circle(t.x + 12, t.y + 12, 46)
            .fill({ color: hairTones.shadow, alpha: 0.58 });
        } else {
          this.headGfx
            .ellipse(t.x - 16, t.y - 16, 22, 13)
            .fill({ color: hairTones.highlight, alpha: 0.65 });
        }
      }
    } else if (species === 'rabbit') {
      // Softly curved plush bunny ears angled outward (keeping top lamp 100% clear)
      for (const dir of [-1, 1]) {
        const traceEar = (g: Graphics, scale: number): void => {
          g.moveTo(cx + dir * 136, cy - 210)
            .bezierCurveTo(
              cx + dir * (162 + 34 * scale),
              cy - 348,
              cx + dir * (252 + 28 * scale),
              cy - 380,
              cx + dir * (284 - 16 * (1 - scale)),
              cy - 320,
            )
            .bezierCurveTo(
              cx + dir * (302 - 22 * (1 - scale)),
              cy - 260,
              cx + dir * 246,
              cy - 196,
              cx + dir * 212,
              cy - 178,
            )
            .closePath();
        };
        traceEar(this.headGfx, 1);
        this.headGfx
          .fill({ color: skinTones.base })
          .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        this.headGfx
          .ellipse(cx + dir * 226, cy - 282, 24, 62)
          .fill({ color: 0xff8fab, alpha: 0.92 });
      }
    } else if (species === 'dog') {
      for (const dir of [-1, 1]) {
        drawCelEllipse(
          this.headGfx,
          cx + dir * 300,
          cy + 44,
          76,
          176,
          hair,
          COMIC_OUTLINE_THICK,
        );
      }
    } else if (species === 'cat' || species === 'meerkat') {
      for (const dir of [-1, 1]) {
        this.headGfx
          .moveTo(cx + dir * 236, cy - 168)
          .quadraticCurveTo(cx + dir * 288, cy - 260, cx + dir * 268, cy - 312)
          .quadraticCurveTo(cx + dir * 200, cy - 294, cx + dir * 124, cy - 242)
          .closePath()
          .fill({ color: skinTones.base })
          .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        this.headGfx
          .moveTo(cx + dir * 222, cy - 190)
          .quadraticCurveTo(cx + dir * 258, cy - 252, cx + dir * 246, cy - 284)
          .quadraticCurveTo(cx + dir * 198, cy - 270, cx + dir * 150, cy - 236)
          .closePath()
          .fill({ color: 0xff8fab });
      }
    } else if (species === 'yeti') {
      for (const dir of [-1, 1]) {
        const hornTones = computeCelTones(0x90e0ef);
        this.headGfx
          .moveTo(cx + dir * 165, cy - 232)
          .bezierCurveTo(cx + dir * 220, cy - 320, cx + dir * 276, cy - 332, cx + dir * 282, cy - 306)
          .bezierCurveTo(cx + dir * 284, cy - 266, cx + dir * 255, cy - 216, cx + dir * 222, cy - 192)
          .closePath()
          .fill({ color: hornTones.base })
          .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK, join: 'round' });
        this.headGfx
          .moveTo(cx + dir * 195, cy - 252)
          .quadraticCurveTo(cx + dir * 235, cy - 296, cx + dir * 260, cy - 300)
          .stroke({ color: hornTones.rim, width: 6, cap: 'round' });
      }
    } else if (species === 'dinosaur') {
      for (const offset of [-185, -110, 110, 185]) {
        const sx = cx + offset;
        drawSmoothTeardrop(
          this.headGfx,
          sx,
          cy - 318,
          sx,
          cy - 232,
          28,
          COMIC_COLORS.yellowPop,
          COMIC_OUTLINE_MEDIUM,
        );
      }
    } else if (species === 'vampire') {
      this.bodyGfx
        .moveTo(cx - 280, cy + 210)
        .bezierCurveTo(cx - 328, cy + 125, cx - 332, cy + 48, cx - 315, cy + 18)
        .quadraticCurveTo(cx - 215, cy + 155, cx - 135, cy + 275)
        .lineTo(cx + 135, cy + 275)
        .quadraticCurveTo(cx + 215, cy + 155, cx + 315, cy + 18)
        .bezierCurveTo(cx + 332, cy + 48, cx + 328, cy + 125, cx + 280, cy + 210)
        .closePath()
        .fill({ color: 0x1e1629 })
        .stroke({ color: COMIC_COLORS.dangerRed, width: 8, join: 'round' });
    }
  }

  private drawSuperheroMask(
    cx: number,
    cy: number,
    patient: PatientProfile,
  ): void {
    const maskColor = parseHexColor(
      patient.specialTraits.maskColorHex ?? '#ff2a55',
      0xff2a55,
    );
    const maskTones = computeCelTones(maskColor);

    this.faceDetailsGfx
      .moveTo(cx - 232, cy - 118)
      .bezierCurveTo(cx - 232, cy - 172, cx - 95, cy - 172, cx, cy - 144)
      .bezierCurveTo(cx + 95, cy - 172, cx + 232, cy - 172, cx + 232, cy - 118)
      .bezierCurveTo(cx + 232, cy - 64, cx + 105, cy - 62, cx, cy - 86)
      .bezierCurveTo(cx - 105, cy - 62, cx - 232, cy - 64, cx - 232, cy - 118)
      .closePath()
      .fill({ color: maskTones.base })
      .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM, join: 'round' });

    // Glossy comic highlight across mask bridge
    this.faceDetailsGfx
      .moveTo(cx - 165, cy - 152)
      .quadraticCurveTo(cx - 88, cy - 164, cx - 35, cy - 148)
      .stroke({ color: maskTones.highlight, width: 6, cap: 'round', alpha: 0.7 });

    for (const dir of [-1, 1]) {
      this.faceDetailsGfx
        .ellipse(cx + dir * 112, cy - 118, 52, 46)
        .stroke({ color: COMIC_COLORS.yellowPop, width: 6 });
    }
  }

  private drawSpecialFrontFeatures(
    cx: number,
    cy: number,
    patient: PatientProfile,
  ): void {
    const species = patient.specialTraits.specialSpecies;
    if (!species) return;

    if (species === 'cat' || species === 'rabbit' || species === 'lion') {
      for (const dir of [-1, 1]) {
        for (const dy of [-18, 0, 18]) {
          this.fxGfx
            .moveTo(cx + dir * 168, cy - 12 + dy)
            .quadraticCurveTo(
              cx + dir * 232,
              cy - 22 + dy * 1.15,
              cx + dir * 288,
              cy - 18 + dy * 1.4,
            )
            .stroke({ color: COMIC_INK, width: 5, cap: 'round' });
        }
      }
    } else if (species === 'pirate') {
      // Softly curved pirate tricorn hat (stays cleanly below top lamp)
      const traceHat = (g: Graphics): void => {
        g.moveTo(cx - 296, cy - 204)
          .bezierCurveTo(cx - 270, cy - 278, cx - 155, cy - 288, cx, cy - 266)
          .bezierCurveTo(cx + 155, cy - 288, cx + 270, cy - 278, cx + 296, cy - 204)
          .quadraticCurveTo(cx, cy - 186, cx - 296, cy - 204)
          .closePath();
      };
      traceHat(this.hairGfx);
      this.hairGfx
        .fill({ color: 0x20182b })
        .stroke({ color: COMIC_COLORS.gold, width: 8, join: 'round' });
      this.hairGfx
        .moveTo(cx - 195, cy - 245)
        .quadraticCurveTo(cx - 115, cy - 265, cx - 42, cy - 252)
        .stroke({ color: 0x4a3f5c, width: 8, cap: 'round' });
      // Cute comic mini skull & crossbones emblem on pirate hat
      this.hairGfx
        .moveTo(cx - 26, cy - 242)
        .lineTo(cx + 26, cy - 216)
        .moveTo(cx + 26, cy - 242)
        .lineTo(cx - 26, cy - 216)
        .stroke({ color: 0xfff8e7, width: 6, cap: 'round' });
      drawCelCircle(this.hairGfx, cx, cy - 232, 16, 0xfff8e7, 3);
      this.hairGfx
        .circle(cx - 5, cy - 234, 3)
        .circle(cx + 5, cy - 234, 3)
        .fill({ color: COMIC_INK });

      this.fxGfx
        .moveTo(cx - 240, cy - 200)
        .quadraticCurveTo(cx + 15, cy - 145, cx + 250, cy - 75)
        .stroke({ color: COMIC_INK, width: 10, cap: 'round' });
      drawCelEllipse(this.fxGfx, cx + 112, cy - 118, 52, 46, 0x20182b, 4.5);
      this.fxGfx
        .ellipse(cx + 112, cy - 118, 52, 46)
        .stroke({ color: COMIC_COLORS.gold, width: 4 });
    }
  }

  private drawMouthObstacle(patient: PatientProfile, elapsedMs: number): void {
    const obstacle = patient.obstacle;
    if (!obstacle || obstacle.removed || obstacle.kind === 'long-beard') return;

    const { x, y } = obstacle.anchor;
    const pullOffset = obstacle.progress * 110;
    const ox = x + pullOffset;
    const oy = y;

    switch (obstacle.kind) {
      case 'cigarette': {
        this.fxGfx
          .roundRect(ox - 10, oy - 12, 130, 24, 9)
          .fill({ color: 0xffffff })
          .stroke({ color: COMIC_INK, width: 5 });
        this.fxGfx
          .roundRect(ox - 10, oy - 12, 34, 24, 8)
          .fill({ color: 0xf4a261 })
          .stroke({ color: COMIC_INK, width: 4 });
        drawCelCircle(this.fxGfx, ox + 122, oy, 11, COMIC_COLORS.orangePop, 3);
        const puffY = (elapsedMs * 0.03) % 45;
        drawCelCircle(this.fxGfx, ox + 135, oy - 24 - puffY, 16, 0xe2e8f0, 3);
        break;
      }
      case 'bubble-pipe': {
        this.fxGfx
          .moveTo(ox - 10, oy)
          .quadraticCurveTo(ox + 42, oy + 28, ox + 95, oy + 22)
          .stroke({ color: COMIC_INK, width: 18, cap: 'round' });
        this.fxGfx
          .roundRect(ox + 78, oy - 12, 46, 48, 16)
          .fill({ color: 0x7f4f24 })
          .stroke({ color: COMIC_INK, width: 5 });
        for (let i = 0; i < 3; i++) {
          const rise = (elapsedMs * 0.06 + i * 55) % 165;
          const sway = Math.sin(elapsedMs * 0.008 + i) * 18;
          const bx = ox + 102 + sway;
          const by = oy - 30 - rise;
          const br = 18 + (i % 2) * 8;
          this.fxGfx
            .circle(bx, by, br)
            .fill({ color: 0x90e0ef, alpha: 0.45 })
            .stroke({ color: COMIC_INK, width: 3.5 });
          this.fxGfx
            .circle(bx - br * 0.35, by - br * 0.35, br * 0.25)
            .fill({ color: 0xffffff, alpha: 0.9 });
        }
        break;
      }
      case 'bubblegum': {
        const wobble = Math.sin(elapsedMs * 0.01) * 8;
        const r = Math.max(24, 112 - obstacle.progress * 50 + wobble);
        drawCelCircle(this.fxGfx, x, y + 10, r, 0xff66b3, COMIC_OUTLINE_THICK);
        this.fxGfx
          .ellipse(x - r * 0.36, y - r * 0.22, r * 0.25, r * 0.14)
          .fill({ color: 0xffffff, alpha: 0.85 });
        break;
      }
      case 'giant-lollipop': {
        this.fxGfx
          .moveTo(ox, oy)
          .lineTo(ox + 150, oy + 58)
          .stroke({ color: COMIC_INK, width: 16, cap: 'round' });
        this.fxGfx
          .moveTo(ox, oy)
          .lineTo(ox + 150, oy + 58)
          .stroke({ color: 0xffffff, width: 8, cap: 'round' });
        drawCelCircle(
          this.fxGfx,
          ox + 165,
          oy + 64,
          62,
          COMIC_COLORS.dangerRed,
          COMIC_OUTLINE_THICK,
        );
        this.fxGfx
          .circle(ox + 165, oy + 64, 38)
          .stroke({ color: COMIC_COLORS.yellowPop, width: 12 });
        this.fxGfx
          .circle(ox + 165, oy + 64, 16)
          .fill({ color: 0xffffff });
        this.fxGfx
          .ellipse(ox + 142, oy + 40, 16, 8)
          .fill({ color: 0xffffff, alpha: 0.78 });
        break;
      }
      case 'party-horn': {
        const unroll = Math.sin(elapsedMs * 0.015) * 20;
        this.fxGfx
          .moveTo(ox - 10, oy - 14)
          .quadraticCurveTo(ox + 85, oy - 24, ox + 155 + unroll, oy - 28)
          .quadraticCurveTo(ox + 178 + unroll, oy, ox + 155 + unroll, oy + 28)
          .quadraticCurveTo(ox + 85, oy + 24, ox - 10, oy + 14)
          .closePath()
          .fill({ color: COMIC_COLORS.purplePop })
          .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM, join: 'round' });
        drawCelCircle(
          this.fxGfx,
          ox + 160 + unroll,
          oy,
          22,
          COMIC_COLORS.yellowPop,
          5,
        );
        break;
      }
      case 'endless-spaghetti': {
        const wave = Math.sin(elapsedMs * 0.014) * 16;
        this.fxGfx
          .moveTo(x - 14, y)
          .bezierCurveTo(x + 25, y + 60, x - 40 + wave, y + 120, x + 10 + wave, y + 185)
          .stroke({ color: COMIC_INK, width: 18, cap: 'round' });
        this.fxGfx
          .moveTo(x - 14, y)
          .bezierCurveTo(x + 25, y + 60, x - 40 + wave, y + 120, x + 10 + wave, y + 185)
          .stroke({ color: 0xffd166, width: 10, cap: 'round' });
        break;
      }
      case 'cotton-candy-beard': {
        const puffs = [
          [-72, 22, 52],
          [0, 36, 62],
          [72, 22, 52],
          [-38, 68, 46],
          [38, 68, 46],
        ] as const;
        for (const [dx, dy, r] of puffs) {
          drawCelCircle(
            this.fxGfx,
            x + dx,
            y + dy,
            r * (1 - obstacle.progress * 0.5),
            0xff99c8,
            5,
          );
        }
        break;
      }
      case 'marshmallow': {
        this.fxGfx
          .roundRect(ox - 54, oy - 42, 108, 84, 30)
          .fill({ color: 0xfffdf7 })
          .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_THICK });
        this.fxGfx
          .roundRect(ox - 40, oy - 30, 80, 18, 9)
          .fill({ color: 0xffffff, alpha: 0.9 });
        this.fxGfx
          .roundRect(ox - 42, oy + 16, 84, 16, 8)
          .fill({ color: 0xe2e8f0, alpha: 0.65 });
        break;
      }
    }
  }
}
