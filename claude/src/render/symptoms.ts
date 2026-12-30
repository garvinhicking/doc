import type { Graphics } from 'pixi.js';
import type { Doctor } from '../core/hospital';
import type { Look } from '../core/look';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';

/**
 * What shows from afar which doctor somebody needs, drawn over any head. Places are those of a sitting guest in the
 * waiting room: eyes at about 400, nose 455, mouth 510, lap 690.
 */
export function drawSymptom(g: Graphics, doctor: Doctor, { skin, hairColor }: Look, time: number, calm: boolean): void {
  const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(time * 5);
  switch (doctor) {
    case 'dentist': {
      // A cloth round the sore cheek, tied on top of the head.
      const cloth = (width: number, color: number): void => { for (const s of [-1, 1]) g.moveTo(0, 292).bezierCurveTo(s * 96, 296, s * 128, 400, s * 92, 520).quadraticCurveTo(s * 60, 566, 0, 572).stroke({ color, width, cap: 'round' }); };
      cloth(44, INK);
      cloth(32, 0xffffff);
      for (const [x, y] of [[-104, 380], [-107, 452], [-74, 538], [104, 376], [107, 448], [72, 540], [0, 572]] as const) g.circle(x, y, 7).fill(0xff3d6e);
      inkShape(g, ellipse(88, 484, 40 + beat * 5, 36 + beat * 5, 24), { fill: 0xff6f91, line: 6, shade: true, lit: 0.88 });
      for (const s of [-1, 1]) inkShape(g, smooth([[0, 288], [s * 34, 236 + s * 6], [s * 70, 246], [s * 58, 288], [s * 30, 304]], true, 5), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.86 });
      inkShape(g, ellipse(0, 290, 18, 16), { fill: 0xffffff, line: 6 });
      return;
    }
    case 'salon': {
      // Hair that has exploded, with somebody living in it and a comb that gave up.
      const wild = Array.from({ length: 34 }, (_, i): Pt => { const a = Math.PI * (1.04 + (i / 33) * 0.92); const r = (i % 2 ? 214 : 150) + Math.sin(i * 2.7) * 18 + beat * (i % 2 ? 7 : 0); return [Math.cos(a) * r, 372 + Math.sin(a) * r * 0.86]; });
      inkShape(g, [...wild, [132, 366], [96, 326], [0, 312], [-96, 326], [-132, 366]], { fill: hairColor, line: 8, shade: true, lit: 0.88 });
      inkShape(g, smooth([[-52, 232], [0, 250], [52, 232], [40, 262], [0, 272], [-40, 262]], true, 5), { fill: 0xd99a4a, line: 6 });
      inkShape(g, ellipse(0, 214 - beat * 7, 25, 22, 22), { fill: 0xffd21f, line: 6, shade: true, lit: 0.88 });
      for (const s of [-1, 1]) g.circle(s * 8, 210 - beat * 7, 3.5).fill(INK);
      inkShape(g, [[-6, 216 - beat * 7], [6, 216 - beat * 7], [0, 226 - beat * 7]], { fill: 0xff8a1f, line: 3 });
      inkShape(g, [[88, 236], [168, 268], [160, 288], [80, 256]], { fill: 0xff3d8b, line: 6 });
      for (let i = 0; i < 6; i++) inkStroke(g, [[88 + i * 13, 262 + i * 5], [84 + i * 13, 274 + i * 5], [80 + i * 13, 286 + i * 5]], 7, INK, 0);
      return;
    }
    case 'race': {
      // The belly growls so much that it bulges out of the shirt.
      const r = 104 + beat * 9;
      inkShape(g, ellipse(0, 612, r, r * 0.72, 34), { fill: skin, line: 8, shade: true, lit: 0.9 });
      inkStroke(g, [[-9, 616], [0, 624], [9, 616]], 6, INK, 0.5);
      for (const s of [-1, 1]) for (const k of [0, 1]) {
        const x = s * (r + 20 + k * 24 + beat * 8);
        inkStroke(g, [[x, 566 - k * 8], [x + s * 13, 586], [x - s * 5, 602], [x + s * 11, 624 + k * 8]], 10, 0x8a4dff, 0.4);
      }
      for (const s of [-1, 1]) inkShape(g, ellipse(s * 74, 634, 27, 22, 20), { fill: skin, line: 6, shade: true, lit: 0.88 });
      return;
    }
    case 'trauma': {
      // A bandage round the head with a bump that throbs through it, and an arm in a sling.
      const band = smooth([[-126, 336], [0, 318], [126, 340], [130, 382], [0, 364], [-130, 378]], true, 5);
      inkShape(g, band, { fill: 0xfffdf4, line: 7, shade: 0xd9d3c4, lit: 0.86 });
      for (const x of [-84, -20, 48]) inkStroke(g, [[x, 326], [x + 26, 370]], 4, 0xcfc7b4, 0.3);
      inkShape(g, ellipse(62, 306 - beat * 5, 36, 32 + beat * 6, 24), { fill: 0xff5b6e, line: 7, shade: true, lit: 0.86 });
      inkShape(g, starPoly(106, 270, 5, 22 + beat * 6, 10, time), { fill: 0xffd21f, line: 5 });
      inkStroke(g, [[-96, 590], [-20, 640], [104, 590]], 20, INK, 0.2);
      inkStroke(g, [[-96, 590], [-20, 640], [104, 590]], 10, 0x57b8ff, 0.2);
      inkShape(g, smooth([[-104, 620], [40, 606], [92, 630], [84, 676], [-84, 690], [-112, 660]], true, 5), { fill: 0xfffdf4, line: 7, shade: 0xd9d3c4, lit: 0.88 });
      inkShape(g, ellipse(98, 644, 24, 22, 20), { fill: skin, line: 6 });
      return;
    }
    case 'ent': {
      // A nose like a tomato that never stops running, and a scarf.
      inkShape(g, smooth([[-104, 566], [0, 588], [104, 566], [112, 606], [0, 634], [-112, 606]], true, 5), { fill: 0xff8a1f, line: 7, shade: true, lit: 0.88 });
      inkShape(g, wonkyBox(40, 600, 46, 92, 8, 3), { fill: 0xff8a1f, line: 7, shade: true, lit: 0.88 });
      for (const y of [628, 656]) inkStroke(g, [[44, y], [84, y + 2]], 7, 0xffe066, 0);
      const drop = calm ? 0.5 : (time * 0.55) % 1;
      inkShape(g, smooth([[4, 486], [20, 486], [24, 506 + drop * 38], [12, 520 + drop * 40], [0, 506 + drop * 38]], true, 5), { fill: 0x9fe05a, line: 5, shade: true, lit: 0.84 });
      inkShape(g, ellipse(0, 456, 46 + beat * 4, 41 + beat * 4, 30), { fill: 0xff3d4e, line: 8, shade: true, lit: 0.86 });
      g.ellipse(-16, 440, 11, 7).fill(0xffffff);
      return;
    }
    case 'skin': {
      // Spots everywhere, and they itch.
      for (const [x, y, r] of [[-78, 372, 13], [-96, 440, 16], [-62, 484, 12], [-18, 352, 12], [40, 344, 15], [86, 384, 12], [96, 448, 15], [60, 498, 13], [-32, 540, 13], [26, 546, 11], [-108, 505, 10], [104, 506, 10]] as const) {
        inkShape(g, ellipse(x, y, r + beat * 1.5, r + beat * 1.5, 16), { fill: 0xff3d6e, line: 4 });
        g.circle(x - r * 0.2, y - r * 0.2, r * 0.36).fill(0xfff3a0);
      }
      const x = 122 + (calm ? 0 : Math.sin(time * 15) * 9);
      inkStroke(g, [[150, 660], [180, 560], [x, 478]], 38, INK, 0.5);
      inkStroke(g, [[150, 660], [180, 560], [x, 478]], 26, skin, 0.5);
      for (const k of [-1, 0, 1]) inkStroke(g, [[x, 474], [x - 26, 462 + k * 13]], 9, INK, 0.4);
      return;
    }
    case 'optics': {
      // Glasses like bottoms of bottles, behind which everything turns.
      for (const s of [-1, 1]) {
        const r = 54;
        inkShape(g, ellipse(s * 58, 402, r, r, 34), { fill: 0xe6f7ff, line: 15 });
        const eye = Array.from({ length: 22 }, (_, k): Pt => { const a = k * 0.72 + (calm ? 0 : time * 2.4 * s); return [s * 58 + Math.cos(a) * k * 1.9, 402 + Math.sin(a) * k * 1.9]; });
        g.moveTo(...eye[0]!);
        for (const p of eye.slice(1)) g.lineTo(...p);
        g.stroke({ color: 0x3a7bff, width: 8, cap: 'round', join: 'round' });
        g.poly(flat([[s * 58 - 32, 380], [s * 58 - 18, 366], [s * 58 - 10, 372], [s * 58 - 28, 392]])).fill(0xffffff);
      }
      inkStroke(g, [[-8, 394], [0, 388], [8, 394]], 15, INK, 0.5);
      // Mended with a plaster in the middle
      inkShape(g, wonkyBox(-17, 380, 34, 20, 5, 2), { fill: 0xffb98a, line: 4 });
      return;
    }
    case 'checkup': {
      // A paper crown and a lollipop, ready for the big round.
      inkShape(g, [[-104, 330], [-116, 236], [-62, 282], [0, 214 - beat * 5], [62, 282], [116, 236], [104, 330], [0, 314]], { fill: 0xffd21f, line: 8, shade: true, lit: 0.92 });
      for (const [x, y, fill] of [[-62, 304, 0xff3d8b], [0, 286, 0x3a7bff], [62, 304, 0x19b89a]] as const) inkShape(g, ellipse(x, y, 12, 12, 16), { fill, line: 5 });
      const sway = Math.sin(time * 3) * 4;
      inkStroke(g, [[128, 660], [134, 596], [132 + sway, 540]], 15, INK, 1);
      inkStroke(g, [[128, 660], [134, 596], [132 + sway, 540]], 7, 0xffffff, 1);
      inkShape(g, ellipse(132 + sway, 506, 42, 42, 28), { fill: 0xff5fae, line: 7, shade: true, lit: 0.88 });
      g.circle(132 + sway, 506, 24).stroke({ color: 0xffffff, width: 6 }).circle(132 + sway, 506, 9).fill(0xffffff);
      return;
    }
    case 'neuro': {
      // Already wired: a cap with coloured cables that crackle, and a bulb that goes on and off.
      inkShape(g, smooth([[-118, 352], [-112, 296], [-70, 258], [0, 244], [70, 258], [112, 296], [118, 352], [60, 336], [0, 332], [-60, 336]], true, 6), { fill: 0x8a4dff, line: 8, shade: true, lit: 0.9 });
      const colors = [0xff3d4e, 0xffd21f, 0x3fbf5a, 0x57b8ff] as const;
      [-78, -28, 28, 78].forEach((x, i) => {
        const y = i % 3 ? 276 : 300;
        const wave = calm ? 0 : Math.sin(time * 5 + i) * 9;
        const wire: Pt[] = [[x, y], [x * 1.5 + wave, y - 66], [x * 2 - wave, y - 92 + (i % 3 ? -16 : 10)]];
        inkStroke(g, wire, 15, INK, 0.5);
        inkStroke(g, wire, 8, colors[i]!, 0.5);
        inkShape(g, ellipse(x, y, 16, 15, 18), { fill: colors[i]!, line: 5 });
      });
      const lit = 0.55 + beat * 0.45;
      g.circle(0, 196, 46).fill({ color: 0xfff27a, alpha: 0.35 * lit });
      inkShape(g, smooth([[0, 160], [26, 180], [18, 208], [-18, 208], [-26, 180]], true, 6), { fill: 0xffe066, line: 6, shade: true, lit: 0.88 });
      inkShape(g, wonkyBox(-13, 206, 26, 18, 4, 1), { fill: 0xb9c5f5, line: 5 });
      return;
    }
    case 'beauty': {
      // A pink bow and a mirror that has seen better days; the face itself is out of place anyway.
      for (const s of [-1, 1]) inkShape(g, smooth([[0, 292], [s * 40, 250], [s * 84, 262], [s * 80, 318], [s * 38, 324]], true, 5), { fill: 0xff8ac6, line: 7, shade: true, lit: 0.86 });
      inkShape(g, ellipse(0, 294, 20, 19), { fill: 0xffd21f, line: 6 });
      const tilt = calm ? 0 : Math.sin(time * 2) * 5;
      inkStroke(g, [[-136, 690], [-146 + tilt, 612]], 26, INK, 0);
      inkStroke(g, [[-136, 690], [-146 + tilt, 612]], 14, 0xffc21a, 0);
      inkShape(g, ellipse(-150 + tilt, 560, 48, 58, 30), { fill: 0xffc21a, line: 7, shade: true, lit: 0.88 });
      inkShape(g, ellipse(-150 + tilt, 560, 34, 44, 28), { fill: 0xcdeeff, line: 5 });
      inkStroke(g, [[-166 + tilt, 532], [-150 + tilt, 556], [-160 + tilt, 574], [-140 + tilt, 592]], 5, INK, 0.2);
      inkShape(g, ellipse(-136, 676, 25, 23, 20), { fill: skin, line: 6 });
    }
  }
}
