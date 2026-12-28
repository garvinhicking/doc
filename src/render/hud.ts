import { toScenePoint } from '../core/geometry';
import { germAt } from '../core/surprises';
import { GREETING_SPOTS } from '../core/greetings';
import { Container, Graphics, type Text } from 'pixi.js';
import { type Order, TRAYS, type ToolId } from '../core/content';
import { type ReadonlyGameState, isAwayFromTray, remainingTeeth, atGlass } from '../core/game';
import { button, centre, label, helpButton, hit } from './controls';
import type { Camera } from './camera';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { PLAYER_COLORS } from './gallery';
import { LAID_SCALE, type Layout, type Rect } from './layout';
import { NoteSign, type Sign } from './note-sign';
import { type Offset, type Panel, movable } from './panels';
import type { Rail } from './rail';
import { TOOL_NAMES, TRAY_COLORS, TRAY_NAMES, ToolArt } from './tools';

export const ORDER_LABELS: Record<Order, string> = {
  aah: 'Aaah machen!', mouthClose: 'Mund zu', tongueIn: 'Zunge rein', tongueOut: 'Zunge raus',
  swallow: 'Schlucken', eyesClose: 'Augen zu', calm: 'Alles ist gut',
};
const ORDER_COLORS: Record<Order, number> = {
  aah: 0xffd21f, mouthClose: 0xff9ac4, tongueIn: 0x8be9d6, tongueOut: 0xffb27a, swallow: 0x9fd8ff, eyesClose: 0xcdb5ff, calm: 0xc4f07a,
};


/** Little mouth faces that show the action without reading. */
export function orderIcon(g: Graphics, order: Order): void {
  const arrow = (x: number, y: number, dir: 1 | -1): void => {
    inkShape(g, [[x - 5, y - 13 * dir], [x + 5, y - 13 * dir], [x + 5, y], [x + 13, y], [x, y + 15 * dir], [x - 13, y], [x - 5, y]], { fill: 0xffffff, line: 4 });
  };
  switch (order) {
    case 'aah':
      inkShape(g, ellipse(0, 0, 40, 32), { fill: 0xe8174f, line: 5 });
      g.poly(flat(ellipse(0, 1, 31, 23))).fill(0x3a0626);
      g.poly(flat(smooth([[-24, -10], [0, -15], [24, -10], [20, -21], [0, -26], [-20, -21]], true, 4))).fill(0xffffff);
      g.poly(flat(ellipse(0, 15, 17, 9))).fill(0xff5f8a);
      break;
    case 'mouthClose':
      inkShape(g, smooth([[-36, 0], [-14, -15], [0, -9], [14, -15], [36, 0], [0, 19]], true, 6), { fill: 0xe8174f, line: 5 });
      inkStroke(g, [[-33, 0], [0, 5], [33, 0]], 6);
      break;
    // The mouth from the side, so it is not taken for the wide open one.
    case 'tongueIn': case 'tongueOut': {
      const out = order === 'tongueOut';
      const at = (points: readonly Pt[]): Pt[] => points.map(([x, y]): Pt => [x * 0.86 - (out ? 9 : 7), y * 0.74]);
      // Nose, lips and chin; the cheek is cut round.
      inkShape(g, at([...smooth([[4, 41], [-22, 40], [-38, 22], [-41, 0], [-37, -24], [-20, -40], [-2, -40]], false, 5), [4, -27], [23, -15], [18, -7], [7, -6]]), { fill: 0xffc9a3, line: 5, shade: true, lit: 0.93 });
      inkShape(g, at([[-22, 7], [8, -4], [17, 0], [13, 18], [7, 27], [4, 41], [-6, 38], [-10, 20]]), { fill: 0xffc9a3, line: 0 });
      g.poly(flat(at([[-22, 8], [14, -2], [11, 19]]))).fill(0x3a0626).stroke({ color: INK, width: 3 });
      inkStroke(g, at([[2, -4], [11, -5], [17, 0]]), 8, 0xe8174f, 0.5);
      inkStroke(g, at([[1, 21], [9, 23], [14, 18]]), 8, 0xe8174f, 0.5);
      if (out) {
        inkShape(g, at(smooth([[-10, 6], [14, 3], [40, 5], [58, 20], [50, 34], [30, 23], [8, 15], [-10, 12]], true, 6)), { fill: 0xff4f7e, line: 5 });
        inkStroke(g, at([[2, 9], [24, 12], [46, 23]]), 4, 0xb81d55);
      } else {
        g.poly(flat(at(ellipse(-3, 12, 11, 5)))).fill(0xff5f8a);
        inkShape(g, at([[25, 8], [42, -10], [42, 1], [62, 1], [62, 15], [42, 15], [42, 26]]), { fill: 0xffffff, line: 4 });
      }
      break;
    }
    case 'swallow':
      inkShape(g, smooth([[-10, -26], [8, -5], [2, 15], [-22, 15], [-28, -5]], true, 6), { fill: 0x39b6ff, line: 5 });
      g.ellipse(-17, -1, 4, 8).fill(0xffffff);
      arrow(26, 0, 1);
      break;
    case 'eyesClose':
      for (const s of [-1, 1]) {
        inkStroke(g, [[s * 22 - 16, -4], [s * 22, 8], [s * 22 + 16, -4]], 9, INK, 0.5);
        for (const d of [-11, 0, 11]) inkStroke(g, [[s * 22 + d, 4], [s * 22 + d * 1.5, 18]], 6, INK, 0.3);
      }
      break;
    case 'calm':
      inkShape(g, smooth([[0, 26], [-31, -2], [-24, -23], [-7, -22], [0, -9], [7, -22], [24, -23], [31, -2]], true, 6), { fill: 0xff3d6e, line: 5, shade: true, lit: 0.78 });
      break;
  }
}

