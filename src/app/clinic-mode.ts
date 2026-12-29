import type { Container } from 'pixi.js';
import { Clinic, type ClinicEvent, type Plan, type ReadonlyCase } from '../core/clinic';
import type { Head } from '../core/salon-head';
import { type WaitingGuest, headPuppet } from '../render/waiting-scene';
import type { ClinicLayout } from '../render/clinic-layout';
import { type ClinicArt, ClinicScene } from '../render/clinic-scene';
import { attachClinicInput } from './clinic-input';
import type { Mode, ModeHost, Settings } from './mode';

const VOICES = { boy: 290, girl: 330, man: 125, woman: 215 };

export const NEXT_PUZZLE = 'Nächstes Puzzle!';

/** A profession that looks after bodies. All of them run here, they differ in plan and pictures. */
export class ClinicMode implements Mode {
  protected readonly clinic: Clinic;
  protected readonly scene: ClinicScene;
  /** When something knocked last. */
  private knockedAt = -9;

  constructor(protected readonly host: ModeHost, plan: Plan, protected readonly art: ClinicArt) {
    if (host.practice) this.art = art = { ...art, nextLabel: NEXT_PUZZLE };
    this.clinic = new Clinic(plan, host.seed, { past: host.past, ...(host.wanted && { ailments: host.wanted }) });
    if (host.hospital) this.clinic.admit(host.hospital.guest);
    if (host.seats) this.clinic.dispatch({ type: 'seat', seats: host.seats.kept });
    this.scene = new ClinicScene(this.clinic, art, host.width, host.compact);
    this.scene.trigger = host.trigger;
    attachClinicInput(host.canvas, {
      clinic: this.clinic, active: () => this.active, layout: () => this.scene.layout, slots: () => this.scene.slots, aim: host.aim, trigger: host.trigger, onNote: host.onNote, toScene: host.toScene, onNext: () => this.next(),
      onRest: (resting) => { this.scene.resting = resting; },
    });
  }

  /** Everybody is healthy again; a profession may have something else in store first. */
  protected next(): void { if (this.host.practice) this.host.practice.next(); else this.invite(); }
  /** Off to the waiting room. */
  protected invite(): void {
    const { clinic, art } = this;
    if (this.host.hospital) return this.host.hospital.leave();
    clinic.dispatch({ type: 'invite' });
    const { guests, players, player } = clinic.state;
    if (!guests.length) return clinic.dispatch({ type: 'nextPatient' });
    const { seats } = this.host;
    seats?.keep(clinic.waiting);
    const people = (): WaitingGuest[] => clinic.state.guests.map(({ head, ids }) => ({ puppet: headPuppet(head as Head, art.waiting?.(head, ids)), says: art.complaint({ id: ids[0]! } as ReadonlyCase), cactus: ids.includes('cactus') }));
    this.host.wait(people(), players[1 - player], (guest) => { clinic.dispatch({ type: 'nextPatient', guest }); seats?.keep(clinic.waiting); }, () => { clinic.dispatch({ type: 'everybodyOut' }); seats?.keep(clinic.waiting); return people(); });
  }
  /** Fingers belong to the clinic. */
  protected get active(): boolean { return true; }
  get view(): Container { return this.scene.view; }
  get layout(): ClinicLayout { return this.scene.layout; }
  get hint(): string { return this.scene.hint; }
  get spoken(): string {
    const { phase, players, player } = this.clinic.state;
    return phase === 'call' ? `${this.art.callAbove} ${players[player]}! ${this.art.callBelow(players[1 - player]!)}.` : this.scene.hint;
  }
  /** Steps for the bare finger need no button. */
  get tool(): string | null {
    const { clinic } = this;
    const c = clinic.current;
    return this.active && clinic.state.phase === 'near' && c && clinic.moveOf(c)?.tool !== null ? clinic.state.tool.active : null;
  }
  get solved(): boolean { const { cases } = this.clinic.state; return cases.length > 0 && cases.every((c) => c.solved); }
  get background(): number { return this.clinic.state.head.look.background; }
  get calling(): boolean { return this.clinic.state.phase === 'call'; }
  get debug(): object { return { clinic: this.clinic, clinicLayout: () => this.scene.layout, clinicSlots: () => this.scene.slots, hint: () => this.scene.hint }; }

