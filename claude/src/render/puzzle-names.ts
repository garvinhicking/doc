import type { ReadonlyCase } from '../core/clinic';
import type { TroubleId } from '../core/belly';
import type { GreetingId, Setup } from '../core/greetings';
import type { ObstacleId } from '../core/obstacles';
import type { FinaleGame, Puzzle, PuzzleProfession } from '../core/puzzles';
import type { SurpriseId } from '../core/surprises';
import { BEAUTY_ART } from './beauty-art';
import { TROUBLE_NAMES } from './belly-scene';
import { CHECKUP_ART } from './checkup-art';
import type { ClinicArt } from './clinic-scene';
import { ENT_ART } from './ent-art';
import { gameName } from './game-texts';
import { NEURO_ART } from './neuro-art';
import { OPTICS_ART } from './optics-art';
import { wishText } from './salon-text';
import { PROBLEM_NAMES } from './scene';
import { SKIN_ART } from './skin-art';
import { TRAUMA_ART } from './trauma-art';

export const DOCTOR_NAMES: Record<PuzzleProfession, string> = { dentist: 'Zahnarzt', salon: 'Frisör', race: 'Bauchdoktor', trauma: 'Unfallchirurg', ent: 'HNO', skin: 'Hautarzt', optics: 'Augen-Werkstatt', beauty: 'Schönheitschirurg', neuro: 'Neurologe', checkup: 'Kinderarzt' };
const OBSTACLE_NAMES: Record<ObstacleId, string> = {
  cigarette: 'Zigarette im Mund', pipe: 'Blubberpfeife', longBeard: 'Langer Bart', bubblegum: 'Kaugummiblase', lollipop: 'Riesenlutscher', duck: 'Ente im Mund', spaghetti: 'Endlose Spaghetti', bone: 'Knochen im Maul',
  horn: 'Partytröte', candyfloss: 'Zuckerwatte-Bart', marshmallow: 'Riesen-Marshmallow', snorkel: 'Schnorchel',
};
const GREETING_NAMES: Record<GreetingId, string> = { hat: 'Hut ab!', shades: 'Sonnenbrille ab!', pat: 'Angsthasen streicheln', highfive: 'High five!' };
const SETUP_NAMES: Record<Setup, string> = { lamps: 'Lampen einrichten', bib: 'Lätzchen umlegen', mirror: 'Alle Zähne im Spiegel ansehen' };
const SURPRISE_NAMES: Record<SurpriseId, string> = { blackout: 'Stromausfall!', germs: 'Keime auf der Flucht', hiccups: 'Schluckauf' };
const FINALES: Partial<Record<PuzzleProfession, string>> = { race: 'Ass Zero: das Rennen', ent: 'Popel-Bergwerk', skin: 'Plopp-Parade', optics: 'Brillen-Alarm', neuro: 'Gedankenblitz' };
const GAME_NAMES: Record<FinaleGame, string> = { wrinkles: 'Falten-Flucht', pump: 'Körperpumpe', lips: 'Schlauchboot-Lippen', belt: 'Nasen-Fließband', cut: 'Spiegel-Schnitt', rubber: 'Gummigesicht', count: 'Zellen zählen', stain: 'Farben mischen', clump: 'Klumpen-Party', safari: 'Zellen-Safari', net: 'Flickennetz', filter: 'Filter-Station', swim: 'Zappel-Angeln', ambulance: 'Krankenwagen', boat: 'Rettungsboot', helicopter: 'Rettungshubschrauber', prep: 'Ass Zero: mit Vorbereitung', sled: 'Rettungsschlitten', spaceship: 'Rettungsraumschiff' };
const ARTS: Partial<Record<PuzzleProfession, ClinicArt>> = { trauma: TRAUMA_ART, ent: ENT_ART, skin: SKIN_ART, optics: OPTICS_ART, beauty: BEAUTY_ART, neuro: NEURO_ART, checkup: CHECKUP_ART };

export function puzzleName({ profession, task }: Puzzle): string {
  switch (task.kind) {
    case 'problem': return PROBLEM_NAMES[task.problem];
    case 'obstacle': return OBSTACLE_NAMES[task.obstacle];
    case 'game': return gameName(task.game, task.thing);
    case 'greeting': return GREETING_NAMES[task.greeting];
    case 'setup': return SETUP_NAMES[task.setup];
    case 'surprise': return SURPRISE_NAMES[task.surprise];
    case 'wish': return wishText(task.wish);
    case 'finale': return task.game ? GAME_NAMES[task.game] : FINALES[profession]!;
    case 'case': return profession === 'race' ? TROUBLE_NAMES[task.case as TroubleId] : ARTS[profession]!.name({ id: task.case } as ReadonlyCase);
  }
}