export class Hud {
  readonly view = new Container();
  readonly overlay = new Container();
  private readonly bubble = new Container();
  private readonly orders = new Map<Order, Container>();
  private slots: { tool: ToolId; art: ToolArt; hole: Graphics }[] = [];
  private readonly pinned: { tool: ToolId; art: ToolArt; hole: Graphics }[] = [];
  private readonly side = new Container();
  /** Counter and help stay on top of all panels, like the buttons beside them. */
  private readonly corner = new Container();
  /** The tooth with the number; a tap unfolds the list. */
  readonly counter = new Container();
  private readonly tray = new Container();
  private readonly toolLayer = new Container();
  /** Shows how far the shelf is scrolled. */
  private readonly knob = new Graphics();
  private readonly traySign = new Container();
  private signKey = '';
  private signPop = 0;
  private traySlide = 0;
  private readonly arrows = new Map<1 | -1, Container>();
  private readonly arrowPress = new Map<1 | -1, number>();
  private readonly captionBox = new Container();
  private readonly captionText = label('', 27);
  private sign!: NoteSign;
  private readonly count = label('', 50, 'Bangers');
  private readonly pins = new Container();
  /** The box whose background was tapped last shows its grip. */
  shownGrip: Panel | null = null;
  private readonly grips = new Map<Panel, Graphics>();
  /** Above all panels, so no button hides them. */
  private readonly gripLayer = new Container();
  /** 1 right after the lamps have moved: the columns slide in. */
  entrance = 0;
  private readonly next = new Container();
  private readonly wall = new Container();
  private readonly nameTag = new Container();
  private nameKey = '';
  private readonly pointer = new Graphics();
  private readonly gauge = new Graphics();
  private readonly percent = label('', 30, 'Bangers');
  private eyesLabel: Text | null = null;
  private countBump = 0;
  private countSize = 1;
  private shown = -1;
  private captionPop = 0;
  private readonly speakerIcon = new Graphics();

  constructor(private layout: Layout, tray: number, private readonly lean = false) {
    this.buildBubble();
    this.buildSide();
    this.buildPins();
    this.buildTray();
    if (!layout.rail) this.fillTray(tray);
    const next = button(layout.next, 0x19d3b0);
    next.addChild(Object.assign(label('Der Nächste, bitte!', 56, 'Bangers'), { y: -3 }));
    this.next.addChild(next);
    const wall = button(layout.wall, 0xffd21f);
    const picture = new Graphics();
    inkShape(picture, wonkyBox(-108, -36, 58, 66, 5, 3), { fill: 0xffffff, line: 5 });
    picture.rect(-100, -28, 42, 36).fill(0x57b8ff).circle(-79, -10, 13).fill(0xffc08a).circle(-84, -13, 2.5).circle(-74, -13, 2.5).fill(INK);
    wall.addChild(picture, Object.assign(label('Praxis-\nWand', 36, 'Bangers'), { x: 40, y: -3 }));
    this.wall.addChild(wall);
    // What lies on top is also hit first.
    this.view.addChild(this.nameTag, this.side, this.bubble, this.pins, this.tray, this.corner, this.gripLayer, this.next, this.wall);
    this.buildGrips();
    this.overlay.addChild(this.gauge, this.percent, this.pointer);
  }

