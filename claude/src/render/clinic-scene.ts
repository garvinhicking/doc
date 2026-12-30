import { laidOut } from '../core/level';
import { LAID_SCALE, laidTray } from './layout';
import { FINGER, NoteSign, SECRET, type Sign, toolSign } from './note-sign';
import { Container, Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import { BEAT, type Clinic, type ClinicEvent, GREEN_FROM, handleOf, type Move, type Point, type ReadonlyCase, type ReadonlyClinicState } from '../core/clinic';
import { Salon, type SalonMood } from '../core/salon';
import type { Head } from '../core/salon-head';
import { type ClinicLayout, createClinicLayout, toolSlots } from './clinic-layout';
import { button, centre, label, helpButton } from './controls';
import { Fx } from './fx';
import { TurnCall } from './gallery';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, progressRing, starPoly, wonkyBox } from './ink';
import type { Rect } from './layout';
import { PartyView } from './party';
import { SalonHeadView, type Warp } from './salon-head';
import { type Press, type Art, HandView, TRAY_COLORS } from './tools';

/** What pictures need to know about the moment. */
export interface Moment {
  state: ReadonlyClinicState;
  time: number;
  /** Trembling after something funny, 1 fades to 0. */
  jelly: number;
  layout: ClinicLayout;
  /** `null` once the case is solved. */
  move: Move | null;
  /** Less shaking wanted. */
  calm: boolean;
  /** Everybody is up and dancing. */
  dancing: boolean;
  /** For pictures that stand still: behind everything, drawn again only when the key changes. */
  still(key: string, draw: (g: Graphics) => void): void;
}
/** Where the head of the patient is, `null` for a place without it. */
export interface HeadPlace {
  x: number;
  y: number;
  scale: number;
  tilt?: number;
  /** The picture brings its own body. */
  headOnly?: boolean;
}

/** Everything a profession brings along: words and pictures. */
export interface ClinicArt {
  shelf: string;
  /** On the button after the party. */
  nextLabel?: string;
  listTitle: string;
  cheers: readonly string[];
  /** Called out for two players, like "Jetzt verarztet". */
  callAbove: string;
  callBelow(other: string): string;
  toolNames: Readonly<Record<string, string>>;
  sounds: Readonly<Record<string, LoopTool | undefined>>;
  tool(id: string): Art;
  name(c: ReadonlyCase): string;
  complaint(c: ReadonlyCase): string;
  /** What to do in each step. */
  steps(id: string): readonly string[];
  /** Instead of the text of the step once a part of it is done. */
  part?(c: ReadonlyCase, state: ReadonlyClinicState): string | null;
  /** Something knocks, for the ears. */
  knocks?(c: ReadonlyCase): boolean;
  /** What to go by when guessing. */
  clue?(c: ReadonlyCase): string | null;
  /** Something true, once it is healed. */
  fact(id: string): string;
  funny(tool: string, id: string, n: number): string;
  overviewHint: string;
  trickyHint: string;
  headPlace(zone: string | null, m: Moment): HeadPlace | null;
  mood(m: Moment): SalonMood | null;
  room(g: Graphics, half: number, color: number, zone: string | null, m: Moment): void;
  /** Behind and in front of the head. */
  overview(back: Graphics, front: Graphics, m: Moment): void;
  near(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment): void;
  /** What the treatment has made of the face, taken from the cases; `null` leaves it alone. */
  warp?(state: ReadonlyClinicState): Warp | null;
  /** The same for somebody who has not been treated yet. */
  waiting?(head: ReadonlyClinicState['head'], ids: readonly string[]): { warp: Warp | null; wear(g: Graphics, time: number): void };
  /** Glasses and the like, in the coordinates of the head. */
  wear?(g: Graphics, m: Moment): void;
  /** Guessing wrong here is nobody's mistake: no buzzer, no giggle. */
  gentle?: readonly string[];
  /** One of the pictures to choose from, about 100 wide. */
  tile(g: Graphics, c: ReadonlyCase, index: number, x: number, y: number, m: Moment): void;
  /** Extra stars, drops and words. */
  react(event: ClinicEvent, fx: Fx, m: Moment): string | null;
  /** Guessing on the picture itself: small rings instead of tiles. */
  bare?(c: ReadonlyCase): boolean;
  /** Steps that show their own marks instead of the common ones. */
  quiet?(c: ReadonlyCase, move: Move): boolean;
  /** Steps like `drum:0` whose picture does not show how far they are; they get a ring that fills up. */
  rings: readonly string[];
}

const ZOOM_SECONDS = 0.32;
const RING = 116;

