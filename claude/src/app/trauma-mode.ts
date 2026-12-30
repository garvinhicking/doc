import type { ClinicEvent } from '../core/clinic';
import { gameId, nextGame } from '../core/recent';
import { Rng } from '../core/rng';
import { LAB_GAMES, Lab, type LabEvent, type LabGame } from '../core/lab';
import { RIDES, Ride, type RideEvent, type RideKind, isRide, rideComes } from '../core/ride';
import { TRAUMA } from '../core/trauma';
import { LabScene } from '../render/lab-scene';
import { addedTo } from '../render/ride-barriers';
import { RideScene } from '../render/ride-scene';
import { TRAUMA_ART } from '../render/trauma-art';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

/** Every other visit begins with the ride to the emergency room. Then comes the treatment, and then a look at the blood under the microscope. */
export class TraumaMode extends FinaleMode {
  private lab: Lab;
  private game: LabGame = 'count';
  private readonly laboratory: Finale;
  private readonly journey: Finale;
  private ride: Ride;
  private readonly road: RideScene;
  private vehicle: RideKind = 'ambulance';
  /** The game on the screen is the ride, not the laboratory. */
  private riding = false;
  /** Somebody has just been announced and is still on the way. */
  private due = false;
  /** Whoever comes instead of an angel walks in. */
  private walksIn = false;

  constructor(host: ModeHost) {
    super(host, TRAUMA, TRAUMA_ART);
    const scene = new LabScene(host.width, host.compact);
    this.lab = new Lab(host.seed, 'count');
    const mode = this;
    this.laboratory = {
      frame: scene, fingers: 1,
      begin: (seed, level) => { scene.kind = mode.game; mode.lab = new Lab(seed, mode.game); mode.lab.dispatch({ type: 'start', level }); },
      get done() { return mode.lab.state.phase === 'done'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.lab.tick();
        for (const event of mode.lab.drainEvents()) { scene.handle(event, mode.lab.state); mode.hear(event); }
      },
      update: (dt) => scene.update(mode.lab.state, dt, mode.lab.next()),
      touch: (x, y) => mode.lab.dispatch({ type: 'touch', x, y }),
      // Whoever is still resting on the edge does not swallow the next tap.
      release: () => mode.lab.dispatch({ type: 'lift' }),
      lift: () => mode.lab.dispatch({ type: 'lift' }),
    };
    const road = this.road = new RideScene(host.width, host.compact);
    host.signal.addEventListener('abort', () => road.release());
    this.ride = new Ride(host.seed, 'ambulance');
    this.journey = {
      frame: road, fingers: 1, mood: 'race',
      begin: (seed, level) => { road.kind = mode.vehicle; mode.ride = new Ride(seed, mode.vehicle, addedTo(mode.vehicle)); mode.ride.dispatch({ type: 'start', level }); },
      get done() { return mode.ride.state.phase === 'done'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.ride.tick();
        for (const event of mode.ride.drainEvents()) { road.handle(event); mode.listen(event); }
      },
      update: (dt) => road.update(mode.ride.state, dt, mode.ride.next()),
      touch: (_, y) => mode.ride.dispatch({ type: 'lane', lane: road.laneAt(y) }),
      key: (key) => {
        if (key !== 'ArrowUp' && key !== 'ArrowDown') return false;
        mode.ride.dispatch({ type: 'step', by: key === 'ArrowUp' ? -1 : 1 });
        return true;
      },
    };
  }

  protected get finale(): Finale { return this.riding ? this.journey : this.laboratory; }
  protected override get finales(): readonly Finale[] { return [this.laboratory, this.journey]; }
  override get debug(): object { return { ...super.debug, lab: () => this.lab, ride: () => this.ride, riding: () => this.playing && this.riding, gameName: () => (this.riding ? this.vehicle : this.game) }; }
  /** Only somebody who has arrived counts. */
  override get solved(): boolean { return super.solved && !(this.playing && this.riding && this.ride.failed); }

