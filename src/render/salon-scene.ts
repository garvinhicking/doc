import { laidOut } from '../core/level';
import { DONE, SECRET, type Sign, drawing, toolSign } from './note-sign';
import { Container, Graphics, Rectangle, Sprite } from 'pixi.js';
import { type ReadonlySalonState, type SalonEvent, type SalonState, nextTask } from '../core/salon';
import { type SalonTool, choiceOf } from '../core/salon-content';
import { BEARD_SHAPES } from '../core/salon-head';
import { centre, label } from './controls';
import { Fx } from './fx';
import { type Snap, TurnCall } from './gallery';
import { INK, ellipse, inkShape, inkStroke, mix, starPoly, wonkyBox } from './ink';
import type { Rect } from './layout';
import { PartyView } from './party';
import { PARADE, SalonHeadView } from './salon-head';
import { SalonHud, viewIcon } from './salon-hud';
import { type SalonLayout, createSalonLayout } from './salon-layout';
import { CHEERS, HAIR_FACTS, PRAISE, TICKLES, TOOL_TIPS, VERDICTS, VIEW_NAMES, refusalText, taskText, wishSpeech } from './salon-text';
import { SALON_TOOL_NAMES, SalonToolArt } from './salon-tools';
import { type Press, HandView } from './tools';

/** The hair salon on the screen. */
export class SalonScene {
  readonly view = new Container();
  layout: SalonLayout;
  /** The hand moves aside once a finger lets go. */
  resting = false;
  /** The button that sets off the tool. */
  set trigger(trigger: Press) { this.hand.trigger = trigger; }
  private readonly room = new Graphics();
  private readonly stage = new Container();
  private readonly fx = new Fx();
  private readonly partyView = new PartyView(CHEERS);
  private readonly hudSlot = new Container();
  private readonly overlaySlot = new Container();
  private readonly hand = new HandView((id: SalonTool) => new SalonToolArt(id));
  private readonly call = new TurnCall();
  private readonly photos = new Container();
  private head: SalonHeadView | null = null;
  private leaving: { head: SalonHeadView; at: number } | null = null;
  private hud: SalonHud;
  private time = 0;
  private note: { text: string; until: number } | null = null;
  private readableNote = false;
  private before: Sprite | null = null;
  private roomKey = '';
  private lines = 0;
  private rest = 0;
  private spray = 0;
  /** Room beside the choices for the button that sets off the tool. */
  roomy = false;
  /** Shows only the tools that are needed right now. */
  lean = false;
  private laid: SalonTool[] | null = null;
  private layOut(state: ReadonlySalonState, task: ReturnType<typeof nextTask>): void {
    const laid = this.lean ? laidOut(task && task.view === state.view ? task.tool : null, state.tool.active) : null;
    if (laid?.join() === this.laid?.join()) return;
    const both = laid !== null && this.laid !== null;
    this.laid = laid;
    if (!both) return this.resize(this.layout.width, this.layout.compact, state);
    this.layout = createSalonLayout(this.layout.width, state.tray, this.layout.compact, this.roomy, laid);
    this.hud.showTray(this.layout, state.tray, 0);
  }

  /** What is needed next, as a picture for the note. */
  private sign(state: ReadonlySalonState, task: ReturnType<typeof nextTask>): Sign | null {
    if (state.phase !== 'style') return null;
    if (!task) return DONE;
    if (state.level === 'tricky' && state.time >= state.helpUntil) return SECRET;
    const { tool, choice, view } = task;
    if (view !== state.view) return drawing(`view:${view}`, (g) => { viewIcon(g, view); g.scale.set(1.15); });
    return toolSign(tool, () => { const art = new SalonToolArt(tool); if (choice !== null) art.choose(choice); return art; }, `${tool}:${choice}`);
  }

  constructor(width: number, compact: boolean, state: ReadonlySalonState, private readonly snap: Snap) {
    this.layout = createSalonLayout(width, state.tray, compact, this.roomy, this.laid);
    this.hud = new SalonHud(this.layout, state.tray);
    this.hudSlot.addChild(this.hud.view);
    this.overlaySlot.addChild(this.hud.overlay);
    this.view.addChild(this.room, this.partyView.back, this.stage, this.photos, this.partyView.front, this.hudSlot, this.hand.view, this.fx.view, this.overlaySlot, this.call.view);
  }

  get hint(): string {
    return this.hud.hint;
  }

  set readable(on: boolean) {
    this.readableNote = on;
    this.hud.readable = on;
  }