/** A clinic on the screen: frame, note, list, tools and hand. Bodies and tools are drawn by the profession. */
export class ClinicScene {
  readonly view = new Container();
  layout: ClinicLayout;
  resting = false;
  /** The button that sets off the tool. */
  set trigger(trigger: Press) { this.hand.trigger = trigger; }
  calm = false;
  /** Between two beats of the music, 0 to 1, if there is any. */
  pulse: number | null = null;
  slots: { tool: string; rect: Rect }[] = [];
  private readonly room = new Graphics();
  private readonly stage = new Container();
  private readonly fixed = new Graphics();
  private fixedKey = '';
  private fixedUsed = false;
  private readonly back = new Graphics();
  private readonly headSlot = new Container();
  private readonly front = new Graphics();
  private readonly guides = new Graphics();
  private readonly fx = new Fx();
  private readonly party: PartyView;
  private readonly hud = new Container();
  private readonly pointer = new Graphics();
  private readonly hand: HandView<string>;
  private readonly call = new TurnCall();
  private readonly model = new Salon(1).state;
  private head: SalonHeadView | null = null;
  private seated: unknown = null;
  private mood: { is: SalonMood; until: number } = { is: 'calm', until: 0 };
  private time = 0;
  /** `own` words of the profession are not wiped away by common ones. */
  private note = { text: '', until: 0, own: false };
  private fact = '';
  private laughs = 0;
  private splashed = -9;
  private rest = 0;
  private jelly = 0;
  private listKey = '';
  private trayKey = '';
  private zoom = { from: null as Point | null, at: -9, zone: null as string | null };
  private readonly list = new Container();
  private rows: { bar: Graphics; done: Graphics; w: number }[] = [];
  private captionText = label('', 27);
  private sign!: NoteSign;
  /** Shows only the tools that are needed right now. */
  lean = false;
  private speaker = new Graphics();
  private count = label('0', 50, 'Bangers');
  private readonly work = new Container();
  private backButton = new Container();
  private nextButton = new Container();
  private readonly beatText = label('', 96, 'Bangers', 0xffffff);
  private slotArts: { tool: string; art: Art; hole: Graphics }[] = [];
  private readableNote = false;

  constructor(private readonly clinic: Clinic, private readonly art: ClinicArt, width: number, compact: boolean) {
    this.layout = createClinicLayout(width, compact);
    this.party = new PartyView(art.cheers);
    this.hand = new HandView((id: string) => art.tool(id));
    this.beatText.style.stroke = { color: INK, width: 16, join: 'round' };
    this.stage.addChild(this.fixed, this.back, this.headSlot, this.front);
    this.view.addChild(this.room, this.party.back, this.stage, this.guides, this.beatText, this.party.front, this.hud, this.hand.view, this.fx.view, this.pointer, this.call.view);
    this.buildHud();
  }

  get hint(): string {
    return this.captionText.text;
  }

  set readable(on: boolean) {
    this.readableNote = on;
    this.speaker.visible = on;
  }

  resize(width: number, compact: boolean): void {
    const { hint } = this;
    this.layout = createClinicLayout(width, compact);
    this.buildHud();
    this.caption(hint);
  }

  private readonly still = (key: string, draw: (g: Graphics) => void): void => {
    this.fixedUsed = true;
    if (key === this.fixedKey) return;
    this.fixedKey = key;
    draw(this.fixed.clear());
  };

  private say(text: string, seconds = 3): void {
    this.note = { text, until: this.time + seconds, own: false };
  }
  private feel(is: SalonMood, seconds: number): void {
    this.mood = { is, until: this.time + seconds };
  }
  private moment(): Moment {
    const { state } = this.clinic;
    const c = this.clinic.current;
    return { state, time: this.time, jelly: this.jelly, layout: this.layout, move: c && this.clinic.moveOf(c), calm: this.calm, dancing: state.phase === 'party' || state.phase === 'dance', still: this.still };
  }