  /** Small grips at the upper left corner of every panel. */
  private buildGrips(): void {
    for (const { panel, r } of this.layout.handles) {
      const g = new Graphics();
      inkShape(g, wonkyBox(-r, -r * 0.8, r * 2, r * 1.6, r * 0.45, 2), { fill: 0xffffff, line: Math.max(5, r * 0.14) });
      for (const row of [-1, 1]) for (const col of [-1, 0, 1]) g.circle(col * r * 0.5, row * r * 0.3, r * 0.13).fill(INK);
      this.gripLayer.addChild(g);
      this.grips.set(panel, g);
    }
  }

  private panel(panel: Panel): Container {
    return { tools: this.tray, orders: this.bubble, note: this.captionBox, pins: this.pins }[panel];
  }

  /** What the note says right now. */
  get hint(): string {
    return this.captionText.text;
  }

  /** Shows that the note can be read aloud. */
  set readable(on: boolean) {
    this.speakerIcon.visible = on;
  }

  caption(text: string): void {
    if (this.captionText.text === text) return;
    this.captionText.text = text;
    this.sign.fit();
    this.captionPop = 1;
  }

  /** The picture beside the words. */
  needs(sign: Sign | null): void { this.sign.show(sign); }

  press(order: Order): void {
    hit(this.orders.get(order)!);
  }

  private buildBubble(): void {
    const { bubble, orders } = this.layout;
    const g = new Graphics();
    const y = bubble.y + 250;
    // Beside the shelf there is no room for the tip of the bubble.
    const tip = !this.layout.rail && bubble.x > 250;
    if (tip) inkShape(g, [[bubble.x + 8, y - 30], [bubble.x - 58, y + 8], [bubble.x + 8, y + 34]], { fill: 0xffffff, line: 8 });
    inkShape(g, wonkyBox(bubble.x, bubble.y, bubble.w, bubble.h, 38, 4), { fill: 0xffffff, line: 8 });
    if (tip) g.poly([bubble.x + 14, y - 26, bubble.x - 48, y + 7, bubble.x + 14, y + 30]).fill(0xffffff);
    this.bubble.addChild(g);
    for (const { order, rect } of orders) {
      const b = button(rect, ORDER_COLORS[order]);
      const icon = new Graphics();
      const wide = order === 'aah';
      const grow = Math.min(rect.w / (wide ? 268 : 130), rect.h / 104);
      const named = !this.layout.compact || (rect.h > 150 && rect.w > 140);
      icon.position.set((wide ? -90 : 0) * grow, wide ? -4 : named ? -18 * grow : -4);
      icon.scale.set((wide ? 0.88 : 0.9) * grow * (named || wide ? 1 : 1.35));
      orderIcon(icon, order);
      const text = label(ORDER_LABELS[order], wide ? 32 : 20, wide ? 'Bangers' : 'Baloo 2');
      text.position.set((wide ? 38 : 0) * grow, wide ? -4 : 26 * grow);
      text.scale.set(Math.min(grow * (wide || grow < 1.3 ? 1 : 1.2), (rect.w - 14) / text.width));
      text.visible = wide || named;
      if (order === 'eyesClose') this.eyesLabel = text;
      b.addChild(icon, text);
      this.orders.set(order, b);
      this.bubble.addChild(b);
    }
  }

