import { laidOut } from '../core/level';
import { LAID_SCALE } from './layout';
import { FINGER, NoteSign, SECRET, type Sign, toolSign } from './note-sign';
import { Container, Graphics } from 'pixi.js';
import { type Hearing, BELLY, type BellyEvent, type BellyTool, CURES, EXIT, MOUTH, PREP, RIM, type ReadonlyBellyState, SWITCH, type TroubleId, fireAt, nextCure, stepOf } from '../core/belly';
import { Salon } from '../core/salon';
import type { SalonMood } from '../core/salon';
import type { Head } from '../core/salon-head';
import { type BellyLayout, createBellyLayout } from './belly-layout';
import { BELLY_TOOL_NAMES, BellyToolArt, drawFire, drawItem, sparkle } from './belly-tools';
import { centre, label, helpButton } from './controls';
import { Fx } from './fx';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, progressRing, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { SalonHeadView } from './salon-head';
import { type Press, HandView, TRAY_COLORS } from './tools';

export const TROUBLE_NAMES: Record<TroubleId, string> = { bloat: 'Blähbauch', swallowed: 'Etwas verschluckt', heartburn: 'Sodbrennen', blocked: 'Verstopfung', rumble: 'Bauchgrummeln', breath: 'Atemtest' };
export const COMPLAINTS: Record<TroubleId, string> = {
  bloat: '„Mein Bauch ist ein Ballon!“', swallowed: '„Ups. Runtergeschluckt statt gespielt!“', heartburn: '„In mir wohnt ein Drache!“', blocked: '„Das Klo hat mich vergessen.“', rumble: '„Da drin knurrt ein Bär!“', breath: '„Milch macht mir ein Blubberbad!“',
};
const FOUND: Record<TroubleId, string> = {
  bloat: 'Blubb! Lauter Luft im Darm.', swallowed: 'Da ist ja was! Das gehört nicht in den Magen.', heartburn: 'Zisch! Die Magensäure spuckt Feuer.', blocked: 'Knarz! Da steckt etwas fest.', rumble: 'Grrr! Da hat jemand schlechte Laune.', breath: 'Schluck! Und jetzt pusten.',
};
const FACTS: Record<TroubleId, string> = {
  bloat: 'Geschafft! Jeder Mensch pupst etwa 10 bis 20 Mal am Tag.', swallowed: 'Gerettet! Batterie oder Magnet verschluckt? Sofort ins Krankenhaus!', heartburn: 'Gelöscht! Magensäure hilft beim Verdauen, solange sie unten bleibt.',
  blocked: 'Plumps! Trinken, Obst und Bewegung halten den Darm in Schwung.', rumble: 'Ruhe im Bauch! Beim Knurren wandern Luft und Saft durch den Darm.',
  breath: 'Prall gefüllt! In der Atemluft kann man messen, wie der Bauch Zucker verdaut.',
};
export const CURE_TEXT: Record<BellyTool, string> = {
  stethoscope: 'Horch den Bauch ab! Wo sind die Wellen am wildesten?', xray: 'Röntgen: Halt das Gerät über den Magen!', massage: 'Reib im Uhrzeigersinn um den Nabel!', meter: 'Pupsometer unten hinhalten!', rod: 'Angeln: Haken ansetzen und bis zum Mund ziehen!',
  foam: 'Lösch jede Flamme im Magen!', plum: 'Drei Pflaumen in den Mund! Die flutschen.', tea: 'Ein Schluck Kamillentee in den Mund!', bottle: 'Wärmflasche ruhig auflegen!',
  juice: 'Zwei Schluck Testsaft in den Mund!', balloon: 'Halt den Ballon an den Mund: tief pusten!',
};
const FUNNY = ['„Hihi, das kitzelt!“', '„Was wird das denn?“', '„Das ist mein Bauch, kein Spielplatz!“', '„Huch, ist das kalt!“'] as const;
const PREP_TEXT = { cheeks: 'Vorhang auf! Zieh die Po-Backen auseinander.', gel: 'Gleitgel drauf, dann flutscht es. Halt gedrückt!', light: 'Kameralicht an! Tipp auf die Kamera.' } as const;
const COLUMN_TITLE = 'Mir geht es so …';
const HEAD_SIZE = 0.42;
/** What is to be heard, for eyes. */
const SOUND_WORDS: Record<TroubleId, string> = { bloat: 'Blubb!', swallowed: 'Klonk!', heartburn: 'Zisch!', blocked: 'Knarz!', rumble: 'Grrrr!', breath: 'Fffft!' };