  confirmQuit(): boolean {
    return this.hud.confirmQuit();
  }

  resize(width: number, compact: boolean, state: ReadonlySalonState): void {
    this.layout = createSalonLayout(width, state.tray, compact, this.roomy, this.laid);
    const old = this.hud;
    this.hud = new SalonHud(this.layout, state.tray, this.laid !== null);
    this.hud.readable = this.readableNote;
    this.hudSlot.addChild(this.hud.view);
    this.overlaySlot.addChild(this.hud.overlay);
    this.hud.caption(old.hint);
    old.view.destroy({ children: true });
    old.overlay.destroy({ children: true });
    if (state.phase === 'party') this.hang(state);
  }

  private say(text: string, seconds = 3.2): void {
    this.note = { text, until: this.time + seconds };
  }

  private line<T>(lines: readonly T[]): T {
    return lines[this.lines++ % lines.length]!;
  }

  handle(event: SalonEvent, state: ReadonlySalonState): void {
    const { fx } = this;
    switch (event.type) {
      case 'turnAnnounced':
        this.call.announce(state.players[state.player]!, state.player, `${state.players[1 - state.player]!} sucht mit aus`, 'Jetzt frisiert');
        this.arrive(state);
        break;
      case 'customerArrived':
        if (!this.head) this.arrive(state);
        this.say(state.wishes[0] ? wishSpeech(state.wishes[0].wish) : '„Mach mich schön!“', 4);
        break;
      case 'trayTurned':
        this.layout = createSalonLayout(this.layout.width, state.tray, this.layout.compact, this.roomy, this.laid);
        this.hud.showTray(this.layout, state.tray, event.direction);
        break;
      case 'toolTaken': {
        const tip = TOOL_TIPS[event.tool];
        this.note = null;
        // Small screens have no names below the tools.
        if (tip) this.say(`${SALON_TOOL_NAMES[event.tool]}: ${tip}`, 4);
        else this.say(`${SALON_TOOL_NAMES[event.tool]}!`, 1.3);
        break;
      }
      case 'cut': fx.burst('hair', Math.min(9, 2 + Math.round(event.amount * 14)), event.x, event.y, { tint: event.color, speed: 220, life: 1, scale: 0.8 + event.amount * 1.6, spread: 3 }); break;
      case 'styled': case 'pinned': case 'rolled': fx.burst('star', 5, event.x, event.y, { speed: 260, gravity: 200, life: 0.7 }); break;
      case 'dyed': fx.burst('foam', 3, event.x, event.y, { tint: state.head.locks[0]?.paint ?? 0xffffff, speed: 180, scale: 0.8 }); break;
      case 'combed': fx.burst('puff', 4, event.x, event.y, { speed: 160, gravity: 0, life: 0.5 }); break;
      case 'jewelled': fx.burst('star', event.on ? 6 : 2, state.tool.x, state.tool.y, { speed: 240, gravity: 100, life: 0.7, scale: 0.8 }); break;
      case 'stencilled': this.say(event.shape ? 'Die Schablone sitzt. Jetzt rundherum rasieren!' : 'Schablone wieder ab.'); break;
      case 'refused': this.say(refusalText(event.reason, event.tool)); break;
      case 'tickled': this.say(this.line(TICKLES[event.where]), 2.4); break;
      case 'wishDone':
        this.hud.cheerWish(event.wish);
        this.say(this.line(PRAISE), 1.8);
        fx.burst('confetti', 16, 0, 130, { speed: 520, life: 1.4 });
        break;
      case 'allDone': this.say('Alle Wünsche erfüllt! Tipp auf „Fertig!“ oder mach es noch schräger.', 7); break;
      case 'notYet': this.say('Da ist noch ein Wunsch offen. Trotzdem fertig? Dann tipp nochmal!', 6); break;
      case 'helpShown': this.note = null; break;
      case 'partyStarted':
        this.say(this.line(VERDICTS[event.stars]!), 4);
        this.hang(state);
        for (const x of [-500, 0, 500]) fx.burst('confetti', 34, x, 80, { speed: 620, life: 2.6 });
        break;
      default: break;
    }
  }

  private arrive(state: ReadonlySalonState): void {
    if (this.head) this.leaving = { head: this.head, at: this.time };
    this.photos.removeChildren();
    this.head = new SalonHeadView((state as SalonState).head);
    this.stage.addChild(this.head.view);
    this.before?.destroy({ texture: true, textureSource: true });
    this.before = this.shoot(state);
  }