  handle(event: ClinicEvent): void {
    const { state } = this.clinic;
    const { x, y } = state.tool;
    const m = this.moment();
    // After a splash the common praise for the same place keeps quiet.
    const own = this.art.react(event, this.fx, m) ?? (event.type !== 'slipped' ? null : m.move?.way === 'press' ? 'Noch nicht! Halt länger gedrückt, bis der Pfeil im Grünen ist.' : m.move?.way === 'dial' ? 'Fast! Schieb weiter, bis der Knopf grün wird.' : null);
    if (event.type === 'splashed') this.splashed = this.time;
    switch (event.type) {
      case 'turnAnnounced': this.call.announce(state.players[state.player]!, state.player, this.art.callBelow(state.players[1 - state.player]!), this.art.callAbove); break;
      case 'patientArrived': this.fact = ''; this.say(this.art.complaint(state.cases[0]!), 3.6); break;
      case 'entered': {
        const { at } = this.clinic.plan.zones[event.zone]!;
        this.zoom = { from: at, at: this.time, zone: event.zone };
        // Somebody may have fainted in the same moment.
        const c = this.clinic.current;
        if (!c) break;
        // Whoever faints says nothing more.
        if (c.step === 0 && c.id !== this.clinic.plan.urgent) this.say(this.art.complaint(c), 2.2); else if (c.id !== this.clinic.plan.urgent) this.note.text = '';
        break;
      }
      case 'missed': if (!this.art.gentle?.includes(event.id)) { this.jelly = 0.6; this.feel('giggle', 0.8); } break;
      case 'revived': this.zoom = { from: null, at: this.time, zone: null }; this.fx.burst('confetti', 40, 0, 300, { speed: 700, life: 1.8 }); break;
      case 'left': case 'allSolved': this.zoom = { from: null, at: this.time, zone: null }; if (event.type === 'allSolved') this.fx.burst('confetti', 60, 0, 300, { speed: 800, life: 2 }); break;
      case 'toolTaken': this.say(`${this.art.toolNames[event.tool]}!`, 1); break;
      case 'partDone': this.fx.burst('star', 5, event.at.x, event.at.y, { speed: 240, gravity: 150, life: 0.55 }); break;
      case 'touched': this.jelly = 0.6; break;
      case 'splashed': this.jelly = 1; this.feel('shocked', 1); break;
      case 'stepDone': if (!this.note.own) this.note.text = ''; this.fx.burst('star', 8, x, y, { speed: 320, gravity: 150, life: 0.6 }); break;
      case 'solved':
        this.fact = this.art.fact(event.id);
        // A "Plopp!" is heard out, the fact comes afterwards.
        if (!this.note.own || this.time > this.note.until) this.say(this.fact, 7);
        this.feel('happy', 3);
        this.fx.burst('confetti', 26, 0, 380, { speed: 560, life: 1.5 });
        break;
      case 'funny': this.say(this.art.funny(event.tool, event.id, this.laughs++), 2.6); this.feel('giggle', 1.2); this.jelly = 0.8; break;
      case 'collapsed': this.jelly = 1; break;
      default: break;
    }
    if (own && !(event.type === 'partDone' && this.splashed === this.time)) { this.say(own, event.type === 'collapsed' ? 3.4 : event.type === 'touched' ? 1.2 : 2); this.note.own = true; }
  }

  private caption(text: string): void {
    if (this.captionText.text === text) return;
    this.captionText.text = text;
    this.sign.fit();
  }

