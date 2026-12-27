import { Container, Graphics } from 'pixi.js';
import type { ReadonlyGameState } from '../core/game';
import { EYES, NECK, toFace } from '../core/geometry';
import type { Look } from '../core/look';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly } from './ink';
import { MouthView } from './mouth';

const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [-x, y]).reverse();
/** Builds a closed symmetric outline from its right half, listed top to bottom. */
const symmetric = (right: readonly Pt[], steps = 7): Pt[] => smooth([...right, ...mirror(right)], true, steps);

const SHIRTS = [0xff3d8b, 0x2f6bff, 0xffd21f, 0x18b89a, 0xff7a1a, 0x8a4dff];

export class PatientView {
  readonly view = new Container();
  private readonly head = new Container();
  private readonly skull = new Graphics();
  private readonly eyes = new Graphics();
  private readonly drips = new Graphics();
  private readonly cheeks = new Graphics();
  private readonly mouth: MouthView;
  private readonly arms = [new Container(), new Container()];
  private readonly lipstick: boolean;
  private readonly hair: Graphics[];
  private skullKey = '';
  private rage = 0;
  private fright = 0;
  private gaze = { x: 0, y: 0 };

  constructor(private readonly look: Look) {
    this.lipstick = look.kind === 'woman';
    this.mouth = new MouthView(this.lipstick ? 0xe8174f : mix(look.skin, 0xe0455f, 0.5));
    const shirt = SHIRTS[(look.eyeColor + look.hairColor) % SHIRTS.length]!;
    const body = new Graphics();
    this.drawBody(body, shirt);
    this.arms.forEach((arm, i) => this.buildArm(arm, i ? 1 : -1, shirt));
    const hairBack = new Graphics();
    const hairFront = new Graphics();
    const nose = new Graphics();
    this.hair = [hairBack, hairFront];
    this.drawHair(hairBack, hairFront);
    this.drawNose(nose);
    this.head.addChild(hairBack, this.skull, this.cheeks, this.mouth.view, nose, this.eyes, hairFront, this.drips);
    this.head.pivot.set(NECK.x, NECK.y);
    this.view.addChild(body, this.head, ...this.arms);
  }

  /** Leaves the stage waving; `t` runs from 0 to 1. */
  leave(t: number, width: number): void {
    this.view.position.set(-t * t * (width / 2 + 700), -Math.abs(Math.sin(t * 14)) * 50);
    this.view.rotation = -t * 0.12;
    this.arms.forEach((arm, i) => { arm.rotation = (i ? 1 : -1) * 0.1 + Math.sin(t * 30) * 0.2; });
  }

