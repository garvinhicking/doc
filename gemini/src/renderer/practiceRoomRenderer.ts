import { Container, Graphics } from 'pixi.js';
import {
  BIB_NECK_POSITION,
  BIB_TRAY_POSITION,
  MOUTH_AIM_CENTER,
  type BibState,
  type LampControlType,
  type LampState,
  type PracticeRoomSnapshot,
} from '@core/practiceRoom';
import {
  COMIC_COLORS,
  COMIC_INK,
  COMIC_OUTLINE_MEDIUM,
  COMIC_OUTLINE_THICK,
  computeCelTones,
  parseHexColor,
} from './comicPalette';
import { drawCelCircle, drawCelEllipse } from './comicPrimitives';

/**
 * PixiJS v8 2D Comic Cel-Shading renderer for:
 * - The 3 dentist lamps (6 rounded 3-tone cel-shaded styles + 7 tactile switch controls + soft light cones)
 * - The changing patient bib (curved soft cloth with fold shadows & plump fasteners)
 */
export class PracticeRoomRenderer {
  private readonly lampLayer: Container;
  private readonly lightingLayer: Container;
  private readonly bibLayer: Container;

  private readonly conesGraphics = new Graphics();
  private readonly lampsGraphics = new Graphics();
  private readonly controlsGraphics = new Graphics();
  private readonly aimGuideGraphics = new Graphics();
  private readonly draggedBibContainer = new Container();
  private readonly draggedBibGraphics = new Graphics();
  private readonly bibGraphics = new Graphics();

  constructor(
    lampLayer: Container,
    lightingLayer: Container,
    bibLayer: Container,
  ) {
    this.lampLayer = lampLayer;
    this.lightingLayer = lightingLayer;
    this.bibLayer = bibLayer;

    this.draggedBibContainer.addChild(this.draggedBibGraphics);
    this.draggedBibContainer.visible = false;
    this.lightingLayer.addChild(
      this.conesGraphics,
      this.aimGuideGraphics,
      this.draggedBibContainer,
    );
    this.lampLayer.addChild(this.lampsGraphics, this.controlsGraphics);
    this.bibLayer.addChild(this.bibGraphics);
  }

  render(snapshot: PracticeRoomSnapshot, elapsedMs: number): void {
    this.conesGraphics.clear();
    this.aimGuideGraphics.clear();
    this.draggedBibGraphics.clear();
    this.draggedBibContainer.visible = false;
    this.lampsGraphics.clear();
    this.controlsGraphics.clear();
    this.bibGraphics.clear();

    const pulse = 0.5 + 0.5 * Math.sin(elapsedMs * 0.008);

    // Subtle dark overlay when lights are not all turned on yet
    const litCount = snapshot.lamps.filter((l) => l.isOn).length;
    if (litCount < 3) {
      const shadeAlpha = (3 - litCount) * 0.11;
      this.conesGraphics
        .rect(0, 0, 1920, 1080)
        .fill({ color: COMIC_INK, alpha: shadeAlpha });
    }

    // Aiming target ring over mouth when lights are on but still need aiming
    if (snapshot.readiness.lightsOn && !snapshot.readiness.lightsAimed) {
      const r = 112 + pulse * 14;
      this.aimGuideGraphics
        .circle(MOUTH_AIM_CENTER.x, MOUTH_AIM_CENTER.y, r)
        .stroke({
          color: COMIC_COLORS.yellowPop,
          width: 7,
          alpha: 0.78 + pulse * 0.22,
        });
      drawCelCircle(
        this.aimGuideGraphics,
        MOUTH_AIM_CENTER.x,
        MOUTH_AIM_CENTER.y,
        18,
        COMIC_COLORS.yellowPop,
        4,
      );
    }

    const lampsFinished =
      snapshot.readiness.lightsOn && snapshot.readiness.lightsAimed;

    // Hide lamps & beams cleanly once all 3 lamps are aimed so the zoomed-in face stays crisp
    if (!lampsFinished) {
      for (const lamp of snapshot.lamps) {
        this.drawLampArmAndBeam(lamp, elapsedMs);
        this.drawLampHead(lamp, elapsedMs, pulse);
        this.drawLampControl(lamp, elapsedMs, pulse);
      }
    }

    // Hide bib cleanly once attached so the focused patient view stays uncluttered
    if (!snapshot.bib.attached) {
      this.drawBib(snapshot.bib, pulse);
    }
  }

