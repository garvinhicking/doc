import { Container, Graphics } from 'pixi.js';
import { type Task } from '../core/salon-wishes';
import { BLUSHES, DYES, GUARD_NAMES, LIPS, SALON_TRAYS, SHADOWS, type SalonTool, choiceOf, trayOf } from '../core/salon-content';
import { BEARD_SHAPES, type View } from '../core/salon-head';
import type { ReadonlySalonState } from '../core/salon';
import type { Wish } from '../core/salon-wishes';
import { button, centre, label, helpButton } from './controls';
import { PLAYER_COLORS } from './gallery';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { LAID_SCALE, type Rect } from './layout';
import { NoteSign, type Sign } from './note-sign';
import { drawJewel, drawPin } from './salon-head';
import { type SalonLayout, choiceCells, choicePanel } from './salon-layout';
import { SHAPE_NAMES, VIEW_NAMES, wishText } from './salon-text';
import { SALON_TOOL_NAMES, SALON_TRAY_NAMES, SalonToolArt, tintOf } from './salon-tools';
import { TRAY_COLORS } from './tools';

const VIEW_COLORS: Record<View, number> = { front: 0xff9ac4, back: 0xffb27a, left: 0x9fd8ff, right: 0xc4f07a };

/** A little head that looks where the button leads. */
export function viewIcon(g: Graphics, view: View): void {
  const hair = 0x7a3b1d;
  const skin = 0xffd9b8;
  const f = view === 'left' ? 1 : -1;
  inkShape(g, ellipse(0, 0, 30, 32), { fill: view === 'back' ? hair : skin, line: 5 });
  if (view === 'front') {
    g.poly(flat(smooth([[-30, -2], [-24, -28], [0, -35], [24, -28], [30, -2], [14, -14], [-14, -14]], true, 4))).fill(hair);
    for (const s of [-1, 1]) g.circle(s * 11, 2, 4.5).fill(INK);
    inkStroke(g, [[-10, 15], [0, 20], [10, 15]], 5, INK, 0.4);
  } else if (view === 'back') {
    inkStroke(g, [[-10, -18], [-4, 4], [-8, 22]], 5, INK, 0.2);
    inkStroke(g, [[10, -18], [6, 4], [9, 22]], 5, INK, 0.2);
  } else {
    g.poly(flat(smooth([[f * 22, -22], [0, -34], [-f * 30, -16], [-f * 32, 12], [-f * 16, 20], [-f * 4, -8]], true, 4))).fill(hair);
    inkShape(g, [[f * 27, -4], [f * 42, 8], [f * 26, 12]], { fill: skin, line: 4 });
    g.circle(f * 16, -3, 4.5).fill(INK);
    inkStroke(g, [[f * 12, 18], [f * 22, 18]], 5, INK, 0.4);
  }
}

function wishIcon(wish: Wish): Container {
  const box = new Container();
  const g = box.addChild(new Graphics());
  const color = wish.type === 'dye' || wish.type === 'streaks' ? DYES[wish.color] : wish.type === 'shadow' ? SHADOWS[wish.color] : wish.type === 'lipstick' ? LIPS[wish.color] : wish.type === 'blush' ? BLUSHES[wish.color] : undefined;
  if (wish.type === 'pins') drawPin(g, wish.pin, 0, 0, wish.pin === 4 ? 0.68 : 0.9);
  else if (wish.type === 'jewel') drawJewel(g, wish, 0, wish.kind === 'ring' ? -6 : 0, 1.2);
  else if (color !== undefined) inkShape(g, smooth([[-22, -6], [-10, -26], [12, -22], [25, -2], [16, 22], [-14, 23]], true, 6), { fill: color, line: 5, shade: true, lit: 0.8 });
  else {
    const tool: SalonTool = wish.type === 'hairdo' ? ({ curl: 'iron', braid: 'braider', dread: 'dreader', knot: 'knotter' } as const)[wish.hairdo]
      : ({ wash: 'spray', short: 'scissors', undercut: 'clipper', bald: 'clipper', beard: 'shaver', mascara: 'mascara', liner: 'liner', rollers: 'roller' } as const)[wish.type as 'wash'];
    const art = new SalonToolArt(tool);
    art.update(0, false);
    art.view.scale.set(0.2);
    art.view.rotation = -0.7;
    art.view.position.set(-20, -20);
    box.addChild(art.view);
  }
  return box;
}