/** The tummy practice on the screen. */
export class BellyScene {
  readonly view = new Container();
  layout: BellyLayout;
  resting = false;
  /** The button that sets off the tool. */
  set trigger(trigger: Press) { this.hand.trigger = trigger; }
  /** Less shaking wanted. */
  calm = false;
  private readonly room = new Graphics();
  private readonly patient = new Container();
  private readonly body = new Graphics();
  private readonly skin = new Graphics();
  private readonly inside = new Graphics();
  private readonly behind = new Graphics();
  private readonly headSlot = new Container();
  private readonly fx = new Fx();
  private readonly hud = new Container();
  private readonly pointer = new Graphics();
  private readonly hand = new HandView((id: BellyTool) => new BellyToolArt(id));
  private readonly model = new Salon(1).state;
  private head: SalonHeadView | null = null;
  private seated: unknown = null;
  private mood: { is: SalonMood; until: number } = { is: 'calm', until: 0 };
  private time = 0;
  private note = { text: '', until: 0 };
  private lines = 0;
  private rest = 0;
  private jelly = 0;
  private wave = 0;
  private readonly soundWord = label('', 78, 'Bangers', 0xffffff);
  private listKey = '';
  private readonly list = new Container();
  private rows: { bar: Graphics; done: Graphics; w: number }[] = [];
  private captionText = label('', 27);
  private captionBox = new Container();
  private sign!: NoteSign;
  private speaker = new Graphics();
  private count = label('0', 50, 'Bangers');
  private work = new Container();
  private slots: { tool: BellyTool; art: BellyToolArt; hole: Graphics }[] = [];
  private readableNote = false;

  constructor(width: number, compact: boolean) {
    this.layout = createBellyLayout(width, compact);
    this.patient.addChild(this.headSlot, this.body, this.skin, this.inside);
    this.soundWord.style.stroke = { color: INK, width: 15, join: 'round' };
    this.view.addChild(this.room, this.patient, this.behind, this.hud, this.hand.view, this.soundWord, this.fx.view, this.pointer);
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
    this.layout = createBellyLayout(width, compact, this.laid);
    this.buildHud();
    this.caption(hint);
  }

  /** Shows only the tools that are needed right now. */
  lean = false;
  private laid: BellyTool[] | null = null;
  private layOut(state: ReadonlyBellyState): void {
    const laid = this.lean ? laidOut(nextCure(state)?.step.tool, state.tool.active) : null;
    if (laid?.join() === this.laid?.join()) return;
    this.laid = laid;
    this.resize(this.layout.width, this.layout.compact);
  }

  /** What is needed next, as a picture for the note. */
  private needed(state: ReadonlyBellyState): Sign | null {
    if (state.phase === 'prep') return FINGER;
    const tool = nextCure(state)?.step.tool;
    if (!tool) return null;
    return state.level === 'tricky' && state.time >= state.helpUntil && tool !== state.tool.active ? SECRET : toolSign(tool, () => new BellyToolArt(tool));
  }

  private say(text: string, seconds = 3.2): void {
    this.note = { text, until: this.time + seconds };
  }
  private feel(is: SalonMood, seconds: number): void {
    this.mood = { is, until: this.time + seconds };
  }

  handle(event: BellyEvent, state: ReadonlyBellyState): void {
    const { x, y } = state.tool;
    switch (event.type) {
      case 'patientArrived': if (state.troubles[0]) this.say(COMPLAINTS[state.troubles[0].id], 3.4); break;
      case 'toolTaken': this.say(`${BELLY_TOOL_NAMES[event.tool]}!`, 1.2); break;
      case 'heard': {
        const t = state.troubles.find((entry) => entry.id === event.trouble);
        if (!t || event.near <= 0.3) break;
        if (event.near <= 0.72) this.say('Da war was! Such weiter.', 1.2);
        else if (stepOf(t)?.tool === 'stethoscope') this.say(state.tool.working ? 'Genau hier! Bleib drauf, bis der Ring voll ist.' : 'Ganz nah! Nur noch ein kleines Stück …', 1.2);
        else this.say(t.step === 0 ? 'Da klappert etwas! Das muss man sehen, nicht hören.' : `${TROUBLE_NAMES[t.id]}, das wissen wir schon. Was hilft?`, 2.4);
        break;
      }
      case 'found': this.say(FOUND[event.trouble], 3); this.fx.burst('star', 8, x, y, { speed: 300, gravity: 150, life: 0.7 }); this.jelly = 1; break;
      case 'stepDone': this.fx.burst('star', 6, x, y, { speed: 260, gravity: 150, life: 0.6 }); break;
      case 'solved':
        this.say(FACTS[event.trouble], 6);
        this.feel('happy', 2.4);
        this.jelly = 1;
        this.fx.burst('confetti', 22, 0, 380, { speed: 560, life: 1.5 });
        if (event.trouble === 'blocked') this.fx.burst('puff', 20, EXIT.x, EXIT.y, { speed: 420, gravity: 0, life: 0.9, tint: 0xb08a5a });
        break;
      case 'farted':
        this.jelly = 0.7;
        this.feel('giggle', 0.9);
        this.fx.burst('puff', 9, EXIT.x, EXIT.y, { angle: Math.PI / 2, spread: 2.6, speed: 360, gravity: -120, life: 0.9, scale: 1.3, tint: 0xb8f06a });
        break;
      case 'fed': this.feel('happy', 0.8); this.fx.burst('water', 6, MOUTH.x, MOUTH.y, { speed: 220, life: 0.5, tint: event.tool === 'plum' ? 0xb14dff : 0xffc84a }); break;
      case 'doused': this.fx.burst('foam', 12, x, y, { speed: 260, life: 0.8 }); break;
      case 'wrongWay': this.say('Andersrum! Im Uhrzeigersinn, so wie der Darm läuft.', 2.6); break;
      case 'funny': this.say(FUNNY[this.lines++ % FUNNY.length]!, 2); this.feel('giggle', 1.2); this.jelly = 0.5; break;
      case 'allSolved': this.feel('happy', 3); break;
      case 'prepared': this.fx.burst('star', 10, x, y, { speed: 340, gravity: 100, life: 0.7 }); break;
      default: break;
    }
  }