  private buildSide(): void {
    const { counter, help, caption } = this.layout;
    const g = new Graphics();
    const size = counter.h / 88;
    const [kx, ky] = centre(counter);
    inkShape(g, wonkyBox(counter.x, counter.y, counter.w, counter.h, 20 * size, 3), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.95 });
    const tooth = smooth([[-30, -34], [0, -26], [30, -34], [38, -6], [24, 16], [18, 40], [6, 34], [0, 14], [-6, 34], [-18, 40], [-24, 16], [-38, -6]], true, 5)
      .map(([x, y]): Pt => [kx + x * 1.12 * size, ky + y * 0.98 * size]);
    inkShape(g, tooth, { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.84 });
    // The number is written on the tooth.
    this.countSize = size;
    this.count.position.set(kx, ky - 6 * size);
    const q = helpButton(help);
    this.counter.pivot.set(kx, ky);
    this.counter.position.set(kx, ky);
    this.counter.addChild(g, this.count);
    this.corner.addChild(this.counter, q);

    const box = new Graphics();
    const [cx, cy] = centre(caption);
    inkShape(box, wonkyBox(-caption.w / 2, -caption.h / 2, caption.w, caption.h, 16, 4), { fill: 0xfff3b0, line: 7 });
    this.captionText.style.wordWrap = true;
    const type = Math.min(this.layout.compact ? 48 : 31, (27 * caption.w) / 286);
    this.captionText.style.fontSize = type;
    this.captionText.style.lineHeight = type * 1.2;
    this.captionBox.position.set(cx, cy);
    this.sign = new NoteSign(this.captionText, caption);
    this.captionBox.addChild(box, this.sign.view, this.captionText, this.speakerIcon);
    const i = this.speakerIcon.clear();
    i.circle(0, 0, 22).fill(0x19d3b0).stroke({ color: INK, width: 5 });
    i.poly([-12, -5, -6, -5, 2, -12, 2, 12, -6, 5, -12, 5]).fill(INK);
    i.moveTo(7, -7).quadraticCurveTo(12, 0, 7, 7).stroke({ color: INK, width: 4, cap: 'round' });
    i.position.set(caption.w / 2 - 14, -caption.h / 2 + 6);
    this.side.addChild(this.captionBox);
  }

  /** Phones: a shelf with all trays below each other. */
  private buildRail(rail: Rail): void {
    const { view } = rail;
    const g = new Graphics();
    inkShape(g, wonkyBox(view.x - 6, view.y - 6, view.w + 12, view.h + 12, 26, 3), { fill: 0xe6ecff, line: 8, shade: 0xb9c5f5, lit: 0.96 });
    const mask = new Graphics().rect(view.x, view.y, view.w, view.h).fill(0xffffff);
    this.toolLayer.mask = mask;
    this.tray.addChild(g, mask, this.toolLayer, this.knob, this.traySign);
    for (const { tray, rect } of rail.heads) {
      const head = new Graphics();
      inkShape(head, wonkyBox(rect.x, rect.y + 4, rect.w, rect.h - 12, 14, 3), { fill: TRAY_COLORS[tray]!, line: 6 });
      const text = label(TRAY_NAMES[tray]!, 42, 'Bangers');
      text.scale.set(Math.min(1, (rect.w - 24) / text.width));
      text.position.set(rect.x + rect.w / 2, rect.y + rect.h / 2 - 4);
      this.toolLayer.addChild(head, text);
    }
    this.slots = [...this.pinned, ...rail.items.map(({ tool, rect }) => ({ tool, ...this.placeTool(this.toolLayer, tool, rect) }))];
  }

  /** Where the tool is on the shelf: -1 further down, 1 further up, 0 in view. */
  wayTo(tool: ToolId): -1 | 0 | 1 {
    const { rail, slots, pins } = this.layout;
    if (!rail || [...slots, ...pins].some((s) => s.tool === tool)) return 0;
    const middle = rail.scroll + rail.view.h / 2;
    const away = rail.items.filter((i) => i.tool === tool).map((i) => i.rect.y + i.rect.h / 2 - middle).sort((a, b) => Math.abs(a) - Math.abs(b));
    return (away[0] ?? 0) > 0 ? -1 : 1;
  }

  private buildTray(): void {
    const { tray, trayPrev, trayNext, rail } = this.layout;
    if (rail) return this.buildRail(rail);
    // At its usual place it runs on below the edge of the screen.
    const deep = this.layout.loose ? 0 : 240;
    const g = new Graphics();
    inkShape(g, wonkyBox(tray.x, tray.y, tray.w, tray.h + deep, 34, 4), { fill: 0xb9c5f5, line: 9 });
    inkShape(g, wonkyBox(tray.x + 16, tray.y + 14, tray.w - 32, tray.h + deep - (deep ? 10 : 28), 24, 3), { fill: 0xe6ecff, line: 4 });
    inkStroke(g, [[tray.x + 40, tray.y + 22], [0, tray.y + 18], [tray.x + tray.w - 60, tray.y + 23]], 7, 0xffffff, 0.2);
    this.tray.addChild(g, this.toolLayer, this.traySign);
    for (const [direction, rect] of [[-1, trayPrev], [1, trayNext]] as const) {
      const b = button(rect, 0xffd21f);
      const arrow = new Graphics();
      inkShape(arrow, ([[-22, -11], [2, -13], [0, -34], [36, -2], [2, 32], [2, 11], [-22, 12]] as Pt[]).map(([x, y]): Pt => [x * direction - 5 * direction, y - 3]), { fill: 0xffffff, line: 6 });
      b.addChild(arrow);
      this.arrows.set(direction, b);
      if (!this.lean) this.tray.addChild(b);
    }
  }

  /** Lays out the tools of a tray; `direction` lets them slide in from that side. */
  showTray(layout: Layout, tray: number, direction: 1 | -1): void {
    this.layout = layout;
    this.traySlide = direction;
    this.arrowPress.set(direction, 1);
    this.fillTray(tray);
  }

  /** Shows the name of the tray, or a place to put a tool from another tray. */
  private updateSign(state: ReadonlyGameState): void {
    if (this.lean) return;
    const { rail, slots, pins } = this.layout;
    const { active } = state.tool;
    const away = (rail ? active !== null && ![...slots, ...pins].some((s) => s.tool === active) : isAwayFromTray(state)) ? active : null;
    const key = `${rail ? 0 : state.tray}|${away}`;
    if (key === this.signKey) return;
    this.signKey = key;
    this.signPop = 1;
    for (const c of this.traySign.removeChildren()) c.destroy({ children: true });
    const { sign } = this.layout;
    this.traySign.position.set(...centre(sign));
    const g = new Graphics();
    if (away) {
      g.poly(flat(wonkyBox(-sign.w / 2 + 4, -sign.h / 2 + 7, sign.w - 4, sign.h - 6, 20, 4))).fill(INK);
      inkShape(g, wonkyBox(-sign.w / 2, -sign.h / 2, sign.w - 4, sign.h - 8, 20, 4), { fill: 0xffffff, line: 7 });
      inkShape(g, [[-146, -19], [-130, -19], [-130, -4], [-116, -4], [-138, 20], [-160, -4], [-146, -4]], { fill: 0xff3d8b, line: 5 });
      const text = label(`${TOOL_NAMES[away]} ablegen`, 34, 'Bangers');
      text.scale.set(Math.min(1, 250 / text.width));
      this.traySign.addChild(g, Object.assign(text, { x: 22, y: -4 }));
      if (rail) {
        // Narrow and tall: the words need the whole width.
        text.text = 'Ablegen';
        text.scale.set(Math.min(1.5, (sign.w - 30) / text.width));
        text.x = 0;
        inkShape(g.clear(), wonkyBox(-sign.w / 2, -sign.h / 2, sign.w - 4, sign.h - 8, 20, 4), { fill: 0xff9ac4, line: 8 });
      }
      return;
    }
    if (rail) return;
    const { tray } = state;
    inkShape(g, wonkyBox(-146, -25, 292, 44, 14, 4), { fill: TRAY_COLORS[tray]!, line: 6 });
    TRAYS.forEach((_, i) => g.circle(58 + i * 20, -3, i === tray ? 8 : 6).fill(i === tray ? 0xffffff : 0x8a7fc0).stroke({ color: INK, width: 3 }));
    this.traySign.addChild(g, Object.assign(label(TRAY_NAMES[tray]!, 30, 'Bangers'), { x: -44, y: -4 }));
  }

  private fillTray(tray: number): void {
    const { layout } = this;
    for (const c of this.toolLayer.removeChildren()) c.destroy({ children: true });
    this.slots = [...this.pinned, ...layout.slots.map(({ tool, rect }) => ({ tool, ...this.placeTool(this.toolLayer, tool, rect) }))];
  }

  /** The rack beside the face with the tools that are always needed. */
  private buildPins(): void {
    const { pins } = this.layout;
    if (!pins.length) return;
    const g = new Graphics();
    this.pins.addChild(g);
    for (const { tool, rect } of pins) {
      inkShape(g, wonkyBox(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 22, 3), { fill: 0xe6ecff, line: 7, shade: 0xb9c5f5, lit: 0.94 });
      this.pinned.push({ tool, ...this.placeTool(this.pins, tool, rect) });
    }
  }

  private placeTool(layer: Container, tool: ToolId, rect: Rect): { art: ToolArt; hole: Graphics } {
    const { compact } = this.layout;
    const box = new Container();
    box.position.set(...centre(rect));
    const grow = Math.min(rect.w / 138, rect.h / 134);
    const onTray = layer === this.toolLayer;
    box.scale.set(onTray ? (compact ? Math.min(1.3, rect.w / 146) : 1) : this.layout.rail ? grow * 0.88 : grow);
    const hole = new Graphics();
    hole.poly(flat(wonkyBox(-62, -31, 124, 60, 26, 3))).fill(0xa9b5ea).stroke({ color: INK, width: 4 });
    inkStroke(hole, [[0, -25], [0, -3]], 10, INK, 1);
    hole.poly([-17, -7, 17, -7, 0, 15]).fill(INK);
    hole.visible = false;
    const art = new ToolArt(tool);
    art.view.scale.set(compact ? 0.48 : 0.42);
    art.view.rotation = -1.18;
    art.view.position.set(-58, -24);
    const text = label(TOOL_NAMES[tool], 23);
    text.scale.set(Math.min(1, (rect.w / box.scale.x - (this.layout.rail ? 28 : 12)) / text.width));
    text.position.set(0, 45);
    if (this.lean) {
      if (onTray) box.scale.set(this.layout.rail ? Math.min(1.35, rect.w / 170) : LAID_SCALE);
      else art.view.scale.set(compact ? 0.44 : 0.38);
      art.view.position.y += onTray && !this.layout.rail ? -4 : 8;
      text.visible = false;
    } else     if (onTray && this.layout.rail) {
      box.scale.set(Math.min(1.5, rect.w / 134));
      box.position.y -= 20;
      text.scale.set(Math.min(1.5, (rect.w - 10) / box.scale.x / text.width));
      text.position.y = 56;
    } else if (onTray && compact) {
      // Down where the home bar floats there is room for names, but not for fingers.
      text.scale.set(Math.min(1.25, (rect.w / box.scale.x - 12) / text.width));
      text.position.y = 82;
    } else text.visible = !compact || grow > 1.25;
    box.addChild(hole, art.view, text);
    layer.addChild(box);
    return { art, hole };
  }

  update(state: ReadonlyGameState, time: number, dt: number, target: Pt | null, progress: number | null, camera: Camera, carried: { panel: Panel; by: Offset } | null = null): void {
    const treat = state.phase === 'treat';
    const party = state.phase === 'party';
    const left = remainingTeeth(state);
    // While a lamp is out, light comes first.
    // A little game has the screen for itself.
    const playing = atGlass(state);
    this.counter.visible = !playing;
    this.bubble.visible = treat && this.layout.lit && !playing;
    this.side.visible = this.corner.visible = state.phase !== 'title';
    // An empty shelf would only be in the way.
    this.tray.visible = !party && !playing && !(this.lean && this.layout.slots.length === 0);
    this.knob.visible = !this.lean;
    this.next.visible = party && state.canContinue;
    this.wall.visible = this.next.visible && state.practice === 'none';
    this.updateName(state);
    if (this.next.visible) this.next.children[0]!.scale.set(1 + Math.sin(time * 5) * 0.035);

    const eyes = state.patient.eyesResting ? 'Augen auf' : 'Augen zu';
    if (this.eyesLabel && this.eyesLabel.text !== eyes) this.eyesLabel.text = eyes;
    if (this.shown !== left) {
      this.shown = left;
      this.count.text = String(left);
      this.countBump = 1;
    }
    this.countBump *= Math.exp(-dt * 6);
    this.count.scale.set((1 + this.countBump * 0.6) * this.countSize);
    this.captionPop *= Math.exp(-dt * 8);
    this.captionBox.scale.set(1 + this.captionPop * 0.12);
    this.captionBox.rotation = -0.02 + this.captionPop * 0.05;

    for (const { tool, art, hole } of this.slots) {
      const taken = state.tool.active === tool || (tool === 'suction' && state.hook !== null);
      art.view.visible = !taken;
      hole.visible = taken;
    }
    this.traySlide *= Math.exp(-dt * 11);
    const { rail } = this.layout;
    if (rail) {
      const { view, scroll, max } = rail;
      this.toolLayer.position.y = view.y - scroll;
      const h = (view.h - 16) * (view.h / (view.h + max));
      this.knob.clear().roundRect(view.x + view.w - 14, view.y + 8 + (view.h - 16 - h) * (scroll / Math.max(1, max)), 9, h, 4).fill({ color: INK, alpha: 0.55 });
    } else this.toolLayer.position.x = this.traySlide * 260;
    this.entrance *= Math.exp(-dt * 7);
    this.corner.position.x = this.side.position.x = this.pins.position.x = this.nameTag.pivot.x = -this.entrance * 260;
    this.nameTag.pivot.x *= -1;
    this.bubble.position.x = this.entrance * 260;
    this.tray.position.x = rail ? this.entrance * 260 : 0;
    this.captionBox.position.set(...centre(this.layout.caption));
    for (const panel of ['orders', 'pins', 'tools'] as const) this.panel(panel).position.y = 0;
    const loose = movable(state.phase, this.layout.lit);
    for (const { panel, x, y, covered } of this.layout.handles) {
      const grip = this.grips.get(panel)!;
      const by = carried?.panel === panel ? carried.by : { x: 0, y: 0 };
      grip.position.set(x + by.x + (panel === 'note' ? this.side : this.panel(panel)).position.x, y + by.y);
      grip.visible = (panel === this.shownGrip || carried?.panel === panel) && !playing && loose.includes(panel) && !covered && !state.announcing;
      grip.tint = carried?.panel === panel ? 0xffd21f : 0xffffff;
    }
    if (carried) {
      const { position } = this.panel(carried.panel);
      position.set(position.x + carried.by.x, position.y + carried.by.y);
    }
    this.pins.visible = treat && !playing;
    this.toolLayer.alpha = 1 - Math.abs(this.traySlide) * 0.8;
    this.updateSign(state);
    this.signPop *= Math.exp(-dt * 8);
    this.traySign.scale.set(1 + this.signPop * 0.18);
    this.traySign.rotation = this.traySlide * 0.12;
    // The sign makes room for the bib during preparation.
    this.traySign.visible = treat;
    for (const [direction, b] of this.arrows) {
      const v = (this.arrowPress.get(direction) ?? 0) * Math.exp(-dt * 9);
      this.arrowPress.set(direction, v);
      b.scale.set(1 - v * 0.15);
    }
    this.updateGauge(target, progress);
    this.updatePointer(state, time, camera);
  }

  private updateName(state: ReadonlyGameState): void {
    this.nameTag.visible = state.players.length > 0 && !state.announcing;
    const name = state.players[state.player] ?? '';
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
    this.nameTag.position.set(...centre(rect));
    text.y = -4;
    this.nameTag.addChild(g, text);
  }

  private updateGauge(target: Pt | null, progress: number | null): void {
    const g = this.gauge.clear();
    this.percent.visible = progress !== null && target !== null;
    if (progress === null || !target) return;
    // Sits beside the tooth, away from the hand coming from the lower right.
    const [x, y] = [target[0] - 98, target[1] - 62];
    g.circle(x, y, 47).fill(INK).circle(x, y, 41).fill(0xffffff);
    g.moveTo(x, y).arc(x, y, 41, -Math.PI / 2, -Math.PI / 2 + Math.max(0.01, progress) * Math.PI * 2).lineTo(x, y).fill(0x5cf06a);
    g.circle(x, y, 29).fill(0xffffff).stroke({ color: INK, width: 4 });
    this.percent.text = `${Math.floor(progress * 100)}%`;
    this.percent.scale.set(progress >= 0.995 ? 0.7 : 0.82);
    this.percent.position.set(x, y);
  }

  private updatePointer(state: ReadonlyGameState, time: number, camera: Camera): void {
    const g = this.pointer.clear();
    const { step, until } = state.hint;
    if (state.time >= until) return;
    const spots: [Pt, number][] = [];
    if (step.type === 'lamp') {
      const at = this.layout.lamps[step.lamp]!;
      if (step.action === 'switch') spots.push([centre(this.layout.switches[step.lamp]!), 62]);
      else spots.push([[at.x, at.y], 112], [[0, 625], 90]);
    } else if (step.type === 'germ') {
      const { surprise } = state;
      const germ = surprise?.germs[step.germ];
      if (surprise && germ && !germ.caught) {
        const p = camera.toScreen(toScenePoint(germAt(germ, state.time - surprise.startedAt), state.patient.head));
        spots.push([[p.x, p.y], 70]);
      }
    } else if (step.type === 'greet') {
      const [x, y] = GREETING_SPOTS[step.greeting][0]!;
      spots.push([[x, step.greeting === 'shades' ? 330 : step.greeting === 'hat' ? 225 : y], step.greeting === 'shades' ? 190 : 120]);
    } else if (step.type === 'mirror' && step.go === 'open') {
      const pin = this.layout.pins.find((p) => p.tool === 'mirror');
      if (pin) spots.push([centre(pin.rect), 74]);
    } else if (step.type === 'bib') {
      spots.push([centre(this.layout.bib), 84]);
    } else if (step.type === 'order') {
      const o = this.layout.orders.find((entry) => entry.order === step.order)!;
      spots.push([centre(o.rect), 74]);
    } else if (step.type === 'obstacle') {
      if (this.hintTooth) spots.push([this.hintTooth, 110]);
      const slot = [...this.layout.slots, ...this.layout.pins].find((s) => s.tool === step.tool);
      if (slot && state.tool.active !== step.tool) spots.push([centre(slot.rect), 74]);
    } else if (step.type === 'tray') {
      if (this.hintTooth) spots.push([this.hintTooth, 50]);
      const { rail, slots, trayNext, trayPrev } = this.layout;
      const seen = slots.find((s) => s.tool === step.tool);
      if (seen) spots.push([centre(seen.rect), 74]);
      else if (!rail) spots.push([centre(step.direction > 0 ? trayNext : trayPrev), 62]);
    } else if (step.type === 'tooth' && !atGlass(state)) {
      if (this.hintTooth) spots.push([this.hintTooth, 50]);
      const slot = [...this.layout.slots, ...this.layout.pins].find((s) => s.tool === step.tool);
      if (slot && state.tool.active !== step.tool) spots.push([centre(slot.rect), 74]);
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 9);
    const way = 'tool' in step && step.tool && state.tool.active !== step.tool ? this.wayTo(step.tool) : 0;
    if (way) {
      // The tool is out of view: a flag at that end of the shelf, clearly not a mark on a tool.
      const { tray } = this.layout;
      const [x, y, d] = [tray.x + tray.w / 2 - 6, way < 0 ? tray.y + tray.h - 58 : tray.y + 58, way < 0 ? 1 : -1];
      inkShape(g, wonkyBox(tray.x + 4, y - 50, tray.w - 20, 100, 18, 3), { fill: 0xff3d8b, line: 8 });
      for (const row of [-1, 1]) inkStroke(g, [[x - 46, y + (row * 17 - 13) * d + pulse * 8 * d], [x, y + (row * 17 + 13) * d + pulse * 8 * d], [x + 46, y + (row * 17 - 13) * d + pulse * 8 * d]], 13, 0xffffff, 0.2);
    }
    for (const [[x, y], r] of spots) {
      const size = r + pulse * 14;
      g.poly(flat(starPoly(x, y, 14, size + 20, size + 4, time * 0.8))).stroke({ color: INK, width: 15 });
      g.poly(flat(starPoly(x, y, 14, size + 20, size + 4, time * 0.8))).stroke({ color: pulse > 0.5 ? 0xffffff : 0xffd21f, width: 8 });
      if (y < 200) continue;
      const ay = y - r - 38 - pulse * 22;
      inkShape(g, [[x - 13, ay - 48], [x + 13, ay - 48], [x + 13, ay - 14], [x + 34, ay - 14], [x, ay + 24], [x - 34, ay - 14], [x - 13, ay - 14]], { fill: 0xff3d8b, line: 7 });
    }
  }

  /** Scene position of the hinted tooth, set by the scene every frame. */
  hintTooth: Pt | null = null;
}