  /** A picture of the head from the front. */
  private shoot(state: ReadonlySalonState): Sprite {
    const head = new SalonHeadView((state as SalonState).head);
    head.update({ ...state, phase: 'style', tool: { ...state.tool, active: null } }, 1, 1, 'front');
    head.update({ ...state, phase: 'style', tool: { ...state.tool, active: null } }, 1, 1, 'front');
    const texture = this.snap(head.view, new Rectangle(-430, 0, 860, 940));
    head.view.destroy({ children: true });
    return new Sprite(texture);
  }

  /** Before and after, side by side. */
  private hang(state: ReadonlySalonState): void {
    for (const c of this.photos.removeChildren()) if (c !== this.before?.parent) c.destroy({ children: false });
    const frame = (rect: Rect, title: string, picture: Sprite, tilt: number): void => {
      const c = new Container();
      c.position.set(...centre(rect));
      c.rotation = tilt;
      const g = new Graphics();
      inkShape(g, wonkyBox(-rect.w / 2, -rect.h / 2, rect.w, rect.h, 10, 3), { fill: 0xffffff, line: 7 });
      const [w, h] = [rect.w - 28, rect.h - 70];
      g.rect(-w / 2, -rect.h / 2 + 14, w, h).fill(state.head.look.background).stroke({ color: INK, width: 4 });
      const k = Math.min(w / 860, h / 940);
      picture.anchor.set(0.5);
      picture.scale.set(picture.texture.width ? (860 * k) / picture.texture.width : k);
      picture.position.set(0, -rect.h / 2 + 14 + h / 2);
      c.addChild(g, picture, Object.assign(label(title, 36, 'Bangers'), { y: rect.h / 2 - 30 }));
      this.photos.addChild(c);
    };
    if (this.before) frame(this.layout.before, 'Vorher', this.before, -0.05);
    frame(this.layout.after, 'Nachher', this.shoot(state), 0.05);
    const stars = new Graphics();
    for (let i = 0; i < 3; i++) inkShape(stars, starPoly((i - 1) * 96, i === 1 ? 796 : 806, 5, 46, 21, (i - 1) * 0.15), { fill: i < state.stars ? 0xffd21f : 0x8a7fc0, line: 7, shade: true, lit: 0.8 });
    this.photos.addChild(stars);
  }

  private drawRoom(background: number): void {
    const key = `${background}|${this.layout.width}`;
    if (key === this.roomKey) return;
    this.roomKey = key;
    const g = this.room.clear();
    // A mirror with light bulbs, quiet enough to stay behind the hair.
    const frame = mix(background, 0xffffff, 0.45);
    const w = 446;
    g.poly(wonkyBox(-w, -120, 2 * w, 960, 60, 5).flat()).fill(mix(background, INK, 0.22));
    g.poly(wonkyBox(-w + 14, -120, 2 * w - 28, 946, 52, 5).flat()).fill(frame);
    g.poly(wonkyBox(-w + 52, -120, 2 * w - 104, 906, 36, 4).flat()).fill(mix(background, 0xffffff, 0.2));
    inkStroke(g, [[-250, 60], [-330, 260], [-352, 420]], 26, mix(background, 0xffffff, 0.36), 0.1);
    for (let y = 90; y < 780; y += 138) for (const s of [-1, 1]) {
      g.poly(ellipse(s * (w - 33), y, 21, 21).flat()).fill(mix(background, INK, 0.3));
      g.poly(ellipse(s * (w - 33), y, 16, 16).flat()).fill(0xfff6c9);
    }
    // Tiles on the floor.
    const half = this.layout.width / 2 + 60;
    for (let x = -Math.ceil(half / 90) * 90, i = 0; x < half; x += 90, i++) g.poly([x, 850, x + 90, 850, x + 90 + (x + 90) * 0.16, 1010, x + x * 0.16, 1010]).fill(i % 2 ? mix(background, 0xffffff, 0.6) : mix(background, INK, 0.35));
  }