  override help(): void { if (this.playing && this.riding) this.journey.frame.help(); else super.help(); }

  protected override get gameId(): string { return gameId(this.riding ? this.vehicle : this.game); }
  protected override choose(): void {
    const { practice, past, seed } = this.host;
    const rng = Rng.fromSeed(seed + this.clinic.state.patient);
    const wanted = practice?.game;
    if (isRide(wanted)) this.riding = true;
    if (this.riding) this.vehicle = isRide(wanted) ? wanted : past.pick(rng, RIDES, gameId);
    else this.game = (wanted as LabGame | undefined) ?? nextGame(past, rng, LAB_GAMES);
  }

  /** Whether the one who was just announced is still on the way. */
  private expects(urgent: boolean): boolean {
    const { practice, wanted, rides, seed } = this.host;
    if (practice || urgent || this.walksIn) return false;
    return rides ?? (!wanted && rideComes(seed, this.clinic.state.patient));
  }
  override frame(steps: number, dt: number, paused: boolean): void {
    super.frame(steps, dt, paused);
    this.walksIn = false;
    if (!this.due) return;
    this.due = false;
    this.riding = true;
    this.open();
  }
  protected override back(): void {
    if (!this.riding) return super.back();
    const { failed } = this.ride;
    // An angel has not solved the puzzle, so it starts again.
    if (this.host.practice) { if (failed) this.open(); else this.host.practice.next(); return; }
    this.riding = false;
    this.close();
    this.road.release();
    if (!failed) return;
    this.walksIn = true;
    this.clinic.dispatch({ type: 'replace' });
  }

  /** Whoever has just been saved has had enough excitement. */
  protected override next(): void {
    if (!this.host.practice && this.clinic.state.cases.some((c) => c.id === TRAUMA.urgent)) return this.invite();
    super.next();
  }

  protected override play(event: ClinicEvent): void {
    const { sound } = this.host;
    if (event.type === 'patientArrived' && this.expects(event.urgent)) { this.due = true; return; }
    if (event.type === 'partDone' && event.id === 'candles' && event.way === 'press') return sound.hiss();
    super.play(event);
    if (event.type === 'partDone' && event.id === 'vessel' && event.way === 'trace') return sound.heart(false);
    // What is in the lungs: heard at every place, and again after a wrong guess.
    if ('id' in event && event.id === 'lungs' && ((event.type === 'partDone' && event.tool === 'stethoscope') || event.type === 'missed')) {
      const c = this.clinic.state.cases.find((e) => e.id === 'lungs')!;
      [() => sound.toot(true), () => sound.hiss(), () => sound.squeak(), () => sound.mumble(70)][c.variant % 4]!();
    }
  }

  private listen(event: RideEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'started': return sound.siren();
      case 'swerved': return sound.swish();
      case 'crashed': sound.bang(); return sound.boing();
      case 'restarted': return sound.toot();
      case 'halfway': return sound.siren();
      case 'lost': return sound.healed();
      case 'arrived': return sound.fanfare();
      case 'ouch': return sound.ouch(this.pitch);
      case 'finished': return event.stars ? sound.party() : sound.tinkle();
    }
  }

  private hear(event: LabEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'hit': return this.game === 'net' ? sound.stars(Math.min(3, event.n - 2)) : this.game === 'safari' ? sound.click(true) : sound.pop();
      case 'miss': return sound.giggle(this.pitch);
      case 'poured': return sound.plop();
      case 'right': return sound.stars(1);
      case 'little': case 'early': return sound.squeak();
      case 'tested': return event.clump ? sound.stars(2) : sound.squeak();
      case 'shuffled': return sound.swish();
      case 'leaks': return event.hole === 'tiny' ? sound.boing() : sound.splat();
      case 'pumped': return sound.gulp();
      case 'caught': return sound.plop();
      case 'wrongCup': return sound.boing();
      case 'round': return sound.stars(3);
      case 'finished': return sound.party();
    }
  }
}