  private caption(text: string): void {
    if (this.captionText.text === text) return;
    this.captionText.text = text;
    this.sign.fit();
  }

  private buildHud(): void {
    this.hud.removeChild(this.list);
    for (const c of this.hud.removeChildren()) c.destroy({ children: true });
    this.listKey = '';
    const { counter, help, caption, tray, slots, compact } = this.layout;
    const corner = new Graphics();
    const size = counter.h / 88;
    const [kx, ky] = centre(counter);
    inkShape(corner, wonkyBox(counter.x, counter.y, counter.w, counter.h, 20 * size, 3), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.95 });
    inkShape(corner, ellipse(kx, ky, 42 * size, 33 * size, 26), { fill: 0xffc9a3, line: 6, shade: true, lit: 0.86 });
    this.count = label('0', 50 * size, 'Bangers');
    this.count.position.set(kx, ky - 2);
    const q = helpButton(help);
    this.captionBox = new Container();
    this.captionBox.position.set(...centre(caption));
    this.captionBox.rotation = -0.02;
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
    this.captionBox.addChild(paper, this.sign.view, this.captionText, i);

    this.work = new Container();
    const shelf = new Graphics();
    inkShape(shelf, wonkyBox(tray.x, tray.y, tray.w, tray.h + 240, 34, 4), { fill: 0xb9c5f5, line: 9 });
    inkShape(shelf, wonkyBox(tray.x + 12, tray.y + 14, tray.w - 24, tray.h + 230, 24, 3), { fill: 0xe6ecff, line: 4 });
    inkShape(shelf, wonkyBox(-126, tray.y - 22, 252, 44, 14, 4), { fill: TRAY_COLORS[3], line: 6 });
    this.work.addChild(shelf, Object.assign(label('Bauchpraxis', 30, 'Bangers'), { x: 0, y: tray.y - 2 }));
    this.slots = slots.map(({ tool, rect }) => {
      const box = new Container();
      box.position.set(...centre(rect));
      box.scale.set(Math.min(compact ? 1.3 : 1, rect.w / 134));
      const hole = new Graphics();
      hole.poly(flat(wonkyBox(-62, -31, 124, 60, 26, 3))).fill(0xa9b5ea).stroke({ color: INK, width: 4 });
      inkStroke(hole, [[0, -25], [0, -3]], 10, INK, 1);
      hole.poly([-17, -7, 17, -7, 0, 15]).fill(INK);
      const art = new BellyToolArt(tool);
      art.update(0, false, 0);
      art.view.scale.set(compact ? 0.4 : 0.36);
      art.view.rotation = -1.24;
      art.view.position.set(-44, compact ? -30 : -24);
      const text = label(BELLY_TOOL_NAMES[tool], 23);
      text.scale.set(Math.min(1, (rect.w / box.scale.x - 8) / text.width));
      text.position.set(0, compact ? 38 : 47);
      if (this.laid) {
        box.scale.set(LAID_SCALE);
        art.view.position.y += 18;
        text.visible = false;
      }
      box.addChild(hole, art.view, text);
      this.work.addChild(box);
      return { tool, art, hole };
    });
    this.hud.addChild(this.work, this.captionBox, corner, this.count, q, this.list);
  }

  private buildList(state: ReadonlyBellyState): void {
    for (const c of this.list.removeChildren()) c.destroy({ children: true });
    const { list: box, compact } = this.layout;
    const k = Math.min(1.7, box.w / 286);
    const head = compact ? 66 : 52;
    const rowH = compact ? 108 : 96;
    const g = new Graphics();
    const h = head + state.troubles.length * rowH + 14;
    inkShape(g, [[box.x + 8, box.y + 80], [box.x - 50, box.y + 118], [box.x + 8, box.y + 136]], { fill: 0xffffff, line: 8 });
    inkShape(g, wonkyBox(box.x, box.y, box.w, h, 32, 4), { fill: 0xffffff, line: 8 });
    g.poly([box.x + 14, box.y + 84, box.x - 40, box.y + 117, box.x + 14, box.y + 132]).fill(0xffffff);
    this.list.addChild(g, Object.assign(label(COLUMN_TITLE, 29 * Math.min(k, 1.5), 'Bangers'), { x: box.x + box.w / 2, y: box.y + head / 2 + 5 }));
    this.rows = state.troubles.map((t, i) => {
      const row = new Container();
      row.position.set(box.x + box.w / 2, box.y + head + (i + 0.5) * rowH);
      const [w, hh] = [box.w - 24, rowH - 8];
      const plate = new Graphics();
      inkShape(plate, wonkyBox(-w / 2, -hh / 2, w, hh, 14, 2), { fill: t.step > 0 || t.solved ? 0xfff3b0 : 0xe6ecff, line: 4 });
      const bar = new Graphics();
      // Its name is only known once it has been found.
      const text = label(t.step > 0 || t.solved ? TROUBLE_NAMES[t.id] : COMPLAINTS[t.id], 24 * Math.min(k, 1.6));
      Object.assign(text.style, { wordWrap: true, wordWrapWidth: w - 66, lineHeight: 26 * Math.min(k, 1.6) });
      text.x = -20;
      text.scale.set(Math.min(1, (w - 66) / text.width, (hh - 16) / text.height));
      const done = new Graphics();
      done.position.set(w / 2 - 26, 0);
      inkStroke(done, [[-15, 0], [-4, 14], [18, -18]], 21, INK, 0.7);
      inkStroke(done, [[-14, 0], [-4, 12], [17, -16]], 10, 0x3fdc5a, 0.7);
      row.addChild(plate, bar, text, done);
      this.list.addChild(row);
      return { bar, done, w };
    });
  }

  private drawRoom(state: ReadonlyBellyState): void {
    const g = this.room.clear();
    const color = state.head.look.background;
    const half = this.layout.width / 2 + 40;
    // A tiled wall and posters no one wants to look at
    for (let x = -Math.ceil(half / 120) * 120; x < half; x += 120) g.moveTo(x, -200).lineTo(x, 860).stroke({ color: mix(color, 0xffffff, 0.22), width: 5 });
    for (let y = 40; y < 860; y += 120) g.moveTo(-half, y).lineTo(half, y).stroke({ color: mix(color, 0xffffff, 0.22), width: 5 });
    g.rect(-half, 850, 2 * half, 300).fill(mix(color, INK, 0.28));
  }

  private drawPatient(state: ReadonlyBellyState, dt: number): void {
    const { look } = state.head;
    const { time } = this;
    this.jelly *= Math.exp(-dt * 4);
    const bloat = state.troubles.find((t) => t.id === 'bloat' && !t.solved);
    const air = bloat ? 1 - (bloat.step > 1 ? 1 : bloat.step === 1 ? bloat.progress : 0) : 0;
    const wob = Math.sin(time * 21) * this.jelly;
    const breath = Math.sin(time * 1.7) * 0.012;
    const [sx, sy] = [1 + air * 0.13 + wob * 0.035 + breath, 1 + air * 0.1 - wob * 0.035 + breath];
    const gown = 0x9fe0ff;
    const b = this.body.clear();
    inkShape(b, smooth([[-150, 330], [0, 318], [150, 330], [318, 400], [392, 560], [400, 800], [380, 1040], [-380, 1040], [-400, 800], [-392, 560], [-318, 400]], true, 6), { fill: gown, line: 9, shade: true, lit: 0.95 });
    for (const s of [-1, 1]) {
      inkShape(b, smooth([[s * 318, 420], [s * 400, 470], [s * 440, 640], [s * 418, 800], [s * 356, 804], [s * 352, 640]], true, 6), { fill: gown, line: 8, shade: true, lit: 0.9 });
      inkShape(b, smooth([[s * 352, 790], [s * 424, 788], [s * 430, 850], [s * 392, 884], [s * 348, 850]], true, 6), { fill: look.skin, line: 7 });
    }
    for (const [x, y] of [[-240, 380], [-330, 560], [236, 384], [334, 566], [-354, 720], [352, 724]] as const) b.poly(flat(starPoly(x, y, 5, 17, 8, x))).fill(0xffffff);
    // Trunks with hearts
    inkShape(b, smooth([[-330, 742], [0, 822], [330, 742], [350, 1040], [-350, 1040]], true, 6), { fill: 0xff5fae, line: 8 });
    const g = this.skin.clear();
    inkShape(g, ellipse(BELLY.x, BELLY.y, BELLY.rx * sx, BELLY.ry * sy, 48), { fill: look.skin, line: 9, shade: true, lit: 0.93, anchor: [0.35, 0.3] });
    inkStroke(g, [[-14, BELLY.y + 46], [0, BELLY.y + 60 + wob * 8], [16, BELLY.y + 44]], 13, shadeOf(look.skin, 0.6), 0.3);
    g.ellipse(2, BELLY.y + 40, 13, 9).fill(shadeOf(look.skin, 0.5));
    inkStroke(g, [[-190, 420], [-120, 368], [-30, 350]], 22, mix(look.skin, 0xffffff, 0.55), 0.1);
    if (look.kind === 'man') for (let i = 0; i < 14; i++) { const [x, y] = [((i * 67) % 210) - 105, BELLY.y + 96 + ((i * 41) % 110)]; inkStroke(g, [[x, y], [x + 5, y + 9], [x + 2, y + 19]], 5, shadeOf(look.hairColor, 0.3), 0.3); }
    this.drawInside(state);
  }

  /** What was found becomes visible, as if the belly had a window. */
  private drawInside(state: ReadonlyBellyState): void {
    const g = this.inside.clear();
    const { time } = this;
    const { tool } = state;
    const known = state.troubles.filter((t) => t.step > 0 && !t.solved);
    const stomach = known.some((t) => t.id === 'swallowed' || t.id === 'heartburn');
    const { x: mx, y: my } = CURES.heartburn.at;
    if (stomach) {
      inkShape(g, smooth([[mx - 40, my - 118], [mx - 8, my - 118], [mx + 6, my - 76], [mx + 84, my - 92], [mx + 126, my - 30], [mx + 108, my + 62], [mx + 30, my + 98], [mx - 66, my + 84], [mx - 122, my + 96], [mx - 118, my + 60], [mx - 80, my + 34], [mx - 84, my - 24], [mx - 46, my - 70]], true, 7), { fill: 0xff9fae, line: 8, shade: true, lit: 0.92 });
      g.poly(flat(smooth([[mx - 78, my + 30], [mx, my + 22 + Math.sin(time * 3) * 5], [mx + 108, my + 34], [mx + 92, my + 62], [mx + 26, my + 86], [mx - 60, my + 72]], true, 6))).fill(0xc9e84a);
    }
    for (const t of known) {
      const { x, y } = CURES[t.id].at;
      const step = stepOf(t);
      // The juice fizzes in the belly and wants up.
      if (t.id === 'breath') for (let i = 0; i < 7; i++) { const up = (time * 0.35 + i / 7) % 1; const r = 13 + (i % 3) * 7; inkShape(g, ellipse(60 + Math.sin(i * 2.3 + up * 5) * 80, 640 - up * 330, r, r, 18), { fill: 0xffc27a, line: 5, shade: true, lit: 0.8 }); }
      else if (t.id === 'heartburn') t.spots.forEach((left, i) => { if (left > 0) { const p = fireAt(i); drawFire(g, p.x, p.y, left, time + i); } });
      else if (t.id === 'swallowed') {
        const up = step?.way === 'lift' ? t.progress : 0;
        const [ix, iy] = [x + (MOUTH.x - x) * up, y + 20 + (MOUTH.y - y) * up];
        drawItem(g, state.item, ix, iy + Math.sin(time * 2.4) * 5 * (1 - up), 0.95);
      } else if (t.id === 'bloat') for (let i = 0; i < 6; i++) {
        const r = (30 + (i % 3) * 11) * (step?.way === 'circle' ? 1 - t.progress * 0.8 : 0.35);
        inkShape(g, ellipse(x + Math.cos(i * 1.9 + time * 0.5) * 76, y + Math.sin(i * 2.4 + time * 0.6) * 62, r, r, 20), { fill: 0xb8f06a, line: 5, shade: true, lit: 0.8 });
      } else if (t.id === 'blocked') {
        for (const [w, c] of [[86, INK], [70, 0xff9fae]] as const) inkStroke(g, [[x - 130, y + 60], [x - 60, y + 24], [x, y], [x + 40, y - 70], [x + 20, y - 130]], w, c, 0.9);
        const k = step?.way === 'circle' ? 1 - t.progress * 0.45 : 1;
        inkShape(g, smooth([[-46, 30], [-50, 2], [-22, -10], [-24, -30], [2, -52], [22, -30], [22, -10], [50, 2], [46, 32]], true, 6).map(([a, b]): Pt => [x + a * k, y + b * k]), { fill: 0x8a5a2b, line: 7, shade: true, lit: 0.86 });
        for (const s of [-1, 1]) { g.circle(x + s * 14 * k, y - 2, 10 * k).fill(0xffffff).stroke({ color: INK, width: 4 }); g.circle(x + s * 14 * k, y, 4 * k).fill(INK); }
        inkStroke(g, [[x - 14, y + 20], [x, y + 14], [x + 14, y + 20]], 6, INK, 0.4);
      } else {
        const cross = step?.tool === 'bottle' ? 1 - t.progress : 1;
        const j = Math.sin(time * 34) * 4 * cross;
        inkShape(g, starPoly(x + j, y, 12, 84, 62, time * 0.4), { fill: mix(0x9fd8ff, 0x7d5bd0, cross), line: 7 });
        for (const s of [-1, 1]) { g.circle(x + s * 24 + j, y - 8, 14).fill(0xffffff).stroke({ color: INK, width: 5 }); g.circle(x + s * 22 + j, y - 5, 6).fill(INK); inkStroke(g, [[x + s * 42 + j, y - 34], [x + s * 24 + j, y - 26 + cross * 4], [x + s * 10 + j, y - 26 + cross * 10]], 9, INK, 0.4); }
        inkStroke(g, [[x - 20 + j, y + 30], [x + j, y + 34 - cross * 14], [x + 22 + j, y + 30]], 9, INK, 0.4);
      }
    }
    if (tool.active === 'massage' && state.troubles.some((t) => stepOf(t)?.way === 'circle')) {
      // Which way round
      for (let i = 0; i < 3; i++) {
        const from = time * 1.1 + (i / 3) * Math.PI * 2;
        const at = (a: number, r = 1): Pt => [BELLY.x + Math.cos(a) * BELLY.rx * 0.64 * r, BELLY.y + Math.sin(a) * BELLY.ry * 0.64 * r];
        const arc = [0, 0.3, 0.6, 0.9, 1.2].map((d) => at(from + d));
        inkStroke(g, arc, 27, INK, 0.3);
        inkStroke(g, arc, 15, 0xffffff, 0.3);
        inkShape(g, [at(from + 1.52), at(from + 1.16, 1.2), at(from + 1.16, 0.8)], { fill: 0xffffff, line: 5 });
      }
    }
    if (tool.active === 'xray') this.drawXray(state);
    if (state.hears) this.drawWaves(state.hears, this.earRadius(state));
    if (tool.active === 'xray' && tool.working) progressRing(g, tool.x, tool.y, 124, state.troubles.find((t) => stepOf(t)?.tool === 'xray')?.progress ?? 0);
  }

  /** A finger that listens hides more than the stethoscope does. */
  private earRadius({ hears, tool }: ReadonlyBellyState): number {
    return hears && Math.hypot(hears.x - tool.x, hears.y - tool.y) > 1 ? 112 : 72;
  }

  /** From cold to hot and faster the closer it is; never where to go. Pale if staying here is of no use. */
  private drawWaves({ x, y, near, findable, heard }: Hearing, r: number): void {
    const color = findable ? mix(0x3a7bff, 0xff3030, near) : 0x8f8aa8;
    for (let i = 0; i < 3; i++) {
      const t = (this.wave + i / 3) % 1;
      this.inside.circle(x, y, r - 20 + t * (50 + near * 70)).stroke({ color, width: (6 + near * 9) * (1 - t), alpha: (0.6 + near * 0.4) * (1 - t) });
    }
    progressRing(this.inside, x, y, r, heard);
  }

  private showSound(state: ReadonlyBellyState, dt: number): void {
    const { hears } = state;
    const near = hears?.near ?? 0;
    this.wave += dt * (0.5 + near * near * (this.calm ? 1 : 2.6));
    const word = hears?.trouble ? SOUND_WORDS[hears.trouble] : '';
    this.soundWord.visible = word !== '';
    if (!word || !hears) return;
    this.soundWord.tint = hears.findable ? 0xffffff : 0xc4c0d6;
    if (this.soundWord.text !== word) this.soundWord.text = word;
    // The belly quivers as a whole, or it would give the place away.
    if (!this.calm) this.jelly = Math.max(this.jelly, (near - 0.3) * 0.5);
    this.soundWord.scale.set(0.35 + near * 0.75 + (this.calm ? 0 : Math.sin(this.wave * Math.PI * 2) * 0.05));
    this.soundWord.rotation = -0.1;
    this.soundWord.position.set(hears.x, hears.y - this.earRadius(state) - 40 - near * 24);
  }

  private drawXray(state: ReadonlyBellyState): void {
    const g = this.inside;
    const { x, y, down } = state.tool;
    if (!down) return;
    const r = 106;
    g.poly(flat(ellipse(x, y, r, r, 40))).fill(0x123a44);
    const inside = (px: number, py: number): boolean => Math.hypot(px - x, py - y) < r - 14;
    const bone = 0xd9fbff;
    for (let i = 0; i < 9; i++) { const py = 330 + i * 50; if (inside(0, py)) g.poly(flat(wonkyBox(-17, py - 17, 34, 32, 9, 1))).fill(bone); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const a = (k / 12) * 1.5; const [px, py] = [s * (30 + Math.sin(a) * 200), 370 + i * 46 + (1 - Math.cos(a)) * 46]; if (inside(px, py)) g.circle(px, py, 8).fill(bone); }
    const catchable = state.troubles.find((t) => t.id === 'swallowed' && !t.solved);
    const at = CURES.swallowed.at;
    if (catchable && inside(at.x, at.y + 10)) drawItem(g, state.item, at.x, at.y + 10, 0.95);
    sparkle(g, x + 52, y - 58, 17 + Math.sin(this.time * 6) * 4);
  }

  /** Curtain up for the camera. */
  private drawBehind(state: ReadonlyBellyState): void {
    const g = this.behind.clear();
    const on = state.phase === 'prep' || state.phase === 'done';
    this.behind.visible = on;
    if (!on) return;
    const { time } = this;
    const { step, progress } = state.prep;
    const skin = state.head.look.skin;
    const apart = step === 0 ? progress * 0.8 : 1;
    const enter = Math.min(1, (state.time - (state.phase === 'prep' ? state.since : -9)) * 2.4);
    const top = (1 - enter) * 900;
    // Gown on both sides like a curtain
    inkShape(g, smooth([[-470, 120 + top], [0, 60 + top], [470, 120 + top], [540, 1100 + top], [-540, 1100 + top]], true, 6), { fill: 0x9fe0ff, line: 9, shade: true, lit: 0.95 });
    for (const [x, y] of [[-400, 230], [390, 250], [-440, 700], [440, 690], [-250, 140], [240, 142]] as const) g.poly(flat(starPoly(x, y + top, 5, 20, 9, x))).fill(0xffffff);
    const deep = mix(skin, 0xa03a4a, 0.45);
    inkShape(g, ellipse(0, RIM.y + top, 190, 250, 40), { fill: deep, line: 0 });
    if (apart > 0.15) {
      const r = 62 * apart;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; inkStroke(g, [[Math.cos(a) * r, RIM.y + top + Math.sin(a) * r], [Math.cos(a) * r * 1.9, RIM.y + top + Math.sin(a) * r * 1.9]], 10, mix(skin, 0x7a1f3a, 0.8), 0.2); }
      inkShape(g, ellipse(0, RIM.y + top, r, r, 28), { fill: 0xe0708a, line: 6 });
      inkShape(g, ellipse(0, RIM.y + top, r * 0.45, r * 0.45, 24), { fill: 0x2b0b33, line: 4 });
      const gel = step === 1 ? progress : step > 1 ? 1 : 0;
      if (gel > 0) for (let i = 0; i < 7; i++) { const a = i * 0.9; const q = 15 + (i % 3) * 7; if (i / 7 < gel) inkShape(g, ellipse(Math.cos(a) * r * 0.95, RIM.y + top + Math.sin(a) * r * 0.95, q, q * 0.85, 16), { fill: 0xb8f4ff, line: 4, shade: 0x7ad0ee, lit: 0.75 }); }
    }
    for (const s of [-1, 1]) {
      const wob = step === 0 && !state.tool.down ? Math.sin(time * 3) * 6 : 0;
      const x = s * (172 + apart * 116 + wob);
      inkShape(g, smooth([[x - s * 172, RIM.y - 150 + top], [x - s * 60, RIM.y - 256 + top], [x + s * 120, RIM.y - 220 + top], [x + s * 204, RIM.y - 30 + top], [x + s * 170, RIM.y + 190 + top], [x - s * 20, RIM.y + 256 + top], [x - s * 158, RIM.y + 150 + top], [x - s * 178 * (1 - apart * 0.14), RIM.y + top]], true, 8), { fill: skin, line: 10, shade: true, lit: 0.92, anchor: [s < 0 ? 0.3 : 0.6, 0.25] });
      inkStroke(g, [[x + s * 20, RIM.y - 190 + top], [x + s * 90, RIM.y - 150 + top], [x + s * 130, RIM.y - 80 + top]], 21, mix(skin, 0xffffff, 0.6), 0.1);
      // Blushing down here as well
      g.ellipse(x + s * 20, RIM.y + 90 + top, 52, 34).fill({ color: 0xff5f7a, alpha: 0.3 });
    }
    if (step === 0) for (const s of [-1, 1]) { const d = 40 + Math.abs(Math.sin(time * 4)) * 36; inkShape(g, ([[0, -16], [46, -16], [46, -40], [92, 0], [46, 40], [46, 16], [0, 16]] as Pt[]).map(([a, b]): Pt => [s * (a + d), RIM.y + b + top]), { fill: 0xffd21f, line: 7 }); }
    if (step === 1) {
      // The tube shows where it belongs until a finger takes it.
      if (!state.tool.down) g.circle(0, RIM.y + top, 96 + Math.sin(time * 6) * 10).stroke({ color: 0xffd21f, width: 12 });
      const { x, y } = state.tool.down ? state.tool : { x: 0, y: RIM.y + 60 + Math.abs(Math.sin(time * 3)) * 34 };
      inkShape(g, smooth([[x - 16, y + 10], [x + 16, y + 10], [x + 60, y + 90], [x + 66, y + 240], [x - 66, y + 240], [x - 60, y + 90]], true, 5), { fill: 0x19d3b0, line: 8, shade: true, lit: 0.88 });
    }
    if (step >= 2 || state.phase === 'done') {
      const lit = state.phase === 'done';
      const { x, y } = SWITCH;
      if (!lit) g.circle(x, y + top, 104 + Math.sin(time * 6) * 9).stroke({ color: 0xffd21f, width: 12 });
      inkShape(g, ellipse(x, y + top, 76, 73, 34), { fill: 0x5fd0ff, line: 9, shade: true, lit: 0.86 });
      inkShape(g, ellipse(x, y + 3 + top, 45, 44, 28), { fill: lit ? 0xfff27a : 0x2b2147, line: 6 });
      for (const s of [-1, 1]) inkShape(g, ellipse(x + s * 66, y - 50 + top, 19, 19, 18), { fill: 0xffd21f, line: 6 });
    }
  }

  private phase = '';
  private words(state: ReadonlyBellyState): string {
    if (state.phase === 'relief') return `Der Bauch ist wieder froh.${state.alone ? '' : ' Jetzt fahren wir mit der Kamera hinein!'}`;
    if (state.phase === 'prep') return PREP_TEXT[PREP[state.prep.step] ?? 'light'];
    const next = nextCure(state);
    if (!next) return 'Auf geht es!';
    if (state.level === 'tricky' && state.time >= state.helpUntil) {
      const t = state.troubles[next.trouble]!;
      return t.step > 0 ? `${TROUBLE_NAMES[t.id]}. Was hilft da?` : t.id === 'breath' ? 'Bauchweh nach Milch? Da ist nichts zu hören. Da hilft ein Atemtest!' : 'Was ist da los? Untersuch den Bauch!';
    }
    return CURE_TEXT[next.step.tool];
  }

  update(state: ReadonlyBellyState, dt: number): void {
    this.time += dt;
    this.layOut(state);
    const { time } = this;
    if (this.seated !== state.head) {
      this.seated = state.head;
      this.head?.view.destroy({ children: true });
      this.head = new SalonHeadView(state.head as Head, true);
      this.head.view.scale.set(HEAD_SIZE);
      this.headSlot.addChild(this.head.view);
      this.drawRoom(state);
    }
    if (time > this.mood.until) this.mood = { is: 'calm', until: Infinity };
    const { tool } = state;
    this.head!.update({ ...this.model, phase: 'style', mood: this.mood.is, tool: { ...this.model.tool, x: tool.x / HEAD_SIZE, y: tool.y / HEAD_SIZE } }, time, dt, 'front');
    const arrive = Math.min(1, state.phase === 'treat' ? (state.time - state.since) / 0.7 : 1);
    this.patient.x = (1 - arrive) ** 3 * (this.layout.width / 2 + 600);
    const inPrep = state.phase === 'prep' || state.phase === 'done';
    this.showSound(state, dt);
    this.patient.visible = !inPrep;
    if (!inPrep) this.drawPatient(state, dt);
    this.drawBehind(state);

    this.work.visible = (state.phase === 'treat' || state.phase === 'relief') && this.layout.slots.length > 0;
    this.list.visible = !inPrep;
    const key = `${state.patient}|${state.troubles.map((t) => `${t.id}${t.step > 0 || t.solved}`).join()}|${this.layout.width}`;
    if (key !== this.listKey) { this.listKey = key; this.buildList(state); }
    this.rows.forEach(({ bar, done, w }, i) => {
      const t = state.troubles[i]!;
      const share = t.solved ? 1 : (t.step + t.progress) / CURES[t.id].steps.length;
      done.visible = t.solved;
      bar.clear();
      if (share > 0) bar.roundRect(-w / 2 + 8, 30, (w - 16) * share, 9, 4).fill(t.solved ? 0x3fdc5a : 0xffb03a);
    });
    this.count.text = String(state.troubles.filter((t) => !t.solved).length);
    for (const { tool: id, art, hole } of this.slots) { art.view.visible = id !== tool.active; hole.visible = id === tool.active; }

    this.hand.setTool(state.phase === 'treat' ? tool.active : null);
    this.rest += ((this.resting && (!this.hand.trigger?.on || tool.y > this.layout.tray.y - 20) && !tool.down ? 1 : 0) - this.rest) * (1 - Math.exp(-dt * 9));
    const job = state.troubles.find((t) => stepOf(t)?.tool === tool.active);
    this.hand.parked = this.rest > 0.05;
    this.hand.update(tool.x + this.rest * 120 * this.hand.side, tool.y + this.rest * 260, time, tool.working, job?.progress ?? 0);
    this.hand.view.alpha = 1 - this.rest * 0.6;
    if (tool.active === 'foam' && tool.down && Math.random() < dt * 40) this.fx.spawn('foam', tool.x, tool.y - 10, { angle: -Math.PI / 2, spread: 1.4, speed: 260, life: 0.6 });
    if (tool.active === 'bottle' && tool.working && Math.random() < dt * 12) this.fx.spawn('puff', tool.x + (Math.random() - 0.5) * 100, tool.y - 40, { angle: -Math.PI / 2, spread: 0.4, speed: 120, gravity: -60, life: 0.8 });
    // A new part of the visit has something new to say.
    if (this.phase !== state.phase) {
      if (state.phase === 'prep') this.note.text = '';
      this.phase = state.phase;
    }
    if (time > this.note.until) this.note.text = '';
    this.sign.show(this.needed(state));
    this.caption(this.note.text || this.words(state));
    this.fx.update(dt);
    this.drawPointer(state);
  }

  private drawPointer(state: ReadonlyBellyState): void {
    const g = this.pointer.clear();
    if (state.time >= state.helpUntil) return;
    const next = nextCure(state);
    const spots: [Pt, number][] = [];
    if (next) {
      spots.push([[next.at.x, next.at.y], 60]);
      if (state.tool.active !== next.step.tool) spots.push([centre(this.layout.slots.find((s) => s.tool === next.step.tool)!.rect), 62]);
    } else if (state.phase === 'prep') spots.push([state.prep.step === 2 ? [SWITCH.x, SWITCH.y] : [RIM.x, RIM.y], 110]);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 9);
    for (const [[x, y], r] of spots) {
      const size = r + pulse * 14;
      const star = flat(starPoly(x, y, 14, size + 20, size + 4, this.time * 0.8));
      g.poly(star).stroke({ color: INK, width: 15 });
      g.poly(star).stroke({ color: pulse > 0.5 ? 0xffffff : 0xffd21f, width: 8 });
    }
  }
}
