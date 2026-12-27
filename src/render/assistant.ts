import { Container, Graphics } from 'pixi.js';
import { type HelperId, HELPER_HOME, HELPER_IDS } from '../core/assistant';
import type { ReadonlyGameState } from '../core/game';
import { label } from './controls';
import { PLAYER_COLORS } from './gallery';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, wonkyBox } from './ink';

const FUR = 0xb8743a;
const SNOUT = 0xffd9a0;

function drawTeddy(g: Graphics, scarf: number, cuddling: boolean, time: number): void {
  for (const s of [-1, 1]) {
    inkShape(g, ellipse(s * 36, 78, 22, 17), { fill: FUR, line: 6, shade: true, lit: 0.8 });
    const wave = cuddling ? Math.sin(time * 9) * 5 : 0;
    inkShape(g, smooth([[s * 34, 18], [s * (cuddling ? 78 : 62), (cuddling ? 2 : 38) + wave], [s * (cuddling ? 82 : 58), (cuddling ? 26 : 62) + wave], [s * 30, 46]], true, 5), { fill: FUR, line: 6, shade: true, lit: 0.82 });
  }
  inkShape(g, ellipse(0, 42, 45, 44), { fill: FUR, line: 7, shade: true, lit: 0.84 });
  inkShape(g, ellipse(2, 48, 26, 27), { fill: SNOUT, line: 4 });
  for (const s of [-1, 1]) {
    inkShape(g, ellipse(s * 42, -62, 20, 20), { fill: FUR, line: 6, shade: true, lit: 0.8 });
    g.circle(s * 42, -61, 9).fill(0xff9fb8);
  }
  inkShape(g, smooth([[-54, -22], [-46, -60], [0, -76], [48, -58], [55, -18], [32, 14], [-30, 14]], true, 6), { fill: FUR, line: 7, shade: true, lit: 0.86 });
  inkShape(g, ellipse(2, -10, 25, 18), { fill: SNOUT, line: 4 });
  inkShape(g, ellipse(2, -19, 9, 6), { fill: INK, line: 1 });
  inkStroke(g, [[-10, -4], [2, 2], [15, -5]], 5, INK, 0.7);
  // One button eye, one that hangs by a thread.
  if (cuddling) for (const s of [-1, 1]) inkStroke(g, [[s * 23 - 9, -36], [s * 23, -44], [s * 23 + 9, -36]], 6, INK, 0.7);
  else {
    g.circle(-22, -38, 9).fill(INK).circle(-25, -41, 3).fill(0xffffff);
    inkStroke(g, [[22, -44], [25, -30]], 3, INK, 1);
    g.circle(26, -25, 10).fill(0x3a7bff).stroke({ color: INK, width: 4 }).circle(23, -25, 2).circle(29, -25, 2).fill(INK);
  }
  inkShape(g, smooth([[-44, 8], [0, 22], [46, 8], [48, 24], [0, 38], [-46, 26]], true, 5), { fill: scarf, line: 5, shade: true, lit: 0.8 });
  inkShape(g, wonkyBox(16, 22, 20, 40, 5, 2), { fill: scarf, line: 5 });
}

/** An elephant whose trunk sucks up drool; the tip of the trunk is the origin. */
function drawSucker(g: Graphics, scarf: number, sucking: boolean, time: number): void {
  const gulp = sucking ? Math.sin(time * 14) * 5 : 0;
  const trunk: Pt[] = [[0, 0], [-12, 26], [2 + gulp, 48], [14, 66]];
  for (const [width, color] of [[42, INK], [28, 0x8fb8e8]] as const) inkStroke(g, trunk, width, color, 0.9);
  for (const s of [-1, 1]) inkShape(g, smooth([[24 + s * 26, 62], [24 + s * 74, 44], [24 + s * 80, 92], [24 + s * 40, 108]], true, 6), { fill: 0x8fb8e8, line: 6, shade: true, lit: 0.8 });
  inkShape(g, ellipse(24, 84, 42, 38), { fill: 0x8fb8e8, line: 7, shade: true, lit: 0.85 });
  for (const s of [-1, 1]) {
    g.circle(24 + s * 17, 76, 13).fill(0xffffff).stroke({ color: INK, width: 4 });
    g.circle(24 + s * 17 - 4, 72 + gulp * 0.4, 5).fill(INK);
  }
  inkShape(g, smooth([[-12, 112], [24, 122], [60, 110], [62, 126], [24, 138], [-12, 128]], true, 5), { fill: scarf, line: 5, shade: true, lit: 0.8 });
  for (let i = 0; i < 3 && sucking; i++) {
    const k = (time * 2 + i / 3) % 1;
    g.circle(Math.sin(i * 7) * 24 * (1 - k), -34 * (1 - k), 6 - k * 3).fill(0x9be7ff).stroke({ color: INK, width: 2.5 });
  }
}

/** Teddy and elephant of the player who assists. */
export class AssistantView {
  readonly view = new Container();
  private readonly items = new Map<HelperId, { box: Container; art: Graphics; x: number; y: number }>();
  private readonly tag = new Container();
  private name = '';
  private shown = 0;

  constructor() {
    for (const id of HELPER_IDS) {
      const box = new Container();
      const art = new Graphics();
      box.addChild(art);
      this.items.set(id, { box, art, ...HELPER_HOME[id] });
      this.view.addChild(box);
    }
    this.view.addChild(this.tag);
    this.view.visible = false;
  }

  update(state: ReadonlyGameState, time: number, dt: number): void {
    const active = state.helpers.length > 0 && state.phase === 'treat';
    this.shown += ((active ? 1 : 0) - this.shown) * (1 - Math.exp(-dt * 6));
    this.view.visible = this.shown > 0.02;
    if (!this.view.visible) return;
    const who = 1 - state.player;
    const color = PLAYER_COLORS[who]!;
    const name = state.players[who] ?? '';
    if (name !== this.name) {
      this.name = name;
      for (const c of this.tag.removeChildren()) c.destroy({ children: true });
      const text = label(name, 25, 'Baloo 2', 0xffffff);
      const w = text.width / 2 + 12;
      const g = new Graphics();
      inkShape(g, wonkyBox(-w, -17, w * 2, 34, 9, 2), { fill: color, line: 5 });
      this.tag.addChild(g, text);
    }
    const { fear, saliva } = state.patient;
    for (const { id, held, working, pos } of state.helpers) {
      const item = this.items.get(id)!;
      const follow = 1 - Math.exp(-dt * (held ? 40 : 9));
      item.x += (pos.x - item.x) * follow;
      item.y += (pos.y - item.y) * follow;
      // Jumps up when it is needed.
      const wanted = !held && (id === 'teddy' ? fear > 0.45 : saliva > 0.45);
      const hop = wanted ? Math.abs(Math.sin(time * 6)) * 26 : 0;
      item.box.position.set(item.x, item.y - hop + (1 - this.shown) * 320);
      item.box.rotation = held ? Math.sin(time * 5) * 0.05 : (id === 'teddy' ? 0.1 : -0.08) + Math.sin(time * 1.6 + pos.x) * 0.03;
      item.art.clear();
      (id === 'teddy' ? drawTeddy : drawSucker)(item.art, color, working, time);
    }
    this.tag.position.set(HELPER_HOME.teddy.x, HELPER_HOME.teddy.y - 104 + (1 - this.shown) * 320);
    this.tag.rotation = -0.06;
    this.tag.visible = !state.helpers[0]?.held;
  }
}