  private buildHud(): void {
    // These are filled again below and must not go down with the rest.
    for (const keep of [this.list, this.work]) keep.removeFromParent();
    for (const c of this.hud.removeChildren()) c.destroy({ children: true });
    this.listKey = this.trayKey = '';
    const { counter, help, caption, compact, back, next } = this.layout;
    const corner = new Graphics();
    const size = counter.h / 88;
    const [kx, ky] = centre(counter);
    inkShape(corner, wonkyBox(counter.x, counter.y, counter.w, counter.h, 20 * size, 3), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.95 });
    // A plaster with the number of places that still hurt
    inkShape(corner, wonkyBox(kx - 50 * size, ky - 25 * size, 100 * size, 50 * size, 24 * size, 2), { fill: 0xffc9a3, line: 6, shade: true, lit: 0.9 });
    inkShape(corner, wonkyBox(kx - 24 * size, ky - 25 * size, 48 * size, 50 * size, 6, 2), { fill: 0xfff3e0, line: 3 });
    this.count = label('0', 46 * size, 'Bangers');
    this.count.position.set(kx, ky - 1);
    const q = helpButton(help);
    const captionBox = new Container();
    captionBox.position.set(...centre(caption));
    captionBox.rotation = -0.02;
    const type = Math.min(compact ? 48 : 31, (27 * caption.w) / 286);
    this.captionText = label('', type);
    Object.assign(this.captionText.style, { wordWrap: true, lineHeight: type * 1.2 });
    const paper = new Graphics();
    inkShape(paper, wonkyBox(-caption.w / 2, -caption.h / 2, caption.w, caption.h, 16, 4), { fill: 0xfff3b0, line: 7 });
    const i = (this.speaker = new Graphics());
    i.circle(0, 0, 22).fill(0x19d3b0).stroke({ color: INK, width: 5 });
    i.poly([-12, -5, -6, -5, 2, -12, 2, 12, -6, 5, -12, 5]).fill(INK);
    i.position.set(caption.w / 2 - 14, -caption.h / 2 + 6);
    i.visible = this.readableNote;
    this.sign = new NoteSign(this.captionText, caption);
    captionBox.addChild(paper, this.sign.view, this.captionText, i);
    this.backButton = button(back, 0xffffff);
    const arrow = new Graphics();
    inkShape(arrow, ([[-34, 0], [2, -30], [2, -12], [36, -12], [36, 12], [2, 12], [2, 30]] as Pt[]).map(([a, b]): Pt => [(a * back.w) / 330 - back.w * 0.3, (b * back.w) / 330 - 2]), { fill: 0xff3d8b, line: 5 });
    const word = label('Zurück', Math.min(46, back.w / 6), 'Bangers');
    word.position.set(back.w * 0.13, -2);
    this.backButton.addChild(arrow, word);
    this.nextButton = button(next, 0x19d3b0);
    const go = label(this.art.nextLabel ?? 'Der Nächste, bitte!', 46, 'Bangers');
    go.scale.set(Math.min(1, (next.w - 44) / go.width));
    go.y = -3;
    this.nextButton.addChild(go);
    this.hud.addChild(this.work, captionBox, corner, this.count, q, this.backButton, this.nextButton, this.list);
  }

  private buildTray(tools: readonly string[]): void {
    for (const c of this.work.removeChildren()) c.destroy({ children: true });
    const { compact } = this.layout;
    const tray = this.lean ? laidTray(this.layout.tray, tools.length) : this.layout.tray;
    this.slots = toolSlots(this.layout, tools, this.lean);
    const shelf = new Graphics();
    inkShape(shelf, wonkyBox(tray.x, tray.y, tray.w, tray.h + 240, 34, 4), { fill: 0xb9c5f5, line: 9 });
    inkShape(shelf, wonkyBox(tray.x + 12, tray.y + 14, tray.w - 24, tray.h + 230, 24, 3), { fill: 0xe6ecff, line: 4 });
    inkShape(shelf, wonkyBox(-146, tray.y - 22, 292, 44, 14, 4), { fill: TRAY_COLORS[0], line: 6 });
    this.work.addChild(shelf, Object.assign(label(this.art.shelf, 30, 'Bangers'), { x: 0, y: tray.y - 2 }));
    this.slotArts = this.slots.map(({ tool, rect }) => {
      const box = new Container();
      box.position.set(...centre(rect));
      box.scale.set(Math.min(compact ? 1.3 : 1, rect.w / 134));
      const hole = new Graphics();
      hole.poly(flat(wonkyBox(-62, -31, 124, 60, 26, 3))).fill(0xa9b5ea).stroke({ color: INK, width: 4 });
      inkStroke(hole, [[0, -25], [0, -3]], 10, INK, 1);
      hole.poly([-17, -7, 17, -7, 0, 15]).fill(INK);
      const art = this.art.tool(tool);
      art.update(0, false, 0);
      art.view.scale.set(compact ? 0.4 : 0.36);
      art.view.rotation = -1.24;
      art.view.position.set(-44, compact ? -30 : -24);
      const text = label(this.art.toolNames[tool]!, 23);
      text.scale.set(Math.min(1, (rect.w / box.scale.x - 8) / text.width));
      text.position.set(0, compact ? 38 : 47);
      if (this.lean) {
        box.scale.set(LAID_SCALE);
        art.view.position.y += 18;
        text.visible = false;
      }
      box.addChild(hole, art.view, text);
      this.work.addChild(box);
      return { tool, art, hole };
    });
  }

  private buildList(state: ReadonlyClinicState): void {
    for (const c of this.list.removeChildren()) c.destroy({ children: true });
    this.rows = [];
    if (!state.cases.length) return;
    const { list: box, compact } = this.layout;
    const k = Math.min(1.7, box.w / 286);
    const head = compact ? 66 : 52;
    const rowH = compact ? 108 : 96;
    const g = new Graphics();
    const h = head + state.cases.length * rowH + 14;
    inkShape(g, [[box.x + 8, box.y + 80], [box.x - 50, box.y + 118], [box.x + 8, box.y + 136]], { fill: 0xffffff, line: 8 });
    inkShape(g, wonkyBox(box.x, box.y, box.w, h, 32, 4), { fill: 0xffffff, line: 8 });
    g.poly([box.x + 14, box.y + 84, box.x - 40, box.y + 117, box.x + 14, box.y + 132]).fill(0xffffff);
    this.list.addChild(g, Object.assign(label(this.art.listTitle, 29 * Math.min(k, 1.5), 'Bangers'), { x: box.x + box.w / 2, y: box.y + head / 2 + 5 }));
    this.rows = state.cases.map((c, i) => {
      const row = new Container();
      row.position.set(box.x + box.w / 2, box.y + head + (i + 0.5) * rowH);
      const [w, hh] = [box.w - 24, rowH - 8];
      const plate = new Graphics();
      const now = state.zone === c.zone;
      inkShape(plate, wonkyBox(-w / 2, -hh / 2, w, hh, 14, 2), { fill: c.id === this.clinic.plan.urgent ? 0xffb3c0 : now ? 0xffe066 : 0xe6ecff, line: now ? 6 : 4 });
      const bar = new Graphics();
      const text = label(this.art.name(c), 27 * Math.min(k, 1.6));
      Object.assign(text.style, { wordWrap: true, wordWrapWidth: w - 66, lineHeight: 28 * Math.min(k, 1.6) });
      text.x = -20;
      text.scale.set(Math.min(1, (w - 66) / text.width, (hh - 20) / text.height));
      const done = new Graphics();
      done.position.set(w / 2 - 26, 0);
      inkStroke(done, [[-15, 0], [-4, 14], [18, -18]], 21, INK, 0.7);
      inkStroke(done, [[-14, 0], [-4, 12], [17, -16]], 10, 0x3fdc5a, 0.7);
      row.addChild(plate, bar, text, done);
      this.list.addChild(row);
      return { bar, done, w };
    });
  }

  /** The words keep quiet about the right tool. */
  private secret(state: ReadonlyClinicState, c: ReadonlyCase, move: Move | null): boolean {
    return state.level === 'tricky' && state.time >= state.helpUntil && c.id !== this.clinic.plan.urgent && Boolean(move?.tool) && move!.tool !== state.tool.active;
  }

  /** What is needed next, as a picture for the note. */
  private needed(state: ReadonlyClinicState, { move }: Moment): Sign | null {
    if (state.phase === 'over') return FINGER;
    const c = state.phase === 'near' ? this.clinic.current : null;
    if (!c || c.solved || !move) return null;
    if (this.secret(state, c, move)) return SECRET;
    const { tool } = move;
    return tool ? toolSign(tool, () => this.art.tool(tool)) : FINGER;
  }

  private words(m: Moment): string {
    const { state } = m;
    if (state.phase === 'party') return this.fact || 'Alles wieder heil!';
    if (state.phase === 'dance') return this.fact;
    if (state.phase === 'alarm') return this.art.complaint(state.cases.find((c) => c.id === this.clinic.plan.urgent)!);
    if (state.phase === 'over') return this.art.overviewHint;
    const c = this.clinic.current;
    if (!c || c.solved) return this.fact || 'Geschafft!';
    if (this.secret(state, c, m.move)) return this.art.trickyHint;
    return this.art.clue?.(c) ?? (this.art.part?.(c, state) ?? this.art.steps(c.id)[c.step]!) ?? '';
  }

  update(dt: number): void {
    this.time += dt;
    const { time } = this;
    const { state } = this.clinic;
    this.jelly *= Math.exp(-dt * 4);
    const m = this.moment();
    const c = state.phase === 'near' ? this.clinic.current : null;
    if (this.seated !== state.head) {
      this.seated = state.head;
      this.head?.view.destroy({ children: true });
      this.head = new SalonHeadView(state.head as Head, true);
      this.headSlot.addChild(this.head.view);
    }
    if (time > this.mood.until) this.mood = { is: 'calm', until: Infinity };
    const { tool } = state;
    const partying = m.dancing;
    this.art.room(this.room.clear(), this.layout.width / 2 + 40, state.head.look.background, state.zone, m);

    const place = this.art.headPlace(c ? state.zone : null, m);
    this.headSlot.visible = place !== null;
    this.head!.warp = this.art.warp?.(state) ?? null;
    if (place) {
      this.head!.headOnly = place.headOnly ?? false;
      this.head!.view.scale.set(place.scale);
      this.head!.view.rotation = place.tilt ?? 0;
      this.head!.view.position.set(place.x, place.y);
      this.head!.update({ ...this.model, phase: partying ? 'party' : 'style', mood: this.art.mood(m) ?? (partying ? 'happy' : this.mood.is), tool: { ...this.model.tool, x: (tool.x - place.x) / place.scale, y: (tool.y - place.y) / place.scale } }, time, dt, 'front');
    }
    if (place) this.art.wear?.(this.head!.worn.clear(), m);
    this.fixedUsed = false;
    this.back.clear();
    this.front.clear();
    if (c) this.art.near(this.back, this.front, c, m);
    else if (state.phase !== 'title' && state.phase !== 'call') this.art.overview(this.back, this.front, m);
    if (!this.fixedUsed && this.fixedKey) { this.fixedKey = ''; this.fixed.clear(); }
    this.stage.visible = state.phase !== 'call';

    // Arrive from the side, then grow out of the place that was tapped.
    const arrive = state.phase === 'over' && this.zoom.at < 0 || (state.phase === 'over' && state.time - state.since < 0.8 && this.zoom.zone === null && state.cases.every((e) => e.step === 0)) ? Math.min(1, (state.time - state.since) / 0.7) : 1;
    const z = Math.min(1, (time - this.zoom.at) / ZOOM_SECONDS);
    const ease = this.calm ? 1 : 1 - (1 - z) ** 3;
    const { from } = this.zoom;
    const s = from && c ? 0.3 + 0.7 * ease : 1;
    this.stage.scale.set(s);
    this.stage.position.set((from && c ? from.x * (1 - ease) : 0) + (1 - arrive) ** 3 * (this.layout.width / 2 + 600), from && c ? (from.y - 430 * s) * (1 - ease) + (1 - s) * 430 * ease : 0);

    // Falling over is theatre: down with a bounce. Whoever is brought in already lies on the stretcher and rolls in.
    let tilt = 0;
    if (state.phase === 'alarm') {
      const t = state.time - state.since;
      const fallen = Math.min(1, t / 0.7);
      tilt = state.interrupted === null ? -1.35 : -1.35 * (fallen < 1 ? fallen * fallen : 1 - Math.abs(Math.sin((t - 0.7) * 7)) * 0.12 * Math.exp(-(t - 0.7) * 3));
      if (state.interrupted === null) this.stage.x = (1 - fallen) ** 2 * -(this.layout.width / 2 + 900);
      // Lying down it fits into the middle.
      this.stage.x += 500 * Math.min(1, -tilt / 1.35);
      this.stage.y = 0;
      this.stage.pivot.set(0, 900);
      this.stage.y += 780;
    } else this.stage.pivot.set(0, 0);
    this.stage.rotation = tilt;
    this.guide(c, m);
    this.party.update(state.phase === 'party', state.time - state.since, state.patient, time, this.layout.width);
    this.hudState(state, m, c);

    this.hand.setTool(c ? tool.active : null);
    this.rest += ((this.resting && (!this.hand.trigger?.on || tool.y > this.layout.tray.y - 20) && !tool.down ? 1 : 0) - this.rest) * (1 - Math.exp(-dt * 9));
    this.hand.parked = this.rest > 0.05;
    this.hand.update(tool.x + this.rest * 120 * this.hand.side, tool.y + this.rest * 260, time, tool.working, c ? Math.max(c.value, ...c.parts.filter((p) => p < 1), 0) : 0);
    this.hand.view.alpha = 1 - this.rest * 0.6;

    if (time > this.note.until) this.note.text = '';
    this.caption(this.note.text || this.words(m));
    this.fx.update(dt);
    this.call.update(state.phase === 'call', dt, this.layout.width);
    this.drawPointer(state);
  }

  private hudState(state: ReadonlyClinicState, m: Moment, c: ReadonlyCase | null): void {
    const { width } = this.layout;
    const tools = this.lean ? laidOut(m.move?.tool, state.tool.active) : state.tray;
    const tray = `${tools.join()}|${width}|${this.lean}`;
    if (tray !== this.trayKey) { this.trayKey = tray; this.buildTray(tools); }
    this.sign.show(this.needed(state, m));
    this.hud.visible = state.phase !== 'call' && state.phase !== 'title';
    this.work.visible = c !== null && tools.length > 0;
    this.backButton.visible = c !== null && c.id !== this.clinic.plan.urgent && !c.solved;
    this.nextButton.visible = state.phase === 'party' && state.time - state.since > 1;
    this.nextButton.rotation = Math.sin(m.time * 4) * 0.02;
    const key = `${state.patient}|${state.zone}|${state.cases.map((e) => e.id).join()}|${width}`;
    if (key !== this.listKey) { this.listKey = key; this.buildList(state); }
    this.rows.forEach(({ bar, done, w }, i) => {
      const e = state.cases[i]!;
      const share = e.solved ? 1 : (e.step + e.parts.reduce((a, b) => a + b, 0) / Math.max(1, e.parts.length)) / this.clinic.plan.ailments[e.id]!.moves.length;
      done.visible = e.solved;
      bar.clear();
      if (share > 0) bar.roundRect(-w / 2 + 8, 30, (w - 16) * share, 9, 4).fill(e.solved ? 0x3fdc5a : 0xffb03a);
    });
    this.count.text = String(state.cases.filter((e) => !e.solved).length);
    for (const { tool, art, hole } of this.slotArts) { art.view.visible = tool !== state.tool.active; hole.visible = tool === state.tool.active; }
  }

  /** Marks that show where and how, the same in every profession. */
  private guide(c: ReadonlyCase | null, m: Moment): void {
    const g = this.guides.clear();
    this.beatText.visible = false;
    const { move, time, state } = m;
    if (!c || !move) return;
    const held = move.tool === null || move.tool === state.tool.active;
    // Finding the right tool is tricky enough; what to do with it is always shown.
    const helped = state.level === 'easy' || state.time < state.helpUntil || move.tool !== null;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    switch (move.way) {
      case 'choose': case 'guess':
        move.at.forEach((p, i) => {
          if (this.art.bare?.(c)) return void g.circle(p.x, p.y, 40 + pulse * 4).stroke({ color: 0xffffff, width: 6, alpha: 0.75 });
          const lift = Math.sin(time * 3 + i) * 4;
          inkShape(g, wonkyBox(p.x - 68, p.y - 68 + lift, 136, 136, 24, 3), { fill: [0xfff3b0, 0xd6f7ff, 0xffd9ec, 0xe2ffd0][i % 4]!, line: 7, shade: true, lit: 0.95 });
          this.art.tile(g, c, i, p.x, p.y + lift, m);
        });
        return;
      case 'beat': {
        const p = move.at[0]!;
        // A ring closes in on the heart in the right rhythm.
        const t = this.pulse ?? (state.time / BEAT.ideal) % 1;
        g.circle(p.x, p.y, 74 + (1 - t) * 96).stroke({ color: 0xffffff, width: 5 + t * 9, alpha: 0.35 + t * 0.6 });
        const n = Math.round(c.parts[0]! * move.amount);
        this.beatText.visible = n > 0;
        this.beatText.text = String(n);
        this.beatText.position.set(p.x + 232, p.y - 40);
        this.beatText.scale.set(1 + Math.max(0, 0.3 - (state.time - state.beat.at)) * 1.4);
        return;
      }
      case 'press': {
        const [x, y, h] = [move.at[0]!.x > 0 ? -300 : 300, 250, 300];
        inkShape(g, wonkyBox(x - 27, y, 54, h, 24, 2), { fill: 0xffffff, line: 7 });
        g.roundRect(x - 17, y + 12 + (h - 24) * 0.02, 34, (h - 24) * (1 - GREEN_FROM), 12).fill(0x3fdc5a);
        const at = y + h - 14 - (h - 28) * Math.min(1, c.value);
        inkShape(g, [[x - 46, at - 14], [x + 22, at], [x - 46, at + 14]], { fill: 0xff3d8b, line: 5 });
        break;
      }
      case 'dial': {
        const [a, b] = [move.at[0]!, move.to![0]!];
        inkStroke(g, [[a.x, a.y], [(a.x + b.x) / 2, (a.y + b.y) / 2], [b.x, b.y]], 36, INK, 1);
        inkStroke(g, [[a.x, a.y], [(a.x + b.x) / 2, (a.y + b.y) / 2], [b.x, b.y]], 22, 0xe6ecff, 1);
        const k: Pt = [a.x + (b.x - a.x) * c.value, a.y + (b.y - a.y) * c.value];
        inkShape(g, ellipse(k[0], k[1], 44 + pulse * 3, 44 + pulse * 3, 26), { fill: Math.abs(c.value - c.target) < 0.07 ? 0x3fdc5a : 0xffd21f, line: 8, shade: true, lit: 0.85 });
        for (const s of [-1, 1]) inkStroke(g, [[k[0] + s * 10, k[1] - 12], [k[0] + s * 24, k[1]], [k[0] + s * 10, k[1] + 12]], 8, INK, 0.6);
        return;
      }
      case 'balance': case 'surf': case 'dig': return;
      case 'seek': {
        if (!held) return;
        if (move.strict) {
          const p = move.at[c.answers[0]!]!;
          for (const [width, color] of [[11, INK], [5, 0xffd21f]] as const) g.circle(p.x, p.y, 40 + pulse * 6).stroke({ color, width });
          if (c.parts[0]! > 0) progressRing(g, p.x, p.y, 58, c.parts[0]!);
          return;
        }
        // Warmer and warmer: rings round the tip that get faster and closer.
        const { x, y, down } = state.tool;
        if (!down) { const p = move.at.reduce((a, b) => ({ x: a.x + b.x / move.at.length, y: a.y + b.y / move.at.length }), { x: 0, y: 0 }); g.circle(p.x, p.y, 120 + pulse * 40).stroke({ color: 0xffffff, width: 7, alpha: 0.7 }); return; }
        for (let i = 0; i < 3; i++) { const t = (time * (0.6 + c.value * 2) + i / 3) % 1; const r = 44 + t * (120 - c.value * 60); g.circle(x, y, r).stroke({ color: INK, width: 12 + c.value * 6, alpha: (1 - t) * 0.8 }).circle(x, y, r).stroke({ color: c.value > 0.75 ? 0x3fdc5a : c.value > 0.4 ? 0xffd21f : 0xffffff, width: 5 + c.value * 6, alpha: 1 - t }); }
        if (c.parts[0]! > 0) progressRing(g, x, y, 70, c.parts[0]!);
        return;
      }
      default: break;
    }
    if (this.art.rings.includes(`${c.id}:${c.step}`)) c.parts.forEach((part, i) => { if (part < 1) progressRing(g, move.at[i]!.x, move.at[i]!.y, RING, part); });
    if (!helped || !held || this.art.quiet?.(c, move)) return;
    if (move.way === 'trace') {
      const first = c.parts.findIndex((p) => p < 1);
      for (let i = Math.max(1, first); i < move.at.length; i++) {
        const [a, b] = [move.at[i - 1]!, move.at[i]!];
        for (let k = 1; k <= 3; k++) g.circle(a.x + ((b.x - a.x) * k) / 4, a.y + ((b.y - a.y) * k) / 4, 6).fill(0xffffff).stroke({ color: INK, width: 3 });
      }
      move.at.forEach((p, i) => { if (i >= first) g.circle(p.x, p.y, i === first ? 17 + pulse * 7 : 13).fill(i === first ? 0xffd21f : 0xffffff).stroke({ color: INK, width: 5 }); });
      return;
    }
    if (move.way === 'fit') return move.to!.forEach((p, i) => { if (c.parts[i]! < 1) g.circle(p.x, p.y, 60 + pulse * 8).stroke({ color: 0xffd21f, width: 8, alpha: 0.9 }); });
    if (state.tool.working) return;
    if (move.way === 'turn') {
      const p = move.at[0]!;
      const r = Math.min(150, (move.reach ?? 300) * 0.6);
      const arc = [0, 0.3, 0.6, 0.9, 1.2].map((d): Pt => [p.x + Math.cos(time * 1.6 + d) * r, p.y + Math.sin(time * 1.6 + d) * r]);
      inkStroke(g, arc, 27, INK, 0.3);
      inkStroke(g, arc, 15, 0xffffff, 0.3);
      return;
    }
    c.parts.forEach((part, i) => {
      if (part >= 1) return;
      const p = move.slow ? handleOf(c, move, i) : move.at[i]!;
      if (move.way === 'pull') {
        const q = move.to![i]!;
        const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const [dx, dy] = [(q.x - p.x) / len, (q.y - p.y) / len];
        const o = 52 + ((time * 60) % 34);
        const at = (a: number, b: number): Pt => [p.x + dx * (o + a) - dy * b, p.y + dy * (o + a) + dx * b];
        inkShape(g, [at(0, -9), at(26, -9), at(26, -22), at(54, 0), at(26, 22), at(26, 9), at(0, 9)], { fill: 0xffd21f, line: 5 });
      } else g.circle(p.x, p.y, 50 + pulse * 10).stroke({ color: 0xffffff, width: 7, alpha: 0.85 });
    });
  }

  private drawPointer(state: ReadonlyClinicState): void {
    const g = this.pointer.clear();
    const { time } = this;
    const pulse = 0.5 + 0.5 * Math.sin(time * 9);
    if (state.phase === 'over') for (const c of state.cases) {
      const { at, r } = this.clinic.plan.zones[c.zone]!;
      if (c.solved) continue;
      const beat = 1 + Math.sin(time * 5 + at.x) * 0.07;
      inkShape(g, starPoly(at.x, at.y, 11, r * 0.92 * beat, r * 0.66 * beat, time * 0.5), { fill: 0xff3d3d, line: 7 });
      g.poly(flat(starPoly(at.x, at.y, 11, r * 0.66 * beat, r * 0.5 * beat, time * 0.5))).fill(0xffd21f);
      g.poly(flat(wonkyBox(at.x - r * 0.09, at.y - r * 0.36, r * 0.18, r * 0.4, 5, 1))).fill(INK).circle(at.x, at.y + r * 0.22, r * 0.11).fill(INK);
    }
    if (state.time >= state.helpUntil) return;
    const next = this.clinic.next();
    if (!next) return;
    const spots: [Pt, number][] = [[[next.at.x, next.at.y], next.kind === 'enter' ? this.clinic.plan.zones[next.zone]!.r : 58]];
    // Where there is a choice every picture is right, and a riddle is only given away on request.
    if (next.kind === 'move' && (next.move.way === 'choose' || ((next.move.way === 'guess' || (next.move.way === 'seek' && !next.move.strict)) && !state.asked))) spots.splice(0, 1, ...next.move.at.map((p): [Pt, number] => [[p.x, p.y], 58]));
    if (next.kind === 'move' && next.move.tool && state.tool.active !== next.move.tool) { const slot = this.slots.find((e) => e.tool === next.move.tool); if (slot) spots.push([centre(slot.rect), 62]); }
    for (const [[x, y], r] of spots) {
      const size = r + pulse * 14;
      const star = flat(starPoly(x, y, 14, size + 20, size + 4, time * 0.8));
      g.poly(star).stroke({ color: INK, width: 15 });
      g.poly(star).stroke({ color: pulse > 0.5 ? 0xffffff : 0xffd21f, width: 8 });
    }
  }
}

/** A plain tiled wall and a floor. */
export function tiledRoom(g: Graphics, half: number, color: number, floor = 850): void {
  g.rect(-half, -200, 2 * half, 1500).fill(color);
  const line = mix(color, 0xffffff, 0.22);
  for (let x = -Math.ceil(half / 120) * 120; x < half; x += 120) g.moveTo(x, -200).lineTo(x, floor + 10).stroke({ color: line, width: 5 });
  for (let y = 40; y < floor; y += 120) g.moveTo(-half, y).lineTo(half, y).stroke({ color: line, width: 5 });
  g.rect(-half, floor, 2 * half, 500).fill(mix(color, INK, 0.28));
}
