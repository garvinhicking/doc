import { Container } from 'pixi.js';
import { type Order, TRAYS, type ToolId } from '../core/content';
import { type GameEvent, type ReadonlyGameState, nextStep } from '../core/game';
import { mouthShape, toScenePoint, toothBox } from '../core/geometry';
import { Fx } from './fx';
import { Hud } from './hud';
import type { Pt } from './ink';
import { LampsView } from './lamps';
import { type Layout, createLayout } from './layout';
import { PartyView } from './party';
import { PatientView } from './patient';
import { HandView, TOOL_NAMES } from './tools';

const NEEDED: Record<ToolId, string> = {
  drill: 'Erst das Faule wegbohren!', shower: 'Jetzt den Bohrstaub ausspülen!', dryer: 'Der Zahn muss erst trocken werden!',
  filling: 'Jetzt kommt die Füllung rein!', suction: 'Erst den Sabber absaugen!', brush: 'Erst bürsten!',
};
const ORDER_CAPTIONS: Record<Order, string> = {
  aah: '„Aaaaaah!“', tongueIn: '„Schlupp!“', tongueOut: '„Bäääh!“', swallow: '„Glucks!“', mouthClose: '„Mmpf!“',
  eyesClose: '„Ich guck nicht!“', calm: '„Puh, danke!“',
};

/** Draws the read-only game state. Never changes the game. */
export class Scene {
  readonly view = new Container();
  layout: Layout;
  private hud: Hud;
  private patient: PatientView | null = null;
  private patientNumber = 0;
  private readonly lamps = new LampsView();
  private readonly hand = new HandView();
  private readonly fx = new Fx();
  private readonly party = new PartyView();
  private readonly patientSlot = new Container();
  private readonly hudSlot = new Container();
  private readonly overlaySlot = new Container();
  private readonly shaker = new Container();
  private shake = 0;
  private arrival = 0;
  private captionUntil = 0;
  private confetti = 0;
  private spray = 0;

  constructor(width: number) {
    this.layout = createLayout(width, TRAYS[0]!);
    this.hud = new Hud(this.layout);
    this.shaker.addChild(this.party.back, this.patientSlot, this.lamps.light, this.lamps.view, this.party.front);
    this.view.addChild(this.shaker, this.hudSlot, this.hand.view, this.fx.view, this.overlaySlot);
    this.attachHud();
  }

  resize(width: number): void {
    if (Math.abs(width - this.layout.width) < 1) return;
    this.layout = createLayout(width, TRAYS[0]!);
    this.hud.view.destroy({ children: true });
    this.hud.overlay.destroy({ children: true });
    this.hud = new Hud(this.layout);
    this.attachHud();
  }

  private attachHud(): void {
    this.hudSlot.addChild(this.hud.view);
    this.overlaySlot.addChild(this.hud.overlay);
  }

  private say(text: string, state: ReadonlyGameState, seconds = 2.6): void {
    this.hud.caption(text);
    this.captionUntil = state.time + seconds;
  }

  private toothPoint(state: ReadonlyGameState, tooth: number): Pt {
    const p = toScenePoint(toothBox(tooth, state.patient.mouthOpen), state.patient.head);
    return [p.x, p.y];
  }

  handle(event: GameEvent, state: ReadonlyGameState): void {
    switch (event.type) {
      case 'patientArrived': this.arrival = 1; this.captionUntil = 0; break;
      case 'lampSwitched': this.lamps.bump(event.lamp); break;
      case 'lampAligned': this.lamps.bump(event.lamp); this.fx.burst('star', 5, 0, 625, { speed: 420, gravity: 0, life: 0.5 }); break;
      case 'lightsReady': this.say('Volle Beleuchtung!', state, 1.6); break;
      case 'tooDark': this.say('Zu dunkel! Erst alle Lampen an.', state); break;
      case 'orderGiven': this.hud.press(event.order); this.say(ORDER_CAPTIONS[event.order], state, 1.5); break;
      case 'fidget': this.say(event.what === 'mouth' ? 'Ups! Der Mund ist wieder zu.' : 'He! Die Zunge ist im Weg.', state, 3.5); break;
      case 'wrongTool': this.say(NEEDED[event.needed], state, 3.5); break;
      case 'reaction':
        this.shake = event.reaction === 'dodge' ? 1 : 0;
        this.say({ dodge: 'Autsch! Doch nicht da!', wet: 'Iiiih, nass!', tickle: 'Hihihi, das kitzelt!' }[event.reaction], state);
        break;
      case 'stepDone': {
        const [x, y] = this.toothPoint(state, event.tooth);
        this.fx.burst('star', 5, x, y, { speed: 320, gravity: 200, life: 0.6, scale: 0.8 });
        if (event.tool === 'drill') this.fx.burst('foam', 7, x, y, { speed: 380 });
        break;
      }
      case 'toothHealed': {
        const [x, y] = this.toothPoint(state, event.tooth);
        this.fx.burst('star', 16, x, y, { speed: 520, gravity: 260, life: 0.95, scale: 1.25 });
        this.say('Der glänzt wie neu!', state, 2);
        break;
      }
      case 'partyStarted': this.fx.burst('confetti', 70, 0, 500, { speed: 1200, gravity: 700, life: 3 }); break;
      default: break;
    }
  }