export class SalonHud {
  readonly view = new Container();
  readonly overlay = new Container();
  private readonly work = new Container();
  private readonly party = new Container();
  private readonly corner = new Container();
  private readonly captionBox = new Container();
  private readonly captionText = label('', 27);
  private readonly sign: NoteSign;
  private readonly speakerIcon = new Graphics();
  private readonly choiceBox = new Container();
  private readonly wishBox = new Container();
  private readonly toolLayer = new Container();
  private readonly traySign = new Container();
  private readonly nameTag = new Container();
  private readonly pointer = new Graphics();
  private readonly count = label('', 50, 'Bangers');
  private readonly views = new Map<View, { button: Container; ring: Graphics }>();
  private readonly arrows = new Map<1 | -1, Container>();
  private slots: { tool: SalonTool; art: SalonToolArt; hole: Graphics }[] = [];
  private rows: { done: Graphics; row: Container; bar: Graphics; w: number }[] = [];
  private readonly finish: Container;
  private readonly next: Container;
  private readonly quit: Container;
  private readonly quitText = label('Feierabend', 40, 'Bangers');
  private wishKey = '';
  private choiceKey = '';
  private nameKey = '';
  private slide = 0;
  private pop = 0;
  private bump: number[] = [];
  /** Asks once more before the salon closes. */
  private quitting = false;