  private drawLampArmAndBeam(lamp: LampState, elapsedMs: number): void {
    const wobbleOffset =
      lamp.wobble > 0 ? Math.sin(elapsedMs * 0.045) * 26 * lamp.wobble : 0;
    const hx = lamp.anchor.x + wobbleOffset;
    const hy = lamp.anchor.y;

    const rootX =
      lamp.slot === 'left' ? -20 : lamp.slot === 'right' ? 1940 : 960;
    const rootY = lamp.slot === 'top' ? -20 : 120;
    const ctrlX = (rootX + hx) / 2;
    const ctrlY = Math.min(rootY, hy) + 36;

    // Articulated tubular comic arm with specular chrome highlight
    this.lampsGraphics
      .moveTo(rootX, rootY)
      .quadraticCurveTo(ctrlX, ctrlY, hx, hy)
      .stroke({ color: COMIC_INK, width: 26, cap: 'round' });
    this.lampsGraphics
      .moveTo(rootX, rootY)
      .quadraticCurveTo(ctrlX, ctrlY, hx, hy)
      .stroke({ color: COMIC_COLORS.trayMetal, width: 14, cap: 'round' });
    this.lampsGraphics
      .moveTo(rootX, rootY - 3)
      .quadraticCurveTo(ctrlX, ctrlY - 3, hx, hy - 3)
      .stroke({ color: 0xffffff, width: 4, cap: 'round', alpha: 0.7 });

    // Articulated elbow joint sphere
    const midX = 0.25 * rootX + 0.5 * ctrlX + 0.25 * hx;
    const midY = 0.25 * rootY + 0.5 * ctrlY + 0.25 * hy;
    drawCelCircle(this.lampsGraphics, midX, midY, 15, COMIC_COLORS.trayMetalShadow, 4);

    if (lamp.isOn && lamp.brightness > 0.05) {
      const tx = lamp.aimTarget.x + wobbleOffset * 0.6;
      const ty = lamp.aimTarget.y;
      const angle = Math.atan2(ty - hy, tx - hx);
      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);
      const spread = lamp.aimedAtMouth ? 168 : 138;

      // Gentle comic light cones so the face never gets washed out
      this.conesGraphics
        .poly([
          hx + perpX * 28,
          hy + perpY * 28,
          tx + perpX * spread,
          ty + perpY * spread,
          tx - perpX * spread,
          ty - perpY * spread,
          hx - perpX * 28,
          hy - perpY * 28,
        ])
        .fill({ color: 0xfff3b0, alpha: 0.08 * lamp.brightness });

      this.conesGraphics
        .poly([
          hx + perpX * 14,
          hy + perpY * 14,
          tx + perpX * spread * 0.55,
          ty + perpY * spread * 0.55,
          tx - perpX * spread * 0.55,
          ty - perpY * spread * 0.55,
          hx - perpX * 14,
          hy - perpY * 14,
        ])
        .fill({ color: 0xffffff, alpha: 0.04 * lamp.brightness });

      this.conesGraphics
        .circle(tx, ty, lamp.aimedAtMouth ? 155 : 100)
        .fill({ color: 0xfff8d6, alpha: 0.05 * lamp.brightness });
    }
  }

  private drawLampHead(lamp: LampState, elapsedMs: number, pulse: number): void {
    const wobbleOffset =
      lamp.wobble > 0 ? Math.sin(elapsedMs * 0.045) * 26 * lamp.wobble : 0;
    const hx = lamp.anchor.x + wobbleOffset;
    const hy = lamp.anchor.y;
    const fill = parseHexColor(lamp.accentColorHex);
    const tones = computeCelTones(fill);
    const bulbFill = lamp.isOn ? 0xfff9c4 : 0x94a3b8;
    const angle = Math.atan2(lamp.aimTarget.y - hy, lamp.aimTarget.x - hx);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const px = -dy;
    const py = dx;

    if (lamp.isOn && !lamp.aimedAtMouth) {
      this.lampsGraphics
        .circle(hx, hy, 78 + pulse * 10)
        .stroke({ color: COMIC_COLORS.yellowPop, width: 6, alpha: 0.9 });
    }

    // Guarantee consistent top/top-left key lighting across left, top, AND right lamps
    const upSign = Math.abs(py) > 0.15 ? (py < 0 ? 1 : -1) : px < 0 ? 1 : -1;
    const ux = px * upSign;
    const uy = py * upSign;

    // Soft curved helper to draw a rounded 3-tone metallic lamp bell
    const drawCurvedBell = (backR: number, frontR: number, length: number): void => {
      const bx = hx - dx * (length * 0.48);
      const by = hy - dy * (length * 0.48);
      const fx = hx + dx * (length * 0.52);
      const fy = hy + dy * (length * 0.52);

      const topC1x = bx + dx * (length * 0.28) + ux * (backR + (frontR - backR) * 0.42);
      const topC1y = by + dy * (length * 0.28) + uy * (backR + (frontR - backR) * 0.42);
      const topC2x = fx - dx * (length * 0.22) + ux * (frontR * 0.96);
      const topC2y = fy - dy * (length * 0.22) + uy * (frontR * 0.96);

      const botC1x = fx - dx * (length * 0.22) - ux * (frontR * 0.96);
      const botC1y = fy - dy * (length * 0.22) - uy * (frontR * 0.96);
      const botC2x = bx + dx * (length * 0.28) - ux * (backR + (frontR - backR) * 0.42);
      const botC2y = by + dy * (length * 0.28) - uy * (backR + (frontR - backR) * 0.42);

      const traceBell = (g: Graphics): void => {
        g.moveTo(bx + ux * backR, by + uy * backR)
          .bezierCurveTo(
            topC1x,
            topC1y,
            topC2x,
            topC2y,
            fx + ux * frontR,
            fy + uy * frontR,
          )
          .bezierCurveTo(
            fx + dx * 18 + ux * (frontR * 0.55),
            fy + dy * 18 + uy * (frontR * 0.55),
            fx + dx * 18 - ux * (frontR * 0.55),
            fy + dy * 18 - uy * (frontR * 0.55),
            fx - ux * frontR,
            fy - uy * frontR,
          )
          .bezierCurveTo(
            botC1x,
            botC1y,
            botC2x,
            botC2y,
            bx - ux * backR,
            by - uy * backR,
          )
          .bezierCurveTo(
            bx - dx * 20 - ux * (backR * 0.65),
            by - dy * 20 - uy * (backR * 0.65),
            bx - dx * 20 + ux * (backR * 0.65),
            by - dy * 20 + uy * (backR * 0.65),
            bx + ux * backR,
            by + uy * backR,
          )
          .closePath();
      };

      traceBell(this.lampsGraphics);
      this.lampsGraphics.fill({ color: tones.base });

      // Smooth curved cel-shadow band hugging the exact shaded lower shell wall
      this.lampsGraphics
        .moveTo(fx - ux * frontR, fy - uy * frontR)
        .bezierCurveTo(
          botC1x,
          botC1y,
          botC2x,
          botC2y,
          bx - ux * backR,
          by - uy * backR,
        )
        .quadraticCurveTo(
          bx - dx * 6 - ux * (backR * 0.62),
          by - dy * 6 - uy * (backR * 0.62),
          bx - ux * (backR * 0.25),
          by - uy * (backR * 0.25),
        )
        .bezierCurveTo(
          bx + dx * (length * 0.32) - ux * (frontR * 0.28),
          by + dy * (length * 0.32) - uy * (frontR * 0.28),
          fx - dx * (length * 0.22) - ux * (frontR * 0.5),
          fy - dy * (length * 0.22) - uy * (frontR * 0.5),
          fx - ux * (frontR * 0.62),
          fy - uy * (frontR * 0.62),
        )
        .quadraticCurveTo(
          fx + dx * 4 - ux * (frontR * 0.85),
          fy + dy * 4 - uy * (frontR * 0.85),
          fx - ux * frontR,
          fy - uy * frontR,
        )
        .closePath()
        .fill({ color: tones.shadow, alpha: 0.68 });

      // Crisp curved metal rim highlight along the lit upper wall
      this.lampsGraphics
        .moveTo(bx + ux * backR * 0.52, by + uy * backR * 0.52)
        .quadraticCurveTo(
          hx + ux * frontR * 0.54,
          hy + uy * frontR * 0.54,
          fx + ux * frontR * 0.64 - dx * 8,
          fy + uy * frontR * 0.64 - dy * 8,
        )
        .stroke({ color: tones.rim, width: 9, cap: 'round', alpha: 0.8 });

      traceBell(this.lampsGraphics);
      this.lampsGraphics.stroke({
        color: COMIC_INK,
        width: COMIC_OUTLINE_MEDIUM,
        join: 'round',
      });
    };

    switch (lamp.style) {
      case 'classic-dome': {
        drawCurvedBell(28, 56, 74);
        break;
      }
      case 'retro-studio': {
        drawCurvedBell(40, 62, 84);
        // Rounded studio rim flange
        this.lampsGraphics
          .moveTo(hx + dx * 24 + ux * 58, hy + dy * 24 + uy * 58)
          .lineTo(hx + dx * 24 - ux * 58, hy + dy * 24 - uy * 58)
          .stroke({ color: COMIC_INK, width: 8, cap: 'round' });
        break;
      }
      case 'tentacle-spot': {
        drawCurvedBell(18, 52, 90);
        // Plump cel-shaded cartoon suction dots
        drawCelCircle(
          this.lampsGraphics,
          hx - dx * 6 + ux * 24,
          hy - dy * 6 + uy * 24,
          10,
          COMIC_COLORS.yellowPop,
          3.5,
        );
        drawCelCircle(
          this.lampsGraphics,
          hx - dx * 6 - ux * 24,
          hy - dy * 6 - uy * 24,
          10,
          COMIC_COLORS.yellowPop,
          3.5,
        );
        break;
      }
      case 'gooseneck-cone': {
        drawCurvedBell(16, 62, 86);
        break;
      }
      case 'star-lamp': {
        // Seamless 2-pass 5-lobe comic star housing (zero internal Venn-diagram strokes!)
        const lobeCenters: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 + angle;
          lobeCenters.push({
            x: hx + Math.cos(a) * 31,
            y: hy + Math.sin(a) * 31,
          });
        }
        // Pass 1: Unified outer ink silhouette
        for (const c of lobeCenters) {
          this.lampsGraphics
            .circle(c.x, c.y, 26 + COMIC_OUTLINE_MEDIUM)
            .fill({ color: COMIC_INK });
        }
        this.lampsGraphics
          .circle(hx, hy, 36 + COMIC_OUTLINE_MEDIUM)
          .fill({ color: COMIC_INK });
        // Pass 2: Seamless base fill across all lobes + core
        for (const c of lobeCenters) {
          this.lampsGraphics.circle(c.x, c.y, 26).fill({ color: tones.base });
        }
        this.lampsGraphics.circle(hx, hy, 36).fill({ color: tones.base });
        // Pass 3: Clean directional 3-tone shading on outer lobes (no interior outlines)
        for (const c of lobeCenters) {
          const isLowerRight = c.x - hx + (c.y - hy) > -4;
          if (isLowerRight) {
            this.lampsGraphics
              .circle(c.x + 5, c.y + 5, 19)
              .fill({ color: tones.shadow, alpha: 0.65 });
          } else {
            this.lampsGraphics
              .ellipse(c.x - 6, c.y - 6, 10, 6)
              .fill({ color: tones.highlight, alpha: 0.8 });
          }
        }
        this.lampsGraphics
          .ellipse(hx - 12, hy - 14, 14, 8)
          .fill({ color: tones.highlight, alpha: 0.7 });
        break;
      }
      case 'ufo-ring': {
        drawCelEllipse(this.lampsGraphics, hx, hy, 64, 34, fill, COMIC_OUTLINE_MEDIUM);
        drawCelCircle(this.lampsGraphics, hx, hy - 14, 25, COMIC_COLORS.tealPop, 4.5);
        break;
      }
    }

    // Glowing cel-shaded bulb lens with warm halo when lit
    const bulbX = hx + dx * 24;
    const bulbY = hy + dy * 24;
    if (lamp.isOn) {
      this.lampsGraphics
        .circle(bulbX, bulbY, 34)
        .fill({ color: 0xfff3b0, alpha: 0.35 * lamp.brightness });
    }
    drawCelCircle(this.lampsGraphics, bulbX, bulbY, 24, bulbFill, 5);

    // Checkmark badge with crisp comic tick when aimed at mouth
    if (lamp.isOn && lamp.aimedAtMouth) {
      const bx = hx - dx * 22;
      const by = hy - dy * 22;
      drawCelCircle(this.lampsGraphics, bx, by, 18.5, COMIC_COLORS.greenPop, 4);
      this.lampsGraphics
        .moveTo(bx - 7, by + 1)
        .lineTo(bx - 2, by + 7)
        .lineTo(bx + 8, by - 6)
        .stroke({ color: COMIC_INK, width: 4.5, cap: 'round', join: 'round' });
    }
  }

  private drawLampControl(
    lamp: LampState,
    elapsedMs: number,
    pulse: number,
  ): void {
    const { x, y } = lamp.controlAnchor;
    const controlType: LampControlType = lamp.controlType;

    // Beveled comic control housing with soft highlight & drop shadow
    this.controlsGraphics
      .roundRect(x - 42 + 6, y - 50 + 6, 84, 100, 22)
      .fill({ color: COMIC_INK, alpha: 0.85 });
    this.controlsGraphics
      .roundRect(x - 42, y - 50, 84, 100, 22)
      .fill({ color: lamp.isOn ? COMIC_COLORS.cream : 0xe9ecef })
      .stroke({
        color: !lamp.isOn ? COMIC_COLORS.yellowPop : COMIC_INK,
        width: !lamp.isOn ? 6 + pulse * 3 : COMIC_OUTLINE_MEDIUM,
      });
    // Subtle inner top bevel sheen
    this.controlsGraphics
      .roundRect(x - 32, y - 42, 64, 10, 5)
      .fill({ color: 0xffffff, alpha: 0.65 });

    switch (controlType) {
      case 'switch': {
        const dy = lamp.isOn ? -15 : 15;
        this.controlsGraphics
          .roundRect(x - 18, y - 32, 36, 64, 10)
          .fill({ color: 0xcbd5e1 })
          .stroke({ color: COMIC_INK, width: 4 });
        this.controlsGraphics
          .roundRect(x - 16, y + dy - 16, 32, 32, 8)
          .fill({
            color: lamp.isOn ? COMIC_COLORS.greenPop : COMIC_COLORS.dangerRed,
          })
          .stroke({ color: COMIC_INK, width: 4 });
        break;
      }
      case 'push-button': {
        drawCelCircle(
          this.controlsGraphics,
          x,
          y,
          28,
          lamp.isOn ? COMIC_COLORS.greenPop : COMIC_COLORS.dangerRed,
          5,
        );
        break;
      }
      case 'knob': {
        drawCelCircle(this.controlsGraphics, x, y, 26, COMIC_COLORS.yellowPop, 5);
        const angle = lamp.isOn ? -Math.PI / 4 : Math.PI * 0.75;
        this.controlsGraphics
          .moveTo(x, y)
          .lineTo(x + Math.cos(angle) * 20, y + Math.sin(angle) * 20)
          .stroke({ color: COMIC_INK, width: 6, cap: 'round' });
        break;
      }
      case 'rotary-dial': {
        drawCelCircle(this.controlsGraphics, x, y, 28, COMIC_COLORS.tealPop, 5);
        const angle = -Math.PI * 0.75 + lamp.brightness * Math.PI * 1.5;
        drawCelCircle(
          this.controlsGraphics,
          x + Math.cos(angle) * 15,
          y + Math.sin(angle) * 15,
          7,
          COMIC_COLORS.yellowPop,
          3,
        );
        break;
      }
      case 'toggle-lever': {
        drawCelCircle(
          this.controlsGraphics,
          x,
          y + 6,
          15,
          COMIC_COLORS.trayMetal,
          4,
        );
        const tipY = lamp.isOn ? y - 28 : y + 32;
        this.controlsGraphics
          .moveTo(x, y + 6)
          .lineTo(x, tipY)
          .stroke({ color: COMIC_INK, width: 10, cap: 'round' });
        drawCelCircle(
          this.controlsGraphics,
          x,
          tipY,
          13,
          lamp.isOn ? COMIC_COLORS.greenPop : COMIC_COLORS.orangePop,
          4,
        );
        break;
      }
      case 'dimmer-slider': {
        this.controlsGraphics
          .roundRect(x - 6, y - 34, 12, 68, 6)
          .fill({ color: COMIC_INK });
        const knobY = y + 30 - lamp.brightness * 60;
        this.controlsGraphics
          .roundRect(x - 24, knobY - 11, 48, 22, 10)
          .fill({
            color: lamp.isOn ? COMIC_COLORS.yellowPop : COMIC_COLORS.orangePop,
          })
          .stroke({ color: COMIC_INK, width: 4 });
        break;
      }
      case 'pull-cord': {
        const pullDrop = lamp.isOn ? 34 : 16;
        const swingX =
          lamp.wobble > 0 ? Math.sin(elapsedMs * 0.05) * 14 * lamp.wobble : 0;
        this.controlsGraphics
          .moveTo(x, y - 36)
          .quadraticCurveTo(x + swingX * 0.5, y, x + swingX, y + pullDrop)
          .stroke({ color: COMIC_INK, width: 6, cap: 'round' });
        drawCelCircle(
          this.controlsGraphics,
          x + swingX,
          y + pullDrop + 8,
          15,
          lamp.isOn ? COMIC_COLORS.yellowPop : COMIC_COLORS.purplePop,
          4,
        );
        break;
      }
    }
  }

  private drawBib(bib: BibState, pulse: number): void {
    const primary = parseHexColor(bib.primaryColorHex);
    const secondary = parseHexColor(bib.secondaryColorHex);
    const bibTones = computeCelTones(primary);

    if (!bib.attached) {
      if (bib.draggingPosition) {
        // Subtle ghost silhouette on the tray showing where the bib snaps back if released early
        const { x: tx, y: ty } = BIB_TRAY_POSITION;
        this.bibGraphics
          .roundRect(tx - 84, ty - 54, 168, 108, 26)
          .fill({ color: bibTones.base, alpha: 0.22 })
          .stroke({ color: COMIC_INK, width: 4, alpha: 0.32 });

        // Pulsing neck target ring drawn above patient on aimGuideGraphics
        const { x: nx, y: ny } = BIB_NECK_POSITION;
        this.aimGuideGraphics
          .ellipse(nx, ny + 18, 165 + pulse * 14, 78 + pulse * 8)
          .stroke({
            color: COMIC_COLORS.yellowPop,
            width: 8,
            alpha: 0.78 + pulse * 0.22,
          });

        // Gently tilted 3-tone flying bib following the pointer on draggedBibContainer
        const { x: dx, y: dy } = bib.draggingPosition;
        const tiltRad = Math.max(
          -0.21,
          Math.min(0.21, (dx - BIB_TRAY_POSITION.x) * 0.00028),
        );
        this.draggedBibContainer.visible = true;
        this.draggedBibContainer.position.set(dx, dy);
        this.draggedBibContainer.rotation = tiltRad;

        this.draggedBibGraphics
          .roundRect(-92 + 10, -60 + 12, 184, 120, 28)
          .fill({ color: COMIC_INK, alpha: 0.45 });
        this.draggedBibGraphics
          .roundRect(-92, -60, 184, 120, 28)
          .fill({ color: bibTones.base });
        this.drawBibPattern(
          this.draggedBibGraphics,
          -80,
          -48,
          160,
          96,
          bib,
          secondary,
        );
        // 3-tone cloth shadow fold & upper-left sheen
        this.draggedBibGraphics
          .roundRect(42, -52, 42, 104, 16)
          .fill({ color: bibTones.shadow, alpha: 0.42 });
        this.draggedBibGraphics
          .moveTo(-70, -48)
          .quadraticCurveTo(-18, -54, 34, -48)
          .stroke({ color: bibTones.rim, width: 8, cap: 'round', alpha: 0.65 });
        this.draggedBibGraphics
          .roundRect(-92, -60, 184, 120, 28)
          .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM });
        this.drawBibFasteners(this.draggedBibGraphics, 0, -56, bib, false);
        return;
      }

      const { x, y } = BIB_TRAY_POSITION;
      const bounceY = Math.sin(pulse * Math.PI) * 6;

      this.bibGraphics
        .roundRect(x - 84 + 7, y - 54 + 7, 168, 108, 26)
        .fill({ color: COMIC_INK, alpha: 0.8 });
      this.bibGraphics
        .roundRect(x - 84, y - 54 + bounceY, 168, 108, 26)
        .fill({ color: bibTones.base });
      this.drawBibPattern(
        this.bibGraphics,
        x - 74,
        y - 44 + bounceY,
        148,
        88,
        bib,
        secondary,
      );
      this.bibGraphics
        .roundRect(x - 84, y - 54 + bounceY, 168, 108, 26)
        .stroke({ color: COMIC_INK, width: COMIC_OUTLINE_MEDIUM });

      this.drawBibFasteners(this.bibGraphics, x, y - 50 + bounceY, bib, false);
      return;
    }

    // Soft curved draped cloth bib with fabric fold shadows
    const { x, y } = BIB_NECK_POSITION;
    const traceBib = (g: Graphics): void => {
      g.moveTo(x - 160, y - 42)
        .quadraticCurveTo(x - 115, y - 72, x - 76, y - 66)
        .quadraticCurveTo(x, y - 24, x + 76, y - 66)
        .quadraticCurveTo(x + 115, y - 72, x + 160, y - 42)
        .bezierCurveTo(x + 190, y + 36, x + 200, y + 112, x + 186, y + 158)
        .quadraticCurveTo(x, y + 186, x - 186, y + 158)
        .bezierCurveTo(x - 200, y + 112, x - 190, y + 36, x - 160, y - 42)
        .closePath();
    };

    // Soft cast shadow onto shirt behind bib
    this.bibGraphics
      .ellipse(x, y + 152, 185, 28)
      .fill({ color: COMIC_INK, alpha: 0.22 });

    traceBib(this.bibGraphics);
    this.bibGraphics.fill({ color: bibTones.base });

    this.drawBibPattern(
      this.bibGraphics,
      x - 146,
      y - 16,
      292,
      152,
      bib,
      secondary,
    );

    // Subtle soft fabric shading along right edge & neck crease
    this.bibGraphics
      .moveTo(x + 120, y - 46)
      .quadraticCurveTo(x + 158, y + 54, x + 148, y + 156)
      .stroke({ color: bibTones.shadow, width: 22, cap: 'round', alpha: 0.45 });

    traceBib(this.bibGraphics);
    this.bibGraphics.stroke({
      color: COMIC_INK,
      width: COMIC_OUTLINE_THICK,
      join: 'round',
    });

    this.drawBibFasteners(this.bibGraphics, x, y - 56, bib, true);
  }

  private drawBibPattern(
    target: Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    bib: BibState,
    secondary: number,
  ): void {
    if (bib.pattern === 'striped') {
      for (let sx = x + 16; sx < x + w - 12; sx += 34) {
        target
          .roundRect(sx, y + 6, 14, h - 12, 6)
          .fill({ color: secondary, alpha: 0.85 });
      }
    } else if (bib.pattern === 'checkered') {
      const cell = 28;
      let row = 0;
      for (let cy = y + 6; cy < y + h - cell; cy += cell) {
        let col = 0;
        for (let cx = x + 8; cx < x + w - cell; cx += cell) {
          if ((row + col) % 2 === 0) {
            target
              .roundRect(cx, cy, cell, cell, 4)
              .fill({ color: secondary, alpha: 0.72 });
          }
          col++;
        }
        row++;
      }
    } else if (bib.pattern === 'colorful') {
      const dots = [
        [0.2, 0.3],
        [0.5, 0.25],
        [0.8, 0.35],
        [0.32, 0.7],
        [0.68, 0.68],
      ] as const;
      dots.forEach(([rx, ry], idx) => {
        drawCelCircle(
          target,
          x + w * rx,
          y + h * ry,
          14,
          idx % 2 === 0 ? secondary : COMIC_COLORS.yellowPop,
          3,
        );
      });
    }
  }

  private drawBibFasteners(
    target: Graphics,
    cx: number,
    cy: number,
    bib: BibState,
    attached: boolean,
  ): void {
    const spread = attached ? 92 : 48;
    if (bib.fastener === 'buttons') {
      for (const dir of [-1, 1]) {
        drawCelCircle(
          target,
          cx + dir * spread,
          cy + 12,
          13.5,
          COMIC_COLORS.yellowPop,
          4,
        );
        target
          .circle(cx + dir * spread - 3.5, cy + 12, 2.5)
          .fill({ color: COMIC_INK });
        target
          .circle(cx + dir * spread + 3.5, cy + 12, 2.5)
          .fill({ color: COMIC_INK });
      }
    } else if (bib.fastener === 'clips') {
      for (const dir of [-1, 1]) {
        target
          .roundRect(cx + dir * spread - 14, cy - 4, 28, 30, 9)
          .fill({ color: COMIC_COLORS.trayMetal })
          .stroke({ color: COMIC_INK, width: 4 });
        target
          .roundRect(cx + dir * spread - 9, cy + 1, 8, 16, 4)
          .fill({ color: 0xffffff, alpha: 0.75 });
      }
    } else {
      target
        .moveTo(cx - spread, cy + 10)
        .quadraticCurveTo(cx, cy - 28, cx + spread, cy + 10)
        .stroke({ color: COMIC_INK, width: 13, cap: 'round' });
      target
        .moveTo(cx - spread, cy + 10)
        .quadraticCurveTo(cx, cy - 28, cx + spread, cy + 10)
        .stroke({ color: COMIC_COLORS.dangerRed, width: 7, cap: 'round' });
    }
  }
}