  update(state: ReadonlyGameState, dt: number): void {
    const time = state.time;
    if (state.patientNumber !== this.patientNumber) {
      this.patientNumber = state.patientNumber;
      this.patient?.view.destroy({ children: true });
      this.patient = new PatientView(state.patient.look);
      this.patientSlot.addChild(this.patient.view);
      this.arrival = 1;
    }
    this.arrival *= Math.exp(-dt * 5);
    this.patientSlot.position.y = this.arrival * 900;
    this.patient!.update(state, time);
    this.lamps.update(state, this.layout, time);

    this.shake *= Math.exp(-dt * 5);
    this.shaker.position.set(Math.sin(time * 71) * this.shake * 14, Math.cos(time * 63) * this.shake * 10);

    const elapsed = state.time - state.partyAt;
    this.party.update(state.phase === 'party', elapsed, state.patientNumber, time, this.layout.width);
    this.emitEffects(state, dt);
    this.fx.update(dt);

    const { tool } = state;
    const touched = tool.contact.kind === 'tooth' ? state.teeth[tool.contact.tooth]! : null;
    const progress = tool.working && touched ? touched.progress : null;
    this.hand.setTool(tool.active);
    this.hand.update(tool.tip.x, tool.tip.y, time, tool.down, progress ?? 0);
    const target = tool.contact.kind === 'tooth' ? this.toothPoint(state, tool.contact.tooth) : null;
    this.hud.hintTooth = state.hint.step.type === 'tooth' ? this.toothPoint(state, state.hint.step.tooth) : null;
    if (time > this.captionUntil) this.hud.caption(this.instruction(state));
    this.hud.update(state, time, dt, target, progress);
  }

  private instruction(state: ReadonlyGameState): string {
    if (state.phase === 'party') return 'Geschafft! Was für ein Lächeln!';
    const step = nextStep(state);
    if (step.type === 'lamp') return step.action === 'switch' ? 'Licht an! Tipp auf die Lampen.' : 'Zieh das Licht auf den Mund!';
    if (step.type === 'order') return step.order === 'aah' ? 'Sag: „Aaah machen!“' : 'Die Zunge muss wieder rein!';
    if (state.patient.drooling) return 'Igitt, Sabber! Absaugen oder schlucken lassen.';
    if (step.type === 'tooth') return state.tool.active === step.tool ? `${TOOL_NAMES[step.tool]} an den kranken Zahn halten!` : `Finde die Löcher! Nimm: ${TOOL_NAMES[step.tool]}.`;
    return '';
  }

  private emitEffects(state: ReadonlyGameState, dt: number): void {
    const { tool } = state;
    this.spray += dt * 60;
    const ticks = Math.min(4, Math.floor(this.spray));
    this.spray -= Math.floor(this.spray);
    const { x, y } = tool.tip;
    for (let i = 0; i < ticks; i++) {
      if (tool.down && tool.active === 'shower') this.fx.spawn('water', x, y - 4, { angle: -Math.PI / 2 - 0.35, spread: 1.5, speed: 430, gravity: 1500, life: 0.5, scale: 0.9 });
      if (tool.down && tool.active === 'dryer' && i % 2 === 0) this.fx.spawn('puff', x, y - 10, { angle: -Math.PI / 2 - 0.35, spread: 0.7, speed: 260, gravity: -80, life: 0.35 });
      if (tool.working && tool.active === 'drill') this.fx.spawn('dust', x, y, { speed: 360, life: 0.5, scale: 0.9 });
      if (tool.active === 'brush' && (tool.contact.kind === 'tooth' || tool.contact.kind === 'mouth') && i % 2 === 0) this.fx.spawn('foam', x, y, { speed: 170, gravity: 260, life: 0.7 });
      if (state.phase === 'party') {
        this.confetti++;
        if (this.confetti % 2 === 0) this.fx.spawn('confetti', (Math.random() - 0.5) * this.layout.width, -30, { angle: Math.PI / 2, spread: 0.6, speed: 160, gravity: 260, life: 4.6 });
        if (this.confetti % 14 === 0) {
          const m = mouthShape(0.35);
          this.fx.spawn('star', (Math.random() - 0.5) * m.halfWidth * 1.7, m.topY + 20 + Math.random() * 90, { speed: 40, gravity: 0, life: 0.45, scale: 1.4 });
        }
      }
    }
  }
}