  constructor(private layout: SalonLayout, tray: number, private readonly lean = false) {
    const { counter, help, caption, trayPrev, trayNext, tray: shelf } = layout;
    const g = new Graphics();
    const size = counter.h / 88;
    inkShape(g, wonkyBox(counter.x, counter.y, counter.w, counter.h, 20 * size, 3), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.95 });
    const [kx, ky] = centre(counter);
    inkShape(g, smooth([[0, 34], [-36, 0], [-30, -28], [-10, -30], [0, -16], [10, -30], [30, -28], [36, 0]], true, 6).map(([x, y]): Pt => [kx + x * 1.15 * size, ky + y * 1.05 * size]), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.84 });
    this.count.position.set(kx, ky - 3 * size);
    this.count.scale.set(size * 0.92);
    const q = helpButton(help);
    this.corner.addChild(g, this.count, q);

    const box = new Graphics();
    inkShape(box, wonkyBox(-caption.w / 2, -caption.h / 2, caption.w, caption.h, 16, 4), { fill: 0xfff3b0, line: 7 });
    const type = Math.min(layout.compact ? 48 : 31, (27 * caption.w) / 286);
    Object.assign(this.captionText.style, { wordWrap: true, fontSize: type, lineHeight: type * 1.2 });
    const i = this.speakerIcon;
    i.circle(0, 0, 22).fill(0x19d3b0).stroke({ color: INK, width: 5 });
    i.poly([-12, -5, -6, -5, 2, -12, 2, 12, -6, 5, -12, 5]).fill(INK);
    i.moveTo(7, -7).quadraticCurveTo(12, 0, 7, 7).stroke({ color: INK, width: 4, cap: 'round' });
    i.position.set(caption.w / 2 - 14, -caption.h / 2 + 6);
    this.captionBox.position.set(...centre(caption));
    this.sign = new NoteSign(this.captionText, caption);
    this.captionBox.addChild(box, this.sign.view, this.captionText, i);

    for (const { view, rect } of layout.views) {
      const b = button(rect, VIEW_COLORS[view]);
      const ring = new Graphics();
      ring.poly(flat(wonkyBox(-rect.w / 2 + 1, -rect.h / 2, rect.w - 2, rect.h - 6, 24))).stroke({ color: 0xffffff, width: 9 });
      const icon = new Graphics();
      viewIcon(icon, view);
      const k = Math.min(rect.h / 98, rect.w / 139);
      icon.scale.set(0.76 * k);
      icon.position.set(-38 * k, -5);
      const text = label(VIEW_NAMES[view], 24 * k);
      text.anchor.set(0, 0.5);
      text.position.set(-4 * k, -4);
      text.scale.set(Math.min(1, (rect.w / 2 - 10) / text.width));
      b.addChild(ring, icon, text);
      this.views.set(view, { button: b, ring });
    }

    const back = new Graphics();
    inkShape(back, wonkyBox(shelf.x, shelf.y, shelf.w, shelf.h + 240, 34, 4), { fill: 0xb9c5f5, line: 9 });
    inkShape(back, wonkyBox(shelf.x + 16, shelf.y + 14, shelf.w - 32, shelf.h + 230, 24, 3), { fill: 0xe6ecff, line: 4 });
    inkStroke(back, [[shelf.x + 40, shelf.y + 22], [0, shelf.y + 18], [shelf.x + shelf.w - 60, shelf.y + 23]], 7, 0xffffff, 0.2);
    const trayBox = new Container();
    trayBox.addChild(back, this.toolLayer, this.traySign);
    // An empty shelf would only be in the way.
    trayBox.visible = !(lean && layout.slots.length === 0);
    for (const [direction, rect] of [[-1, trayPrev], [1, trayNext]] as const) {
      const b = button(rect, 0xffd21f);
      const arrow = new Graphics();
      inkShape(arrow, ([[-22, -11], [2, -13], [0, -34], [36, -2], [2, 32], [2, 11], [-22, 12]] as Pt[]).map(([x, y]): Pt => [x * direction - 5 * direction, y - 3]), { fill: 0xffffff, line: 6 });
      b.addChild(arrow);
      this.arrows.set(direction, b);
      if (!lean) trayBox.addChild(b);
    }
    this.finish = button(layout.finish, 0x19d3b0);
    this.finish.addChild(Object.assign(label('Fertig!', 54, 'Bangers'), { y: -4 }));
    this.next = button(layout.next, 0x19d3b0);
    this.next.addChild(Object.assign(label('Der Nächste, bitte!', 56, 'Bangers'), { y: -3 }));
    this.quit = button(layout.quit, 0xffd21f);
    this.quit.addChild(Object.assign(this.quitText, { y: -3 }));
    this.party.addChild(this.next, this.quit);
    this.work.addChild(this.wishBox, ...[...this.views.values()].map((v) => v.button), this.finish, this.choiceBox, trayBox);
    this.view.addChild(this.nameTag, this.captionBox, this.work, this.corner, this.party);
    this.overlay.addChild(this.pointer);
    this.showTray(layout, tray, 0);
  }

  get hint(): string {
    return this.captionText.text;
  }

  set readable(on: boolean) {
    this.speakerIcon.visible = on;
  }

  caption(text: string): void {
    if (this.captionText.text === text) return;
    this.captionText.text = text;
    this.sign.fit();
    this.pop = 1;
  }

  /** The picture beside the words. */
  needs(sign: Sign | null): void { this.sign.show(sign); }

  /** Returns true once the player has said twice that it is enough. */
  confirmQuit(): boolean {
    const sure = this.quitting;
    this.quitting = true;
    this.quitText.text = 'Wirklich?';
    return sure;
  }

  showTray(layout: SalonLayout, tray: number, direction: number): void {
    this.layout = layout;
    this.slide = direction;
    for (const c of [...this.toolLayer.removeChildren(), ...this.traySign.removeChildren()]) c.destroy({ children: true });
    const { compact } = layout;
    this.slots = layout.slots.map(({ tool, rect }) => {
      const box = new Container();
      box.position.set(...centre(rect));
      box.scale.set(compact ? Math.min(1.3, rect.w / 146) : Math.min(1, rect.w / 134));
      const hole = new Graphics();
      hole.poly(flat(wonkyBox(-62, -31, 124, 60, 26, 3))).fill(0xa9b5ea).stroke({ color: INK, width: 4 });
      inkStroke(hole, [[0, -25], [0, -3]], 10, INK, 1);
      hole.poly([-17, -7, 17, -7, 0, 15]).fill(INK);
      const art = new SalonToolArt(tool);
      art.update(0, false);
      art.view.scale.set(compact ? 0.44 : 0.37);
      art.view.rotation = -1.24;
      art.view.position.set(-52, compact ? -34 : -26);
      const text = label(SALON_TOOL_NAMES[tool], 23);
      text.scale.set(Math.min(compact ? 1.15 : 1, (rect.w / box.scale.x - 8) / text.width));
      text.position.set(0, compact ? 38 : 45);
      if (this.lean) {
        box.scale.set(LAID_SCALE);
        art.view.position.y += 4;
        text.visible = false;
      }
      box.addChild(hole, art.view, text);
      this.toolLayer.addChild(box);
      return { tool, art, hole };
    });
    if (this.lean) return;
    const g = new Graphics();
    this.traySign.position.set(...centre(layout.sign));
    inkShape(g, wonkyBox(-160, -25, 320, 44, 14, 4), { fill: TRAY_COLORS[tray]!, line: 6 });
    SALON_TRAYS.forEach((_, i) => g.circle(76 + i * 20, -3, i === tray ? 8 : 6).fill(i === tray ? 0xffffff : 0x8a7fc0).stroke({ color: INK, width: 3 }));
    this.traySign.addChild(g, Object.assign(label(SALON_TRAY_NAMES[tray]!, 30, 'Bangers'), { x: -46, y: -4 }));
  }

  private buildWishes(state: ReadonlySalonState): void {
    for (const c of this.wishBox.removeChildren()) c.destroy({ children: true });
    const { wishes: box } = this.layout;
    const n = state.wishes.length;
    const head = this.layout.compact ? 66 : 52;
    const rowH = Math.min(this.layout.compact ? 96 : 78, (box.h - head - 16) / n);
    const h = head + n * rowH + 16;
    const g = new Graphics();
    inkShape(g, [[box.x + 8, box.y + 90], [box.x - 50, box.y + 130], [box.x + 8, box.y + 150]], { fill: 0xffffff, line: 8 });
    inkShape(g, wonkyBox(box.x, box.y, box.w, h, 32, 4), { fill: 0xffffff, line: 8 });
    g.poly([box.x + 14, box.y + 94, box.x - 40, box.y + 129, box.x + 14, box.y + 146]).fill(0xffffff);
    const k = Math.min(1.7, box.w / 286);
    this.wishBox.addChild(g, Object.assign(label('Ich wünsche mir …', 29 * Math.min(k, 1.5), 'Bangers'), { x: box.x + box.w / 2, y: box.y + head / 2 + 5 }));
    this.rows = state.wishes.map(({ wish }, i) => {
      const row = new Container();
      row.position.set(box.x + box.w / 2, box.y + head + (i + 0.5) * rowH);
      const [w, hh] = [box.w - 24, rowH - 8];
      const plate = new Graphics();
      inkShape(plate, wonkyBox(-w / 2, -hh / 2, w, hh, 14, 2), { fill: 0xe6ecff, line: 4 });
      const bar = new Graphics();
      const icon = wishIcon(wish);
      const size = hh / 66;
      icon.scale.set(size);
      icon.position.set(-w / 2 + 38 * size, 0);
      const text = label(wishText(wish), 24 * Math.min(k, 1.6));
      text.anchor.set(0, 0.5);
      text.position.set(-w / 2 + 74 * size, 0);
      const room = w - 118 * size;
      Object.assign(text.style, { wordWrap: true, wordWrapWidth: room, align: 'left', lineHeight: 25 * Math.min(k, 1.6) });
      text.scale.set(Math.min(1, room / text.width, (hh - 10) / text.height));
      const done = new Graphics();
      done.position.set(w / 2 - 24 * size, 0);
      done.scale.set(size);
      inkStroke(done, [[-15, 0], [-4, 14], [18, -18]], 21, INK, 0.7);
      inkStroke(done, [[-14, 0], [-4, 12], [17, -16]], 10, 0x3fdc5a, 0.7);
      row.addChild(plate, bar, icon, text, done);
      this.wishBox.addChild(row);
      return { row, done, bar, w };
    });
    this.bump = state.wishes.map(() => 0);
  }

  cheerWish(wish: number): void {
    this.bump[wish] = 1;
  }

  private buildChoices(tool: SalonTool | null, chosen: number): void {
    for (const c of this.choiceBox.removeChildren()) c.destroy({ children: true });
    const panel = choicePanel(this.layout, tool);
    if (!panel || !tool) return;
    const g = new Graphics();
    inkShape(g, wonkyBox(panel.x, panel.y, panel.w, panel.h, 24, 3), { fill: 0xe6ecff, line: 7, shade: 0xb9c5f5, lit: 0.96 });
    this.choiceBox.addChild(g, Object.assign(label(SALON_TOOL_NAMES[tool], 30, 'Bangers'), { x: panel.x + panel.w / 2, y: panel.y + 30 }));
    choiceCells(this.layout, tool).forEach((rect, i) => {
      const on = i === chosen;
      const c = new Container();
      c.position.set(...centre(rect));
      const p = new Graphics();
      const r = rect.w / 2 - 5;
      inkShape(p, wonkyBox(-r, -r, 2 * r, 2 * r, r * 0.42, 2), { fill: on ? 0xffd21f : 0xffffff, line: on ? 8 : 5 });
      c.addChild(p);
      const k = r / 40;
      const tint = tintOf(tool, i);
      if (tint !== null) inkShape(p, ellipse(0, 0, r * 0.68, r * 0.64), { fill: tint, line: 5, shade: true, lit: 0.8 });
      else if (tool === 'pin') drawPin(p, i, 0, 0, k * 0.9);
      else if (tool === 'ring' || tool === 'stud') drawJewel(p, { kind: tool, style: i }, 0, tool === 'ring' ? -8 * k : 0, k * (tool === 'ring' ? 1 : 1.3));
      else if (tool === 'clipper') {
        // Stubble gets longer from choice to choice.
        for (let j = -2; j <= 2; j++) if (i) inkStroke(p, [[j * 11 * k, 6 * k], [j * 12 * k, (6 - i * 11) * k]], 8 * k, 0x7a3b1d, 0.4);
        inkStroke(p, [[-30 * k, 9 * k], [0, 4 * k], [30 * k, 9 * k]], 9 * k, 0xf6b98a, 0.8);
        c.addChild(Object.assign(label(GUARD_NAMES[i]!, 19 * k), { y: 24 * k }));
      } else if (tool === 'stencil') {
        const text = label(SHAPE_NAMES[BEARD_SHAPES[i]!], 17 * k);
        text.scale.set(Math.min(1, (2 * r - 10) / text.width));
        const shape = BEARD_SHAPES[i]!;
        inkShape(p, smooth([[-24, -28], [0, -34], [24, -28], [25, -4], [0, 15], [-25, -4]], true, 6).map(([x, y]): Pt => [x * k, y * k]), { fill: 0xffd9b8, line: 4 });
        if (shape === 'mustache' || shape === 'musketeer') for (const s of [-1, 1]) inkStroke(p, [[0, -13 * k], [s * 8 * k, -16 * k], [s * 17 * k, -10 * k]], 9 * k, INK, 0.3);
        if (shape === 'goatee' || shape === 'musketeer') inkShape(p, [[-7 * k, 0], [7 * k, 0], [0, 18 * k]], { fill: INK, line: 1 });
        if (shape === 'sideburns') for (const s of [-1, 1]) inkStroke(p, [[s * 22 * k, -26 * k], [s * 22 * k, -12 * k], [s * 17 * k, -3 * k]], 10 * k, INK, 0.6);
        inkStroke(p, [[-6 * k, -6 * k], [0, -4 * k], [6 * k, -6 * k]], 4 * k, 0xb81d55, 0.4);
        c.addChild(Object.assign(text, { y: 27 * k }));
      }
      this.choiceBox.addChild(c);
    });
  }

  update(state: ReadonlySalonState, time: number, dt: number, task: Task | null): void {
    const style = state.phase === 'style';
    const { active } = state.tool;
    this.work.visible = style;
    this.party.visible = state.phase === 'party' && state.time > state.partyAt + 1.6;
    if (style) { this.quitting = false; this.quitText.text = 'Feierabend'; }
    this.count.text = String(state.wishes.filter((w) => w.progress < 1).length);
    this.pop *= Math.exp(-dt * 8);
    this.captionBox.scale.set(1 + this.pop * 0.12);
    this.captionBox.rotation = -0.02 + this.pop * 0.05;
    const wishKey = `${state.customer}|${state.wishes.length}`;
    if (wishKey !== this.wishKey) { this.wishKey = wishKey; this.buildWishes(state); }
    this.rows.forEach(({ row, done, bar, w }, i) => {
      const { progress } = state.wishes[i]!;
      done.visible = progress >= 1;
      this.bump[i]! *= Math.exp(-dt * 5);
      row.scale.set(1 + this.bump[i]! * 0.16);
      bar.clear();
      if (progress > 0) bar.roundRect(-w / 2 + 7, 14, (w - 14) * progress, 9, 4).fill(progress >= 1 ? 0x3fdc5a : 0xffd21f);
    });
    const chosen = active ? choiceOf(state.choices, active) : 0;
    const choiceKey = `${active}|${chosen}`;
    if (choiceKey !== this.choiceKey) { this.choiceKey = choiceKey; this.buildChoices(active, chosen); }
    for (const [view, { ring, button: b }] of this.views) {
      ring.visible = view === state.view;
      b.scale.set(view === state.view ? 1.03 : 1);
      b.rotation = view === state.view ? -0.02 : 0;
    }
    for (const { tool, art, hole } of this.slots) {
      art.choose(choiceOf(state.choices, tool));
      art.view.visible = tool !== active;
      hole.visible = tool === active;
    }
    this.slide *= Math.exp(-dt * 11);
    this.toolLayer.position.x = this.slide * 260;
    this.toolLayer.alpha = 1 - Math.abs(this.slide) * 0.8;
    const ready = style && state.wishes.every((entry) => entry.progress >= 1);
    this.finish.scale.set(ready ? 1 + Math.sin(time * 6) * 0.045 : 1);
    this.finish.alpha = 1;
    this.next.scale.set(1 + Math.sin(time * 5) * 0.035);
    this.updateName(state);
    this.updatePointer(state, time, task);
  }

  private updateName(state: ReadonlySalonState): void {
    const name = state.players[state.player] ?? '';
    this.nameTag.visible = name !== '' && !state.announcing;
    const key = `${state.player}|${name}`;
    if (key === this.nameKey || !name) return;
    this.nameKey = key;
    for (const c of this.nameTag.removeChildren()) c.destroy({ children: true });
    const { name: rect } = this.layout;
    const g = new Graphics();
    inkShape(g, wonkyBox(-rect.w / 2, -rect.h / 2, rect.w, rect.h, 14, 3), { fill: 0xffffff, line: 6 });
    inkShape(g, wonkyBox(-rect.w / 2 + 9, -rect.h / 2 + 8, rect.w - 18, rect.h - 16, 10, 3), { fill: PLAYER_COLORS[state.player]!, line: 0 });
    const text = label(name, 40, 'Bangers', 0xffffff);
    text.scale.set(Math.min(1, (rect.w - 44) / text.width));
    text.y = -4;
    this.nameTag.position.set(...centre(rect));
    this.nameTag.addChild(g, text);
  }

  /** Marks the next thing to touch, and the place on the head. */
  private updatePointer(state: ReadonlySalonState, time: number, task: Task | null): void {
    const g = this.pointer.clear();
    if (state.phase !== 'style' || state.announcing || state.time >= state.helpUntil) return;
    const spots: [Pt, number][] = [];
    const add = (r: Rect | undefined, size = 0): void => { if (r) spots.push([centre(r), size || Math.min(74, Math.min(r.w, r.h) / 2)]); };
    const { layout } = this;
    if (!task) add(layout.finish);
    else {
      const { active } = state.tool;
      if (active !== task.tool) {
        const tray = trayOf(task.tool);
        const slot = layout.slots.find((s) => s.tool === task.tool);
        if (slot || this.lean) add(slot?.rect);
        else add((tray - state.tray + SALON_TRAYS.length) % SALON_TRAYS.length <= 2 ? layout.trayNext : layout.trayPrev);
      } else if (task.choice !== null && choiceOf(state.choices, task.tool) !== task.choice) add(choiceCells(layout, task.tool)[task.choice]);
      if (task.view !== state.view) add(layout.views.find((v) => v.view === task.view)?.rect);
      else spots.push([[task.at.x, task.at.y], 48]);
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 9);
    for (const [[x, y], r] of spots) {
      const size = r + pulse * 14;
      const star = flat(starPoly(x, y, 14, size + 20, size + 4, time * 0.8));
      g.poly(star).stroke({ color: INK, width: 15 });
      g.poly(star).stroke({ color: pulse > 0.5 ? 0xffffff : 0xffd21f, width: 8 });
      const ay = y - r - 38 - pulse * 22;
      if (y > 200) inkShape(g, [[x - 13, ay - 48], [x + 13, ay - 48], [x + 13, ay - 14], [x + 34, ay - 14], [x, ay + 24], [x - 34, ay - 14], [x - 13, ay - 14]], { fill: 0xff3d8b, line: 7 });
    }
  }
}