  start(level: 'easy' | 'tricky', players?: readonly string[]): void {
    this.clinic.dispatch({ type: 'start', level, ...(players && { players }) });
  }
  resize(width: number, compact: boolean): void { this.scene.resize(width, compact); }
  help(): void { this.clinic.dispatch({ type: 'help', steady: true }); }
  apply({ readable, calm, lean }: Settings): void { Object.assign(this.scene, { readable, calm, lean }); }
  setLevel(level: 'easy' | 'tricky'): void { this.clinic.dispatch({ type: 'level', level }); }

  frame(steps: number, dt: number, paused: boolean): void {
    const { clinic, scene } = this;
    const { sound } = this.host;
    if (!paused) for (let i = 0; i < steps; i++) clinic.tick();
    for (const event of clinic.drainEvents()) {
      scene.handle(event);
      this.play(event);
      if (event.type === 'solved') this.host.past.played(event.id);
    }
    const { state } = clinic;
    const { active, down, working } = state.tool;
    sound.tool(!paused && state.phase === 'near' && down && active ? this.art.sounds[active] ?? null : null, working ? 1 : 0);
    // The heart wants a tune with 110 beats a minute.
    const rhythm = clinic.current ? clinic.moveOf(clinic.current)?.way === 'beat' : false;
    const beating = rhythm && this.throbs(clinic.current!.id);
    sound.play(state.phase === 'call' || state.phase === 'alarm' || (rhythm && !beating) || (clinic.current && this.hushes(clinic.current)) ? null : beating ? 'pulse' : state.phase === 'dance' ? 'dance' : state.phase !== 'party' ? 'sneak' : state.time - state.since > 0.8 ? 'dance' : null);
    const { current } = clinic;
    if (!paused && current && this.art.knocks?.(current) && state.time - this.knockedAt > 0.57) { this.knockedAt = state.time; sound.heart(false); }
    scene.pulse = beating ? sound.phase() : null;
    if (!paused) scene.update(dt);
  }

  /** Whether something in time is a heart; other things bring their own sound. */
  protected throbs(_id: string): boolean { return true; }
  /** Whether something wants to be heard without music. */
  protected hushes(_c: ReadonlyCase): boolean { return false; }
  protected get pitch(): number { return VOICES[this.clinic.state.head.look.kind]; }

  protected play(event: ClinicEvent): void {
    const { sound } = this.host;
    const { pitch } = this;
    switch (event.type) {
      case 'turnAnnounced': return sound.fanfare();
      case 'patientArrived': return event.urgent ? sound.siren() : sound.arrive(pitch);
      case 'collapsed': sound.ouch(pitch); return sound.siren();
      case 'entered': case 'left': return sound.swish();
      case 'toolTaken': case 'helpShown': return sound.pop();
      case 'toolReturned': return sound.put();
      case 'partDone': return event.way === 'pull' ? sound.plop() : event.way === 'fit' ? sound.snap() : event.way === 'trace' ? sound.click(true) : event.way === 'press' ? sound.splat() : undefined;
      case 'touched': return event.way === 'sequence' ? sound.key(event.at.x) : event.way === 'tap' ? sound.boing() : sound.squeak();
      case 'sought': return sound.ping(event.near);
      case 'slipped': return sound.boing();
      case 'missed': return this.art.gentle?.includes(event.id) ? sound.pop() : sound.nope();
      case 'revived': return sound.fanfare();
      case 'splashed': return sound.splat();
      case 'beat': return sound.heart(event.good);
      case 'picked': return sound.click(true);
      case 'stepDone': return sound.step();
      case 'solved': return sound.healed();
      case 'funny': return sound.giggle(pitch);
      case 'allSolved': return sound.party();
    }
  }
}
