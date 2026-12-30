import { BEAT, type ClinicEvent } from '../core/clinic';
import { NEURO } from '../core/neuro';
import { type Memory, Recall, type RecallEvent, type Tone, isTone } from '../core/recall';
import { NEURO_ART } from '../render/neuro-art';
import { RecallScene } from '../render/recall-scene';
import type { Sound } from '../audio/sound';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

/** Memories that were there already, whoever they belonged to. They last until the page is closed. */
const used: Memory[] = [];

const RING: Record<Tone, (sound: Sound) => void> = {
  drum: (s) => s.drum(), trumpet: (s) => s.toot(true), bell: (s) => s.bell(), frog: (s) => s.croak(), laugh: (s) => s.giggle(300), piano: (s) => s.tinkle(), bird: (s) => s.tweet(), cuckoo: (s) => s.cuckoo(), whoopee: (s) => s.fart(), hiccup: (s) => s.hic(),
};

/** A visit to the neurologist, and then a look at what lies about in the head. */
export class NeuroMode extends FinaleMode {
  private recall: Recall;
  protected readonly finale: Finale;

  private knock = -1;

  constructor(host: ModeHost) {
    super(host, NEURO, NEURO_ART);
    const scene = new RecallScene(host.width, host.compact);
    this.recall = new Recall(host.seed, used);
    const mode = this;
    this.finale = {
      frame: scene, fingers: 1,
      begin: (seed, level) => { mode.recall = new Recall(seed, used); mode.recall.dispatch({ type: 'start', level }); used.push(...mode.recall.memories); },
      get done() { return mode.recall.state.phase === 'done'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.recall.tick();
        for (const event of mode.recall.drainEvents()) { scene.handle(event, mode.recall.state); mode.remember(event); }
      },
      update: (dt) => scene.update(mode.recall.state, dt, mode.recall.next()),
      touch: (x, y) => mode.recall.dispatch({ type: 'touch', x, y }),
      // Whoever is still resting on the edge does not swallow the next tap.
      release: () => mode.recall.dispatch({ type: 'lift' }),
      lift: () => mode.recall.dispatch({ type: 'lift' }),
    };
  }

  override get debug(): object { return { ...super.debug, recall: () => this.recall }; }

  private remember(event: RecallEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'unscrewed': return sound.plop();
      case 'opened': return sound.hiss();
      case 'pressed': return isTone(event.memory) ? RING[event.memory](sound) : sound.squeak();
      case 'pair': return sound.stars(event.left ? 2 : 3);
      case 'different': return undefined;
      case 'finished': return sound.party();
    }
  }

  protected override throbs(id: string): boolean { return id !== 'mri'; }
  override frame(steps: number, dt: number, paused: boolean): void {
    super.frame(steps, dt, paused);
    const c = this.clinic.current;
    // The whale knocks whenever the ring arrives.
    const knock = !this.playing && c?.id === 'mri' && c.step === 2 && !c.solved ? Math.floor(this.clinic.state.time / BEAT.ideal) : -1;
    if (knock !== this.knock && knock >= 0 && !paused) this.host.sound.tock();
    this.knock = knock;
  }

  protected override play(event: ClinicEvent): void {
    const { sound } = this.host;
    if (event.type === 'beat' && this.clinic.current?.id === 'mri') return event.good ? sound.click(true) : sound.boing();
    super.play(event);
    if (event.type === 'touched' && event.id === 'speech') sound.mumble(this.pitch);
    if (event.type === 'touched' && event.id === 'reflex') sound.drum();
  }
}