  /** What the note says when nothing special happens. */
  private words(state: ReadonlySalonState, task: ReturnType<typeof nextTask>): string {
    if (state.phase === 'party') return HAIR_FACTS[(state.customer - 1) % HAIR_FACTS.length]!;
    if (!task) return 'Alles fertig! Tipp auf „Fertig!“ oder mach es noch schräger.';
    const helping = state.time < state.helpUntil;
    if (state.level === 'tricky' && !helping && (state.wishes[task.wish]?.progress ?? 0) > 0.7) return 'Fast! Schau dir den Kopf auch von den anderen Seiten an.';
    if (state.level === 'tricky' && !helping) return state.tool.active ? 'Ob das passt? Die Wünsche stehen rechts.' : 'Die Wünsche stehen rechts. Womit fängst du an?';
    if (task.view !== state.view) return `Dreh den Kopf nach ${VIEW_NAMES[task.view].toLowerCase()}. Da fehlt noch etwas!`;
    if (task.tool === 'stencil' && task.choice !== null && BEARD_SHAPES[task.choice] === state.stencil) return 'Nimm die Schablone ab: noch einmal antippen!';
    return taskText(task.tool, task.choice);
  }

  update(state: ReadonlySalonState, dt: number): void {
    this.time += dt;
    const { time } = this;
    this.drawRoom(state.head.look.background);
    const task = state.phase === 'style' ? nextTask(state) : null;
    this.layOut(state, task);
    const party = state.phase === 'party';
    const age = state.time - state.partyAt;
    // The new customer slides in while the old one dances out.
    if (this.leaving) {
      const t = (time - this.leaving.at) / 0.8;
      this.leaving.head.view.position.set(-t * t * (this.layout.width / 2 + 700), -Math.abs(Math.sin(t * 14)) * 50);
      if (t >= 1) { this.leaving.head.view.destroy({ children: true }); this.leaving = null; }
    }
    if (this.head) {
      const t = Math.min(1, Math.max(0, (state.time - state.arrivedAt) / 0.7));
      this.head.view.position.x = party || state.announcing ? 0 : (1 - t) ** 3 * (this.layout.width / 2 + 600);
      this.head.update(state, time, dt, party ? PARADE[Math.floor(Math.max(0, age) / 1.5) % PARADE.length]! : null);
    }
    this.partyView.update(party, age, state.customer, time, this.layout.width);
    this.photos.visible = party;
    this.photos.alpha = Math.min(1, Math.max(0, age * 2 - 0.6));

    const { tool } = state;
    this.hand.setTool(tool.active);
    if (this.hand.held instanceof SalonToolArt) this.hand.held.choose(tool.active ? choiceOf(state.choices, tool.active) : 0);
    // Without a finger on the glass the hand waits beside the head.
    this.rest += ((this.resting && (!this.hand.trigger?.on || tool.y > this.layout.tray.y - 20) && !tool.down ? 1 : 0) - this.rest) * (1 - Math.exp(-dt * 9));
    this.hand.parked = this.rest > 0.05;
    this.hand.update(tool.x + this.rest * 120 * this.hand.side, tool.y + this.rest * 260, time, tool.working, 0);
    this.hand.view.alpha = 1 - this.rest * 0.6;
    this.particles(state, dt);

    if (this.note && time > this.note.until) this.note = null;
    this.hud.caption(this.note?.text ?? this.words(state, task));
    this.hud.needs(this.sign(state, task));
    this.hud.update(state, time, dt, task);
    this.fx.update(dt);
    this.call.update(state.announcing, dt, this.layout.width);
  }

  private particles(state: ReadonlySalonState, dt: number): void {
    const { active, down, working, x, y } = state.tool;
    if (!down || (active !== 'spray' && active !== 'blower' && !working)) return;
    this.spray += dt * 60;
    for (; this.spray >= 1; this.spray--) {
      if (active === 'spray') this.fx.spawn('water', x + (Math.random() - 0.5) * 90, y - 10, { angle: -Math.PI / 2, spread: 1.3, speed: 330, life: 0.6 });
      else if (active === 'blower' && Math.random() < 0.3) this.fx.spawn('puff', x, y - 20, { angle: -Math.PI / 2, spread: 0.8, speed: 420, gravity: 0, life: 0.4 });
      else if (active === 'shampoo' && Math.random() < 0.35) this.fx.spawn('foam', x + (Math.random() - 0.5) * 80, y, { speed: 160, gravity: 150, life: 0.7 });
      else if (active === 'tonic' && Math.random() < 0.25) this.fx.spawn('star', x, y, { speed: 200, gravity: -100, life: 0.6, scale: 0.6 });
      else if (['shadow', 'blush', 'pad'].includes(active!) && Math.random() < 0.12) this.fx.spawn('puff', x, y, { speed: 120, gravity: 0, life: 0.5 });
    }
  }
}