  update(state: ReadonlyGameState, time: number): void {
    const p = state.patient;
    const party = state.phase === 'party';
    const partyTime = party ? state.time - state.partyAt : 0;
    const hop = party ? -Math.abs(Math.sin(time * 6)) * 26 : 0;
    this.head.position.set(NECK.x + p.head.x, NECK.y + p.head.y + hop);
    this.head.rotation = p.head.angle + (party ? Math.sin(time * 6) * 0.07 : 0);

    const open = p.mouthOpen;
    const ease = (v: number, on: boolean): number => (Math.abs(v - (on ? 1 : 0)) < 0.02 ? (on ? 1 : 0) : v + ((on ? 1 : 0) - v) * 0.15);
    this.rage = ease(this.rage, p.mood === 'angry');
    this.fright = ease(this.fright, state.time < p.shockUntil || (p.mood === 'scared' && state.time < p.moodUntil));
    for (const h of this.hair) {
      const lift = 1 + this.fright * (0.2 + Math.sin(time * 50) * 0.015);
      h.scale.y = lift;
      h.position.y = 330 * (1 - lift);
    }
    const key = `${open.toFixed(3)}|${this.rage.toFixed(2)}`;
    if (key !== this.skullKey) {
      this.skullKey = key;
      this.drawSkull(open);
    }
    this.mouth.update(state, time);
    this.drawEyes(state, time);
    this.drawCheeks(p.mood);
    this.drawDrips(state, time);

    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      const rise = party ? 1 - (1 - Math.min(1, partyTime * 2.2)) ** 3 : 0;
      arm.visible = party;
      arm.position.set(side * (395 + Math.sin(time * 6 + i) * 14), 1500 - rise * 640 + Math.abs(Math.sin(time * 6 + i * 0.8)) * -34);
      arm.rotation = side * (0.1 + Math.sin(time * 12 + i) * 0.1);
    });
  }

  private drawBody(g: Graphics, shirt: number): void {
    const { skin } = this.look;
    inkShape(g, symmetric([[60, 830], [250, 842], [400, 900], [440, 1040]]), { fill: shirt, line: 8, shade: true, lit: 0.95 });
    inkShape(g, symmetric([[88, 700], [92, 820], [120, 890]]), { fill: shadeOf(skin, 0.28), line: 7 });
    inkShape(g, symmetric([[130, 846], [215, 900], [205, 1040]]), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.94 });
  }

  private buildArm(arm: Container, side: number, shirt: number): void {
    const g = new Graphics();
    const { skin } = this.look;
    inkShape(g, smooth([[-52, -190], [52, -190], [66, 60], [80, 420], [-80, 420], [-66, 60]], true, 6), { fill: shirt, line: 8, shade: true, lit: 0.88 });
    inkShape(g, smooth([[-40, -290], [40, -290], [46, -180], [-46, -180]], true, 5), { fill: skin, line: 7 });
    for (const [x, y, r] of [[-62, -430, -0.5], [-24, -470, -0.15], [20, -472, 0.12], [60, -440, 0.42]] as const) {
      const f = ellipse(0, 0, 21, 52, 20).map(([a, b]): Pt => [x + a * Math.cos(r) - b * Math.sin(r), y + a * Math.sin(r) + b * Math.cos(r)]);
      inkShape(g, f, { fill: skin, line: 7, shade: true, lit: 0.82 });
    }
    inkShape(g, smooth([[88, -372], [122, -392], [130, -360], [78, -300]], true, 5), { fill: skin, line: 7 });
    inkShape(g, smooth([[-72, -400], [0, -425], [72, -400], [82, -330], [40, -272], [-40, -272], [-78, -330]], true, 6), { fill: skin, line: 7, shade: true, lit: 0.86 });
    inkStroke(g, [[-36, -330], [0, -316], [38, -336]], 7);
    g.scale.x = side < 0 ? 1 : -1;
    arm.addChild(g);
  }

  private drawSkull(open: number): void {
    const { kind } = this.look;
    const skin = mix(this.look.skin, 0xff2a2a, this.rage * 0.55);
    const g = this.skull.clear();
    const man = kind === 'man' ? 1 : 0;
    const young = kind === 'boy' || kind === 'girl' ? 1 : 0;
    for (const s of [-1, 1]) {
      const ear = smooth(([[238, 385], [292, 338], [338, 372], [326, 446], [272, 482]] as Pt[]).map(([x, y]): Pt => [x * s, y]), true, 7);
      inkShape(g, ear, { fill: skin, line: 7, shade: true, lit: 0.82, anchor: [0.3, 0.2] });
      inkStroke(g, [[s * 286, 372], [s * 312, 396], [s * 290, 420], [s * 298, 444]], 8, shadeOf(skin, 0.55));
    }
    const chin = 742 + open * 88;
    const face = symmetric([
      [70, 104], [188, 150], [258, 262], [272 - young * 4, 390], [268 + young * 12, 500], [270 + open * 8, 590 + open * 30],
      [226 + man * 26 + open * 12, 668 + open * 72], [116 + man * 34, chin - 14],
    ]);
    inkShape(g, face, { fill: skin, line: 9, shade: true, lit: 0.93, anchor: [0.28, 0.35] });
    if (man) for (let i = 0; i < 22; i++) {
      const a = 0.35 + (i / 21) * 2.44;
      g.circle(Math.cos(a) * (228 - (i % 3) * 14), 600 + open * 55 + Math.sin(a) * (118 + open * 22 - (i % 3) * 12), 2.6).fill({ color: INK, alpha: 0.45 });
    }
  }

  private drawCheeks(mood: string): void {
    const { skin, kind } = this.look;
    const g = this.cheeks.clear();
    const hot = mood === 'tickled' || mood === 'angry' || mood === 'jubilant';
    for (const s of [-1, 1]) {
      g.poly(flat(ellipse(s * 196, 456, 44, 29))).fill(mix(skin, 0xff2f62, hot ? 0.55 : 0.26));
      if (kind === 'boy' || kind === 'girl') for (const [x, y] of [[176, 446], [197, 462], [216, 445]] as const) g.circle(s * x, y, 4.2).fill(shadeOf(skin, 0.55));
      else inkStroke(g, [[s * 208, 446], [s * 196, 458], [s * 190, 474]], 5, shadeOf(skin, 0.5));
    }
  }

  private drawNose(g: Graphics): void {
    const { skin, kind } = this.look;
    const fill = mix(skin, 0xff4a55, 0.24);
    const big = kind === 'man' ? 1.22 : kind === 'boy' ? 1.02 : 0.86;
    const pts: Pt[] = [[-6, 352], [18, 376], [30, 412], [52, 440], [38, 466], [4, 460], [-34, 468], [-50, 442], [-26, 414], [-20, 380]];
    inkShape(g, smooth(pts.map(([x, y]): Pt => [x * big, 415 + (y - 415) * big]), true, 6), { fill, line: 7, shade: true, lit: 0.82, anchor: [0.35, 0.45] });
    g.ellipse(-12 * big, 424, 9, 13).fill(mix(fill, 0xffffff, 0.75));
    g.ellipse(-22 * big, 456 * 1, 7, 4.5).ellipse(24 * big, 454, 7, 4.5).fill(INK);
  }

  private drawEyes(state: ReadonlyGameState, time: number): void {
    const p = state.patient;
    const { skin, eyeColor, kind, hairColor } = this.look;
    const g = this.eyes.clear();
    const mood = p.mood;
    const happy = !(state.time < p.shockUntil) && (mood === 'jubilant' || mood === 'tickled');
    const shocked = state.time < p.shockUntil;
    const wide = shocked ? 1.42 : mood === 'scared' ? 1.14 : 1;
    const tip = toFace(state.tool.tip, p.head);
    const watching = state.tool.active !== null;
    const goal = watching ? { x: tip.x, y: tip.y } : { x: Math.sin(time * 0.6) * 260, y: 420 + Math.cos(time * 0.43) * 160 };
    this.gaze.x += (goal.x - this.gaze.x) * 0.18;
    this.gaze.y += (goal.y - this.gaze.y) * 0.18;

    EYES.forEach((eye, i) => {
      const s = i ? 1 : -1;
      const rx = (i ? 68 : 61) * wide;
      const ry = (i ? 80 : 71) * wide;
      const [cx, cy] = [eye.x * 0.84, eye.y + (i ? -4 : 5)];
      const lid = shadeOf(skin, 0.16);
      if (happy || p.eyelids > 0.96) {
        const bend = happy ? -44 : 24;
        inkShape(g, ellipse(cx, cy, rx * 0.95, ry * 0.86), { fill: lid, line: 5 });
        inkStroke(g, [[cx - rx * 0.8, cy + 14], [cx - rx * 0.3, cy + 14 + bend], [cx + rx * 0.3, cy + 14 + bend], [cx + rx * 0.8, cy + 14]], 15, INK, 0.4);
      } else {
        inkShape(g, ellipse(cx, cy, rx, ry), { fill: 0xffffff, line: 7, shade: 0xcfd8fb, lit: 0.9, anchor: [0.4, 0.75] });
        const dx = Math.max(-1, Math.min(1, (this.gaze.x - cx) / 200));
        const dy = Math.max(-1, Math.min(1, (this.gaze.y - cy) / 260));
        const shiver = mood === 'scared' ? Math.sin(time * 60 + i) * 1.5 : 0;
        const iris = shocked ? 13 : mood === 'scared' ? 17 : 29;
        const [ix, iy] = [cx + dx * (rx - iris - 8) + shiver, cy + dy * (ry - iris - 10)];
        g.circle(ix, iy, iris + 4).fill(INK).circle(ix, iy, iris).fill(eyeColor).circle(ix, iy, iris * 0.52).fill(INK);
        g.circle(ix - iris * 0.35, iy - iris * 0.4, iris * 0.32).fill(0xffffff);
        // Upper lid, slanted by mood.
        const rest = { calm: 0.24, relieved: 0.44, sad: 0.36, angry: 0.36, scared: 0, tickled: 0, jubilant: 0 }[mood];
        const slant = mood === 'angry' ? 26 * -s : mood === 'sad' ? 22 * s : 0;
        const cover = shocked ? 0 : rest + (1 - rest) * p.eyelids;
        if (cover > 0.02) {
          const edge = cy - ry + cover * 2 * ry;
          const lidLine = (x: number): number => edge + ((x - cx) / rx) * slant + (cover > 0.5 ? 10 : 6) * (1 - ((x - cx) / rx) ** 2);
          const cap = ellipse(cx, cy, rx, ry, 40).map(([x, y]): Pt => [x, Math.min(y, lidLine(x))]);
          g.poly(flat(cap)).fill(lid);
          const chord = Math.sqrt(Math.max(0, 1 - ((edge - cy) / ry) ** 2)) * rx + 5;
          inkStroke(g, [-1, -0.4, 0.4, 1].map((t): Pt => [cx + t * chord, lidLine(cx + t * chord * 0.95)]), 9, INK, 0.6);
        }
      }
      if (kind === 'girl' || kind === 'woman') {
        for (const [a, len] of [[-0.95, 24], [-0.65, 28], [-0.35, 24]] as const) {
          const [bx, by] = [cx + s * Math.cos(a) * rx, cy + Math.sin(a) * ry];
          inkStroke(g, [[bx, by], [bx + s * len * 0.7, by - len * 0.45], [bx + s * len, by - len]], 10, INK, 0.2);
        }
      }
      // Brows do most of the acting.
      const lift = { scared: -26, angry: 26, sad: -4, relieved: -10, tickled: -20, jubilant: -30, calm: 0 }[mood];
      const inner = { scared: -22, angry: 30, sad: -30, relieved: -6, tickled: -4, jubilant: 0, calm: 0 }[mood];
      const by = cy - ry - 20 + lift + (mood === 'jubilant' ? Math.sin(time * 12 + i) * 6 : 0);
      const brow: Pt[] = [[cx - s * 52, by + inner], [cx - s * 8, by - 15 + inner * 0.3], [cx + s * 34, by - 13], [cx + s * 66, by + 12 - inner * 0.35]];
      const browColor = this.look.hair === 'bald' ? 0x7a3b1d : shadeOf(hairColor, 0.62);
      const w = kind === 'man' ? 34 : kind === 'boy' ? 28 : 20;
      inkStroke(g, brow, w + 11, INK, 0.45);
      inkStroke(g, brow, w, browColor, 0.4);
    });
  }

  private drawDrips(state: ReadonlyGameState, time: number): void {
    const p = state.patient;
    const g = this.drips.clear();
    const drop = (x: number, y: number, r: number, color = 0x7fdcff): void => {
      inkShape(g, smooth([[x, y - r * 1.7], [x + r, y + r * 0.2], [x, y + r], [x - r, y + r * 0.2]], true, 5), { fill: color, line: 4 });
      g.ellipse(x - r * 0.35, y, r * 0.2, r * 0.38).fill(0xffffff);
    };
    if (p.fear > 0.55 && state.phase !== 'party') for (let i = 0; i < 4; i++) {
      const phase = (time * 0.45 + i * 0.29) % 1;
      const s = i % 2 ? 1 : -1;
      drop(s * (222 + (i > 1 ? 24 : 0) + phase * 8), 215 + (i > 1 ? 70 : 0) + phase * phase * 170, 13 * Math.min(1, phase * 6));
    }
    if (p.mood === 'sad') for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const phase = (time * 1.3 + i / 7) % 1;
        drop(s * (150 + phase * 250), 330 - Math.sin(phase * Math.PI) * 130 + phase * phase * 330, 11 + (i % 3) * 4);
      }
    }
    if (p.mood === 'angry') for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const puff = (time * 1.6 + i / 3) % 1;
        const size = 22 + puff * 34;
        g.poly(flat(starPoly(s * (322 + puff * 150), 400 - puff * 80 + Math.sin(i * 5) * 16, 8, size, size * 0.72, puff))).fill({ color: 0xffffff, alpha: Math.min(1, (1 - puff) * 3) }).stroke({ color: INK, width: 5, alpha: Math.min(1, (1 - puff) * 3) });
      }
    }
    if (state.time < p.wetUntil) for (let i = 0; i < 9; i++) {
      const phase = (time * (0.6 + (i % 4) * 0.13) + i * 0.37) % 1;
      drop(((i * 97) % 500) - 250, 190 + ((i * 53) % 90) + phase * phase * 520, 10 + (i % 3) * 3, 0x4cc9ff);
    }
  }

  private drawHair(back: Graphics, front: Graphics): void {
    const { hair, hairColor: fill } = this.look;
    const style = { fill, line: 8, shade: true, lit: 0.9 } as const;
    const gloss = mix(fill, 0xffffff, 0.45);
    const flip = (pts: Pt[]): Pt[] => pts.map(([x, y]): Pt => [-x, y]);
    switch (hair) {
      case 'spikes': {
        const pts: Pt[] = [[-286, 330]];
        const tips: Pt[] = [[-350, 190], [-290, 60], [-180, -20], [-40, -54], [120, -40], [250, 30], [345, 150]];
        const dips: Pt[] = [[-262, 190], [-214, 104], [-116, 66], [34, 50], [160, 82], [242, 170]];
        tips.forEach((t, i) => { pts.push(t); if (dips[i]) pts.push(dips[i]!); });
        pts.push([286, 330], [246, 240], [190, 214], [150, 172], [80, 226], [20, 168], [-50, 224], [-110, 172], [-176, 222], [-246, 250]);
        inkShape(front, pts, { ...style, shade: false });
        front.poly(flat([[-250, 118], [-180, 24], [-130, 96], [-40, -6], [10, 82], [-60, 120], [-160, 140]])).fill(gloss);
        front.poly(flat([[286, 330], [345, 150], [242, 170], [250, 30], [206, 120], [214, 214], [246, 240]])).fill(shadeOf(fill));
        break;
      }
      case 'mop':
        inkShape(front, smooth([[-292, 350], [-318, 200], [-220, 60], [-30, 8], [190, 40], [310, 180], [296, 352], [252, 262], [214, 206], [150, 246], [98, 200], [30, 250], [-30, 204], [-96, 254], [-150, 210], [-214, 268], [-252, 268]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-250, 190], [-150, 78], [10, 46]], 26, gloss, 0.1);
        inkStroke(front, [[120, 66], [30, 110], [-10, 190]], 9, INK, 0.1);
        inkStroke(front, [[160, 74], [190, 120], [190, 190]], 9, INK, 0.1);
        inkStroke(front, [[-60, 60], [-130, 120], [-140, 196]], 9, INK, 0.1);
        break;
      case 'curls': {
        const balls: [number, number, number][] = [[-292, 330, 58], [292, 330, 58], [-300, 236, 68], [300, 236, 68], [-246, 140, 76], [246, 140, 76], [-150, 72, 80], [150, 72, 80], [0, 48, 88]];
        for (const [x, y, r] of balls) inkShape(back, ellipse(x, y, r + 8, r + 8), { ...style, line: 9 });
        for (const [x, y, r] of [[-190, 168, 56], [-96, 142, 58], [0, 132, 60], [96, 142, 58], [190, 168, 56]] as const) {
          inkShape(front, ellipse(x, y, r, r * 0.9), style);
          inkStroke(front, [[x - r * 0.4, y + r * 0.1], [x - r * 0.1, y - r * 0.4], [x + r * 0.35, y - r * 0.05], [x + r * 0.02, y + r * 0.28]], 8, shadeOf(fill, 0.6), 0.2);
        }
        break;
      }
      case 'pigtails': {
        const tail: Pt[] = [[250, 260], [350, 200], [430, 290], [440, 430], [384, 560], [352, 440], [300, 350]];
        for (const t of [tail, flip(tail)]) inkShape(back, smooth(t, true, 7), { ...style, lit: 0.84 });
        inkShape(front, smooth([[-284, 340], [-296, 200], [-190, 70], [0, 32], [190, 70], [296, 200], [284, 340], [246, 252], [150, 190], [10, 170], [-20, 128], [-46, 176], [-160, 196], [-246, 252]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-240, 200], [-150, 104], [-50, 74]], 24, gloss, 0.1);
        inkStroke(front, [[-18, 40], [-24, 80], [-20, 128]], 8, INK, 0.2);
        for (const s of [-1, 1]) {
          inkShape(front, ellipse(s * 306, 232, 34, 34), { fill: 0xff3d8b, line: 7, shade: true, lit: 0.78 });
          inkShape(front, ellipse(s * 306, 232, 12, 12), { fill: 0xffffff, line: 4 });
        }
        break;
      }
      case 'bob':
        inkShape(back, symmetric([[90, 14], [286, 90], [366, 300], [378, 520], [318, 660], [222, 620]]), { ...style, line: 9, lit: 0.95 });
        inkShape(front, smooth([[-282, 420], [-304, 210], [-200, 66], [0, 26], [200, 66], [304, 210], [282, 420], [254, 300], [226, 214], [120, 226], [0, 214], [-120, 226], [-226, 214], [-254, 300]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-230, 176], [-120, 116], [40, 108], [190, 142]], 24, gloss, 0.1);
        for (const x of [-130, -44, 50, 140]) inkStroke(front, [[x * 0.8, 130], [x, 180], [x * 1.05, 222]], 7, INK, 0.1);
        break;
      case 'quiff':
        inkShape(front, smooth([[-280, 360], [-300, 220], [-262, 120], [-120, 96], [-190, 20], [-60, -44], [130, -60], [276, 10], [300, 130], [294, 240], [280, 360], [250, 250], [210, 180], [70, 172], [-90, 196], [-226, 196], [-250, 260]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-150, 24], [0, -14], [150, -10], [232, 60]], 26, gloss, 0.1);
        inkStroke(front, [[-116, 98], [40, 70], [170, 90], [236, 150]], 10, INK, 0.1);
        break;
      case 'beehive': {
        inkShape(back, symmetric([[80, 60], [300, 170], [332, 330], [296, 440]]), { ...style, line: 9 });
        inkShape(front, symmetric([[70, -92], [196, -38], [246, 70], [282, 220], [284, 340], [244, 246], [120, 178]]), { ...style, shade: false });
        for (const y of [-26, 44, 116]) inkStroke(front, [[-190 - y * 0.35, y + 26], [-60, y + 2], [70, y + 10], [190 + y * 0.35, y + 22]], 10, INK, 0.1);
        inkStroke(front, [[-160, 26], [-70, -40], [20, -58]], 24, gloss, 0.1);
        inkShape(front, starPoly(178, 128, 5, 44, 20, 0.2), { fill: 0xffd21f, line: 6 });
        break;
      }
      case 'bald':
        for (const s of [-1, 1]) for (const [x, y, r] of [[284, 330, 40], [292, 270, 36]] as const) inkShape(back, ellipse(s * x, y, r, r), style);
        inkStroke(front, [[-110, 150], [-60, 126], [10, 122]], 22, mix(this.look.skin, 0xffffff, 0.7), 0.1);
        inkStroke(front, [[6, 108], [22, 40], [76, 22], [84, 62]], 11, INK, 0.3);
        inkStroke(front, [[-10, 108], [-20, 56], [-62, 46]], 9, INK, 0.3);
        break;
    }
  }
}
