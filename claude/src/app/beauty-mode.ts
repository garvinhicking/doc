import { BEAUTY } from '../core/beauty';
import type { ClinicEvent } from '../core/clinic';
import { gameId, nextGame } from '../core/recent';
import { Rng } from '../core/rng';
import { BEAUTY_GAMES, type BeautyGame } from '../core/puzzles';
import { BEAUTY_ART, warpOf, wearAll } from '../render/beauty-art';
import { type Game, createGames } from './beauty-games';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

/** A visit to Dr. Knautsch, and then one of several little games. */
export class BeautyMode extends FinaleMode {
  private readonly games: Record<BeautyGame, Game>;
  private game: BeautyGame = 'wrinkles';

  constructor(host: ModeHost) {
    super(host, BEAUTY, BEAUTY_ART);
    this.games = createGames({ width: host.width, compact: host.compact, seed: host.seed, sound: host.sound, pitch: () => this.pitch });
    for (const { frame } of this.finales) {
      // The patient turns up in the games the way the visit has left them.
      // Whoever comes straight from the list has had no treatment, so nothing that is still wrong is shown.
      const kept = (): Parameters<typeof warpOf>[0] => { const { head, cases } = this.clinic.state; return { head, cases: cases.filter((c) => c.solved) }; };
      frame.dress = (g, time) => wearAll(g, kept(), time);
      frame.reshape = () => warpOf(kept());
    }
  }

  protected get finale(): Finale { return this.games[this.game]; }
  protected override get finales(): readonly Finale[] { return Object.values(this.games); }
  protected override get gameId(): string { return gameId(this.game); }
  protected override choose(): void { this.game = (this.host.practice?.game as BeautyGame | undefined) ?? nextGame(this.host.past, Rng.fromSeed(this.host.seed + this.clinic.state.patient), BEAUTY_GAMES); }

  override get debug(): object { return { ...super.debug, beautyGame: () => this.games[this.game].core, gameName: () => this.game }; }

  protected override play(event: ClinicEvent): void {
    const { sound } = this.host;
    if (event.type === 'partDone' && event.tool === 'stapler') return sound.staple();
    if (event.type === 'partDone' && event.way === 'pull') return sound.rip();
    if (event.type === 'splashed') return sound.twang();
    if (event.type === 'partDone' && event.way === 'press') return sound.twang();
    if (event.type === 'touched' && event.id === 'chin' && event.way === 'tap') return sound.fart();
    super.play(event);
    if (event.type === 'stepDone' && event.id === 'slipped' && event.step === 2) sound.sneeze(this.pitch);
    if (event.type === 'beat' && event.count % 2) sound.giggle(this.pitch);
  }
}
