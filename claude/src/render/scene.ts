import { mirrorPoint } from '../core/mirror';
import { gameNoteText, gameText } from './game-texts';
import { Checklist } from './checklist';
import { hit } from './controls';
import { SuckerView } from './sucker';
import { BIB_HOME } from '../core/practice';
import { HELPER_HOME } from '../core/assistant';
import { techniqueOf } from '../core/techniques';
import { SurpriseView } from './surprises';
import { AssistantView } from './assistant';
import { germAt } from '../core/surprises';
import { GREETING_SPOTS } from '../core/greetings';
import { Container } from 'pixi.js';
import { type FineKind, type Stuff, type Order, PROBLEMS, type ProblemId, TRAYS, type ToolId } from '../core/content';
import { type GameEvent, type ReadonlyGameState, fineAim, isSecret, nextStep, canHook, remainingTeeth, atGlass, openGame, toolNow } from '../core/game';
import { LIPS, TONGUE, TOOTH_COUNT, mouthShape, spotBox, toFace, toScenePoint } from '../core/geometry';
import { BibView } from './bib';
import { Fx } from './fx';
import { Germs } from './germs';
import { laidOut } from '../core/level';
import { Hud, orderIcon } from './hud';
import { BIB, FINGER, LAMP, SECRET, type Sign, drawing, toolSign } from './note-sign';
import { GalleryView, type Snap, TurnCall } from './gallery';
import { FallingTrinkets } from './trinkets';
import { XrayView } from './xray';
import { LoupeView } from './loupe';
import { LOUPE } from '../core/fine';
import type { GuiseId } from '../core/guises';
import type { ObstacleId } from '../core/obstacles';
import type { Pt } from './ink';
import { LampsView } from './lamps';
import { type Layout, contains, createLayout } from './layout';
import { type Offset, type Offsets, type Panel, clampOffset, movePanels, settle } from './panels';
import { Camera } from './camera';
import { RailScroll, trayAt, visibleSlots } from './rail';
import { PartyView } from './party';
import { PatientView } from './patient';
import { type Press, HandView, TOOL_NAMES, ToolArt } from './tools';

const NEEDED: Record<ToolId, string> = {
  drill: 'Erst das Faule wegbohren!', shower: 'Jetzt gründlich ausspülen!', dryer: 'Der Zahn muss erst trocken werden!',
  filling: 'Jetzt kommt die Füllung rein!', sealant: 'Mit Dichtung versiegeln!', suction: 'Erst den Sabber absaugen!',
  toothpaste: 'Erst schäumende Zahncreme drauf!', brush: 'Hier muss die Bürste ran!', floss: 'Hier hilft Zahnseide!',
  pick: 'Das muss mit dem Zieher raus!', scraper: 'Erst das Harte abkratzen!', tongueCleaner: 'Die Zunge braucht den Zungenreiniger!',
  xray: 'Erst mal röntgen, was da los ist!', syringe: 'Erst betäuben, dann tut nichts weh!', spreader: 'Erst mit der Weitungszange Platz machen!',
  pliers: 'Jetzt hilft nur die Zahnzange!', spareTooth: 'Hier fehlt ein Ersatzzahn!', mouthwash: 'Keime weg: antibakteriell spülen!',
  loupe: 'Da stimmt was nicht. Nimm die Keimlupe!', glue: 'Erst Kleber drauf!', crown: 'Jetzt krönen!', bridge: 'Da muss eine Brücke drüber!', braces: 'Die Zahnspange zieht ihn gerade!',
  lipBalm: 'Mundcreme macht die Lippen weich!', razor: 'Erst muss der Bart weg!', whitener: 'Hier hilft nur Bleaching!', mirror: 'Schau mal in den Spiegel!',
};
const ORDER_CAPTIONS: Record<Order, string> = {
  aah: '„Aaaaaah!“', tongueIn: '„Schlupp!“', tongueOut: '„Bäääh!“', swallow: '„Glucks!“', mouthClose: '„Mmpf!“',
  eyesClose: '„Ich guck nicht!“', calm: '„Puh, danke!“',
};

export const PROBLEM_NAMES: Record<ProblemId, string> = {
  bite: 'Der Biss klemmt',
  cavity: 'Ein Loch mit Untermieter', plaque: 'Klebriger Belag', rotten: 'Der Zahn ist faul', broken: 'Zahn abgebrochen', missing: 'Hier fehlt ein Zahn',
  stuck: 'Da klemmt Essen', wobbly: 'Ein Wackelzahn', gums: 'Entzündetes Zahnfleisch', tartar: 'Steinharter Zahnstein', root: 'Aua, die Wurzel',
  crooked: 'Ein schräger Zahn', blueberry: 'Blaubeerflecken', microbes: 'Der Zahn kribbelt', coatedTongue: 'Pelzige Zunge', dryLips: 'Staubtrockene Lippen', carrot: 'Eine ganze Möhre klemmt fest', fishbone: 'Da steckt eine Fischgräte', icicle: 'Eiszapfen am Zahn',
  goldTooth: 'Weg mit dem Holzzahn', brokenFang: 'Der Eckzahn ist abgebrochen', chappedLips: 'Spröde Lippen', dull: 'Alle Zähne putzen', yellow: 'Alle Zähne bleichen',
};

export const OBSTACLE_TEXT: Record<ObstacleId, { hint: string; mumble: string; gone: string }> = {
  cigarette: { hint: 'Igitt, eine Zigarette! Zieh sie raus!', mumble: '„Mpf hust mpf!“', gone: 'Weg damit! Rauchen macht Zähne gelb und krank.' },
  pipe: { hint: 'Eine Blubberpfeife! Nimm sie weg!', mumble: '„Blubb blubb!“', gone: 'Seifenblasen gehören in die Luft, nicht in den Mund!' },
  longBeard: { hint: 'Wo ist der Mund? Bart abrasieren!', mumble: '„Mmmf?“ – unter dem Bart hört man nichts.', gone: 'Da ist ja ein Mund! Lange nicht gesehen.' },
  bubblegum: { hint: 'Riesenblase! Tipp drauf!', mumble: '„Pffffff …“', gone: 'Nach dem Essen lieber zuckerfrei kauen!' },
  lollipop: { hint: 'So ein Riesenlutscher! Zieh ihn raus!', mumble: '„Mh-mh, meinf!“', gone: 'Lange lutschen heißt lange Zucker am Zahn!' },
  duck: { hint: 'Eine Ente im Mund? Zieh sie raus!', mumble: '„Quiiietsch!“', gone: 'Quietsch! Die gehört in die Badewanne.' },
  bone: { hint: 'Ein Knochen, quer im Maul! Zieh ihn raus!', mumble: '„Grmpf knurps!“', gone: 'Hoffentlich war das kein Verwandter …' },
  horn: { hint: 'Eine Partytröte! Zieh sie raus!', mumble: '„Tröööt!“', gone: 'TRÖÖÖT! Die Party gibt es erst am Schluss.' },
  candyfloss: { hint: 'Ein Bart aus Zuckerwatte! Zieh ihn ab oder brause ihn weg!', mumble: '„Mmmh, schüüüß!“', gone: 'Zucker löst sich in Wasser auf. Am Zahn hilft Putzen!' },
  marshmallow: { hint: 'Ein Riesen-Marshmallow! Zieh ihn raus!', mumble: '„Wuffwuffwuff?“', gone: 'Plopp! Klebriges bleibt gern an den Zähnen hängen.' },
  snorkel: { hint: 'Ein Schnorchel? Hier ist kein Meer! Zieh ihn raus!', mumble: '„Blubber, blubb!“', gone: 'Platsch! Der Fisch schwimmt nach Hause.' },
  spaghetti: { hint: 'Da hängt noch das Mittagessen. Zieh dran!', mumble: '„Schlüüürf!“', gone: 'Puh, die war aber lang!' },
};

/** What the patient feels or a child sees, without giving the tool away. */
export const COMPLAINTS: Record<ProblemId, string> = {
  bite: '„Beim Zubeißen macht es immer klack!“',
  cavity: '„Au, da zieht es bei Süßem!“', plaque: '„Der fühlt sich ganz klebrig an.“', rotten: '„Der tut nur noch weh und müffelt!“', broken: '„Knacks! Ich hab auf einen Stein gebissen.“',
  missing: '„Da pfeift der Wind durch!“', stuck: '„Da hängt noch was vom Mittagessen.“', wobbly: '„Der wackelt, wenn ich puste!“', gums: '„Rundherum ist es rot und brennt!“',
  tartar: '„Der ist rau wie ein Felsen.“', root: '„Autsch! Ganz tief drin pocht es.“', crooked: '„Der steht den anderen im Weg.“', blueberry: '„Ich hab nur EINE Blaubeere gegessen. Oder hundert.“', microbes: '„Es kribbelt! Siehst du da was?“',
  coatedTongue: '„Meine Zunge trägt Pelz!“', dryLips: '„Meine Lippen sind trocken wie Wüstensand.“', carrot: '„Ich hab zu gierig geknabbert!“', fishbone: '„Etwas Spitzes piekst mich!“', icicle: '„B-b-brrr, ist der kalt!“',
  goldTooth: '„Arrr, da nagt der Holzwurm!“', brokenFang: '„Meine schöne Spitze ist weg!“', chappedLips: '„Meine Lippen haben Fetzen!“', dull: '„Und jetzt noch blitzblank, bitte!“', yellow: '„Strahlen will ich wie ein Filmstar!“',
};
/** What is still wrong before the later steps. */
const CLUES: Record<ToolId, string> = {
  drill: 'Tief drin sitzt noch etwas Faules.', shower: 'Da liegen noch Krümel und Schaum.', dryer: 'Der Zahn ist noch pitschnass.', filling: 'Sauber! Aber da ist noch ein Loch.', sealant: 'Alles sauber, aber noch offen.',
  suction: 'Hier steht das Wasser.', toothpaste: 'Glatt, aber noch nicht blitzblank.', brush: 'Da klebt noch etwas dran.', floss: 'Im Zwischenraum hängt noch ein Rest.', pick: 'Da steckt noch etwas fest.', scraper: 'Da sitzt noch etwas Hartes.',
  tongueCleaner: 'Der Pelz ist noch da.', xray: 'Von außen sieht man nichts.', syringe: 'Gefunden! Aber ohne Vorbereitung tut das weh.', spreader: 'Hier ist es viel zu eng.', pliers: 'Jetzt spürt er nichts mehr. Der Zahn muss raus!',
  spareTooth: 'Hier ist jetzt eine Lücke.', mouthwash: 'Hier schwimmen noch Keime herum.', loupe: 'Da ist etwas winzig Kleines.', glue: 'Alles trocken! Aber wie soll das Neue halten?', crown: 'Klebt! Jetzt fehlt der Hut.', bridge: 'Klebt! Aber die Lücke ist noch da.',
  braces: 'Platz ist da. Aber schief ist er noch.', lipBalm: 'Glatt, aber noch trocken.', razor: 'Da sind Haare im Weg.', whitener: 'Gesund, aber noch ganz gelb.', mirror: 'Schau mal genauer hin.',
};

/** Where the general sentence would be wrong. */
const NEEDED_FOR: Partial<Record<ProblemId, Partial<Record<ToolId, string>>>> = {
  blueberry: { shower: 'Erst die Beeren abbrausen!' },
  icicle: { dryer: 'Das Eis muss warm weggepustet werden!' },
  brokenFang: { spareTooth: 'Jetzt eine neue Spitze ankleben!' },
};
const TECHNIQUE_TEXT = { hold: 'dranhalten.', rub: 'hin und her reiben!', tug: 'dranhalten und ruckeln!', tap: 'mehrmals festklopfen!', steady: 'ganz ruhig halten.' } as const;
const FINE_TEXT: Record<FineKind, string> = {
  drill: 'Alles Braune wegbohren! Mach Pausen, sonst wird er heiß.', fill: 'Fülle das ganze Loch. Nicht kleckern!', scrub: 'Erwischst du jede Stelle? Auch am Rand!',
  rinse: 'Spül alles weg!', cover: 'Alles eindecken, auch an den Rändern!',
  hunt: 'Leuchte die Keime ruhig an! Die mit Herz sind nett.', scan: 'Such die wunden Stellen! Je näher, desto schneller piept es.', steady: 'Bleib ganz ruhig im Kreis!',
};
const STUFF_TEXT: Partial<Record<Stuff, string>> = {
  paste: 'Schäum den ganzen Zahn ein, auch an den Rändern!', foam: 'Reib allen Schaum weg, auch am Rand!', fur: 'Schab den ganzen Pelz von der Zunge!', suds: 'Spül die Zunge sauber!',
  flakes: 'Bürste die losen Hautfetzen sanft ab!', balm: 'Creme die Lippen ganz ein, bis in die Ecken!', crumbs: 'Zahnseide auf und ab, bis alle Krümel draußen sind!', gumline: 'Kratz den Rand am Zahnfleisch frei!',
  stump: 'Streich die ganze Bruchstelle mit Kleber ein!', socket: 'Kleber in die ganze Lücke!', carrot: 'Bürste alle Möhrenreste weg!',
};
const NOTE_TEXT = {
  slip: 'Ups! Da ist der Zahn gesund.', spill: 'Platsch! Da ist schon genug.', friend: 'He, der ist nett! Lass ihn leben.', hot: 'Puh, heiß! Kurz warten, bis er abkühlt.',
  cool: 'Abgekühlt! Weiter geht es.', found: 'Gefunden! Da ist noch eine Stelle.', astray: 'Huch! Zurück in den Kreis.',
} as const;
const HAT_TEXT = ['Mütze ab, bitte! Zieh dran.', 'Ein Kochtopf? Runter damit!', 'Ein Verkehrskegel? Zieh ihn ab!'] as const;
const GREETING_TEXT = { shades: 'Sonnenbrille ab! Zieh dran.', pat: 'Da hat jemand Angst. Streichle den Kopf!', highfive: 'Hallo! Schlag ein!' } as const;
export const GUISE_NAMES: Record<GuiseId, string> = {
  hero: 'Superheld', rabbit: 'Hase', lion: 'Löwe', dog: 'Hund', cat: 'Katze', yeti: 'Yeti', dino: 'Dinosaurier', sloth: 'Faultier', meerkat: 'Erdmännchen', pirate: 'Pirat', vampire: 'Vampir',
};
const GUISE_INTRO: Record<GuiseId, string> = {
  hero: 'Ein Superheld! Hoffentlich ohne Superangst.', rabbit: 'Hoppla, ein Hase! Der hat noch Möhre im Mund.', lion: 'Ein Löwe! Halt die Lampen fest!',
  dog: 'Wuff! Der Hund hat seine Zunge nicht im Griff.', cat: 'Miau! Sag ihr, dass alles gut ist.', yeti: 'Brrr, ein Yeti! Wer hat den Trockner?',
  dino: 'Ein Dinosaurier! Der hat seit 66 Millionen Jahren nicht geputzt.', sloth: 'Das … Faultier … kommt … gleich …', meerkat: 'Ein Erdmännchen! Ganz ruhig, kein Adler da.',
  pirate: 'Arrr! Ein Pirat mit Holzzahn!', vampire: 'Ein Vampir! Bloß kein Licht. Und kein Knoblauch!',
};
const QUIRK_TEXT: Partial<Record<GuiseId, string>> = {
  lion: '„ROOOAAAAR!“', cat: '„Schnurrrrrrr …“', vampire: '„Aaah! Zu hell! Zu hell!“', pirate: 'Arrr! „Ich will einen Goldzahn!“', meerkat: '„Schnüff, schnüff?“',
};

/** Short, true facts after each healed problem. */
export const FACTS: Record<ProblemId, readonly [string, string]> = {
  bite: ['Buntes Papier zeigt, wo ein Zahn zu hoch ist!', 'Schon ein Haar zwischen den Zähnen kannst du spüren!'],
  carrot: ['Möhren sind ein super Snack für Zähne!', 'Hasenzähne wachsen ein Leben lang nach!'],
  fishbone: ['Katzen haben 30 Zähne!', 'Milch und Käse enthalten Kalzium. Das macht Zähne stark!'],
  icicle: ['Auf Eis beißen kann Risse in den Zahn machen!', 'Tut Kaltes am Zahn weh? Sag es dem Zahnarzt!'],
  goldTooth: ['Gold hält im Mund jahrzehntelang!', 'Früher gab es wirklich Zähne aus Holz und Knochen!'],
  brokenFang: ['Die spitzen Zähne heißen Eckzähne. Du hast vier!', 'Eckzähne haben die längsten Wurzeln!'],
  cavity: ['Karies-Keime machen aus Zucker Säure. Die frisst Löcher!', 'Zahnschmelz ist das Härteste im ganzen Körper!'],
  plaque: ['Zweimal täglich putzen, je zwei Minuten!', 'Abends nach dem Putzen: nichts Süßes mehr!'],
  rotten: ['Kleine Löcher früh füllen, dann muss kein Zahn raus!', 'Zweimal im Jahr zur Kontrolle, dann findet man Löcher früh!'],
  broken: ['Beim Skaten und Hockey schützt ein Zahnschutz!', 'Zähne sind keine Flaschenöffner!'],
  missing: ['Zahn ausgeschlagen? In eine Zahnrettungsbox und schnell zum Zahnarzt!', 'Eine Brücke hält sich an den Nachbarzähnen fest!'],
  stuck: ['Zahnseide kommt dahin, wo keine Bürste hinkommt!', 'Auch die Zwischenräume wollen geputzt werden!'],
  wobbly: ['Kinder haben 20 Milchzähne. Alle fallen mal aus!', 'Erwachsene haben bis zu 32 Zähne!'],
  gums: ['Blutet das Zahnfleisch oft? Dann ab zum Zahnarzt!', 'Gesundes Zahnfleisch ist rosa und fest!'],
  tartar: ['Zahnstein ist harter Belag. Den schafft nur die Praxis!', 'Wer gründlich putzt, bekommt weniger Zahnstein!'],
  root: ['Im Zahn stecken Nerven. Darum tut er manchmal weh!', 'Röntgen zeigt, was unter dem Zahnfleisch steckt!'],
  crooked: ['Eine Zahnspange schiebt Zähne ganz langsam gerade!', 'Mit Spange heißt es: besonders gut putzen!'],
  blueberry: ['Blaubeeren sind gesund! Die Farbe geht wieder weg.', 'Nach dem Naschen hilft ein Schluck Wasser!'],
  microbes: ['In deinem Mund leben mehr Bakterien als Menschen auf der Erde!', 'Viele Bakterien im Mund sind nützlich. Nur zu viel Zucker macht sie gemein!'],
  coatedTongue: ['Auch auf der Zunge wohnen Bakterien!', 'Eine saubere Zunge hilft gegen Mundgeruch!'],
  dryLips: ['Ablecken macht Lippen noch trockener!', 'Wasser trinken hilft auch den Lippen!'],
  dull: ['Putzen: erst Kauflächen, dann außen, dann innen!', 'Abends putzen ist am wichtigsten, nachts schläft die Spucke!'],
  yellow: ['Kaffee und Tee färben Zähne. Putzen hilft vorbeugen!', 'Bleaching ist nur etwas für Erwachsene und den Zahnarzt!'],
  chappedLips: ['Kälte und Wind machen Lippen spröde!', 'Nicht an den Lippen knabbern, lieber eincremen!'],
};

/** Urgent hints interrupt the voice; silent ones are only shown. */
export type Tone = 'normal' | 'urgent' | 'silent';

/** Draws the read-only game state. Never changes the game. */
export class Scene {
  readonly view = new Container();
  layout: Layout;
  private hud: Hud;
  private patient: PatientView | null = null;
  private patientNumber = 0;
  private readonly lamps = new LampsView();
  private readonly hand = new HandView((id: ToolId) => new ToolArt(id));
  private readonly fx = new Fx();
  private readonly party = new PartyView();
  private readonly patientSlot = new Container();
  private readonly hudSlot = new Container();
  private readonly overlaySlot = new Container();
  private readonly shaker = new Container();
  private bib: BibView | null = null;
  private bibAt = { x: 0, y: 1100 };
  private readonly bibSlot = new Container();
  private readonly germs = new Germs();
  private readonly xray = new XrayView();
  private readonly loupe = new LoupeView();
  private readonly trinkets = new FallingTrinkets();
  readonly gallery: GalleryView;
  private readonly turnCall = new TurnCall();
  /** A fact is on display; tool names must not wipe it away. */
  private factUntil = 0;
  /** Praise for a diagnosis outlasts the opening of the loupe. */
  private praisedUntil = 0;
  private readonly sucker = new SuckerView();
  private leaving: PatientView | null = null;
  private leaveTime = 0;
  private fact = 0;
  /** Touch input: no finger down, the hand waits beside the mouth. */
  resting = false;
  /** The button that sets off the tool. */
  set trigger(trigger: Press) { this.hand.trigger = trigger; }
  private rest = 0;
  private shake = 0;
  private roar = 0;
  private arrival = 0;
  private captionUntil = 0;
  private confetti = 0;
  private spray = 0;
  private tray = 0;
  /** Tool the shelf was last driven to on the easy level. */
  private wanted: ToolId | null = null;
  /** Moves the shelf of tools on phones. */
  readonly rail = new RailScroll();
  readonly camera = new Camera();
  /** Where the child has put the panels, apart for phones and tablets. */
  arrangement: Record<'phone' | 'tablet', Offsets> = { phone: {}, tablet: {} };
  private carried: { panel: Panel; by: Offset } | null = null;
  /** Everything the camera shows, behind and in front of the controls. */
  private readonly back = new Container();
  private readonly front = new Container();

  /** `snap` turns the patient into a texture for the photo wall. */
  private readonly assistant = new AssistantView();
  private readonly surprise = new SurpriseView();

  constructor(width: number, snap: Snap) {
    this.gallery = new GalleryView(snap);
    this.gallery.view.zIndex = 6;
    this.turnCall.view.zIndex = 7;
    this.layout = createLayout(width, TRAYS[0]!);
    this.hud = new Hud(this.layout, this.tray);
    this.shaker.addChild(this.party.back, this.patientSlot, this.lamps.light, this.lamps.view, this.xray.view, this.party.front);
    this.hudSlot.zIndex = 1;
    this.loupe.view.zIndex = 0.45;
    this.bibSlot.zIndex = 1.5;
    this.hand.view.zIndex = 2;
    this.germs.view.zIndex = 3;
    this.trinkets.view.zIndex = 1.8;
    this.fx.view.zIndex = 4;
    this.assistant.view.zIndex = 0.8;
    this.surprise.view.zIndex = 0.7;
    this.overlaySlot.zIndex = 5;
    this.front.zIndex = 1.5;
    for (const c of [this.view, this.back, this.front]) c.sortableChildren = true;
    this.back.addChild(this.shaker, this.loupe.view, this.hand.view, this.assistant.view, this.surprise.view);
    this.back.addChildAt(this.sucker.view, this.back.getChildIndex(this.hand.view));
    this.front.addChild(this.bibSlot, this.trinkets.view, this.germs.view, this.fx.view);
    this.view.addChild(this.back, this.hudSlot, this.front, this.checklist.view, this.overlaySlot, this.gallery.view, this.turnCall.view);
    this.attachHud();
  }

  resize(width: number, compact: boolean, state?: ReadonlyGameState, lit = this.layout.lit): void {
    if (Math.abs(width - this.layout.width) < 1 && compact === this.layout.compact && lit === this.layout.lit) return;
    const moved = lit !== this.layout.lit;
    this.rebuild(this.plan(width, compact, lit), state);
    if (moved) this.hud.entrance = 1;
  }

  private plan(width: number, compact: boolean, lit: boolean): Layout {
    const layout = createLayout(width, this.laid ?? TRAYS[this.tray]!, compact, lit, this.laid !== null);
    // Preparation and blackout need room for lamps, switches and bib.
    if (lit) movePanels(layout, this.arrangement[layout.rail ? 'phone' : 'tablet']);
    if (this.laid) {
      // The small tools come to the tray like all others; only the sucker and the mirror keep their places, they can be used at any time.
      const wide = layout.pins.find((p) => p.tool === 'mirror')?.rect;
      layout.pins = layout.pins.filter((p) => p.tool === 'suction' || p.tool === 'mirror').map(({ tool, rect }) => ({ tool, rect: wide ? { ...rect, x: wide.x, w: wide.w } : rect }));
      const empty = this.laid.length === 0;
      layout.handles = layout.handles.filter((h) => h.panel !== 'pins' && !(empty && h.panel === 'tools'));
    }
    return layout;
  }

  private rebuild(layout: Layout, state?: ReadonlyGameState): void {
    const { hint } = this.hud;
    this.layout = layout;
    this.moveRail(0);
    this.hud.view.destroy({ children: true });
    this.hud.overlay.destroy({ children: true });
    this.hud = new Hud(this.layout, this.tray, this.laid !== null);
    this.hud.caption(hint);
    this.hud.shownGrip = this.grip;
    this.attachHud();
    if (state) this.gallery.build(state, this.layout);
  }

  /** Shows the grip of one box, or none. */
  private grip: Panel | null = null;
  get shownGrip(): Panel | null { return this.grip; }
  set shownGrip(panel: Panel | null) { this.grip = this.hud.shownGrip = panel; }

  private get offsets(): Offsets {
    return this.arrangement[this.layout.rail ? 'phone' : 'tablet'];
  }

  /** Shows a panel on its way with the finger. */
  carryPanel(panel: Panel, dx: number, dy: number): void {
    const { base, width, offsets } = this.layout;
    const from = offsets[panel];
    const to = clampOffset(base[panel], width, { x: from.x + dx, y: from.y + dy });
    this.carried = { panel, by: { x: to.x - from.x, y: to.y - from.y } };
  }

  /** Leaves the carried panel where it is. */
  dropPanel(): void {
    if (!this.carried) return;
    const { panel, by } = this.carried;
    const from = this.layout.offsets[panel];
    this.offsets[panel] = settle(this.layout, panel, { x: Math.round(from.x + by.x), y: Math.round(from.y + by.y) });
    this.replan();
  }

  /** The system took the finger away, so the panel goes back to where it came from. */
  cancelPanel(): void {
    this.carried = null;
  }

  resetPanel(panel: Panel): void {
    delete this.offsets[panel];
    this.replan();
  }

  private replan(): void {
    this.carried = null;
    const { width, compact, lit } = this.layout;
    this.rebuild(this.plan(width, compact, lit));
  }

  private showTray(tray: number, direction: 1 | -1): void {
    this.tray = tray;
    if (this.laid) return;
    const { rail } = this.layout;
    if (rail) return trayAt(rail) === tray ? undefined : this.rail.follow(rail, tray);
    this.layout = this.plan(this.layout.width, this.layout.compact, this.layout.lit);
    this.hud.showTray(this.layout, tray, direction);
  }

  /** Easy level: the shelf shows every new tool once, afterwards it stays where the child leaves it. */
  private bringTool(state: ReadonlyGameState): void {
    if (this.laid) return;
    const { rail } = this.layout;
    const step = nextStep(state);
    const tool = step.type === 'tooth' || step.type === 'obstacle' ? step.tool : null;
    if (tool === this.wanted) return;
    this.wanted = tool;
    if (rail && tool && state.level === 'easy' && state.tool.active !== tool && this.hud.wayTo(tool)) this.rail.follow(rail, state.tray, tool);
  }

  /** Whose face is drawn. */
  shownLook: ReadonlyGameState['patient']['look'] | null = null;
  /** Shows only the tools that are needed right now. */
  lean = false;
  private laid: ToolId[] | null = null;
  private layOut(state: ReadonlyGameState): void {
    const laid = this.lean ? laidOut(toolNow(state), state.tool.active).filter((t) => t !== 'suction') : null;
    if (laid?.join() === this.laid?.join()) return;
    this.laid = laid;
    const { width, compact, lit } = this.layout;
    this.rebuild(this.plan(width, compact, lit));
    if (laid) return;
    // The shelf is back, but it has forgotten where it was.
    this.wanted = null;
    this.rail.byHand = false;
    if (this.layout.rail) this.rail.follow(this.layout.rail, state.tray);
  }

  /** What is needed next, as a picture for the note. */
  private sign(state: ReadonlyGameState): Sign | null {
    const step = nextStep(state);
    switch (step.type) {
      case 'lamp': return LAMP;
      case 'bib': return BIB;
      case 'mirror': if (step.go === 'open') return toolSign('mirror', () => new ToolArt('mirror')); return FINGER;
      case 'greet': case 'germ': return FINGER;
      case 'order': return drawing(`order:${step.order}`, (g) => { orderIcon(g, step.order); g.scale.set(0.92); });
      case 'obstacle': case 'tray': case 'tooth': {
        const { tool } = step;
        if (!tool) return FINGER;
        const secret = step.type !== 'obstacle' && step.tooth !== null && state.closeup === null && isSecret(state, step.tooth);
        if (atGlass(state)) return FINGER;
        return secret ? SECRET : toolSign(tool, () => new ToolArt(tool));
      }
      default: return null;
    }
  }

  private moveRail(dt: number): void {
    const { rail } = this.layout;
    if (!rail) return;
    const before = rail.scroll;
    this.rail.update(rail, dt);
    if (rail.scroll !== before) this.layout.slots = visibleSlots(rail);
  }

  /** The tray a child has scrolled to, or null if the shelf was not moved by hand. */
  get chosenTray(): number | null {
    return !this.laid && this.layout.rail && this.rail.byHand ? trayAt(this.layout.rail) : null;
  }

  /** Tells what the collection has learned from this patient. */
  discover(guise: GuiseId | null, problems: readonly ProblemId[], stars: number, state: ReadonlyGameState): void {
    const news = guise ? GUISE_NAMES[guise] : problems.length === 1 ? `„${PROBLEM_NAMES[problems[0]!]}“` : `${problems.length} Entdeckungen`;
    this.say(`${state.patient.hard ? 'Härtefall gemeistert! ' : stars === 3 ? 'Zauberhände! ' : ''}Neu im Sammelheft: ${news}!`, state, 4);
  }

  pullSwitch(lamp: number, drag: { dx: number; dy: number } | null): void {
    this.lamps.pulls[lamp] = drag;
  }

  /** Unfolds the list of everything that is wrong, or folds it up. */
  readonly checklist = new Checklist(PROBLEM_NAMES);
  toggleChecklist(): void {
    this.checklist.open = !this.checklist.open;
    hit(this.hud.counter);
  }

  private attachHud(): void {
    this.hud.readable = this.canRead;
    this.hudSlot.addChild(this.hud.view);
    this.overlaySlot.addChild(this.hud.overlay);
  }

  /** The note as it can be read aloud. */
  get hint(): string {
    return this.hud.hint;
  }

  /** How the note wants to be read. */
  tone: Tone = 'normal';

  /** A message from outside the game, such as the album. */
  notice(text: string, state: ReadonlyGameState): void {
    this.say(text, state, 4, 'urgent');
  }

  private canRead = false;
  set readable(on: boolean) {
    this.canRead = on;
    this.hud.readable = on;
  }

  private say(text: string, state: ReadonlyGameState, seconds = 2.6, tone: Tone = 'normal'): void {
    this.tone = tone;
    this.hud.caption(text);
    this.captionUntil = state.time + seconds;
  }

  /** With two players the assistant is asked by name. */
  private catcher(state: ReadonlyGameState): string {
    const name = state.players[1 - state.player];
    return name ? `${name}! ` : '';
  }

  private toothPoint(state: ReadonlyGameState, tooth: number): Pt {
    const p = toScenePoint(spotBox(tooth, state.patient.mouthOpen), state.patient.head);
    return [p.x, p.y];
  }

  handle(event: GameEvent, state: ReadonlyGameState): void {
    switch (event.type) {
      case 'turnAnnounced': this.turnCall.announce(state.players[event.player]!, event.player, `${state.players[1 - event.player]!} hilft mit Teddy und Sauger`); break;
      case 'turnBegun': this.introduce(state); break;
      case 'photoTaken': this.gallery.take(event.photo, this.patient!.view, state.patient.look.background, state.players.length > 0); this.say(`Klick! Foto von ${event.photo.name}.${event.photo.stars === 3 ? ' Du hast Zauberhände!' : ''}${state.patient.hard ? ' Härtefall gemeistert!' : ''}`, state, 3); break;
      case 'wallToggled': this.gallery.toggle(event.open, state, this.layout); break;
      case 'patientArrived': {
        this.arrival = 1;
        this.captionUntil = 0;
        this.introduce(state);
        break;
      }
      case 'lampSwitched': this.lamps.bump(event.lamp); break;
      case 'lampAligned': this.lamps.bump(event.lamp); this.fx.burst('star', 5, 0, 625, { speed: 420, gravity: 0, life: 0.5 }); break;
      case 'lightsReady': this.say('Volle Beleuchtung!', state, 1.6); break;
      case 'stroked': {
        const [x, y] = [(Math.random() - 0.5) * 260, 150];
        this.fx.burst('star', 3, x, y, { speed: 260, gravity: -200, life: 0.8, tint: 0xff7fb4 });
        break;
      }
      case 'greetingTugged': this.patient?.greeting.bump(); break;
      case 'greeted': {
        this.patient?.greeting.release(event.greeting, [event.pull.x, event.pull.y]);
        const [x, y, r] = GREETING_SPOTS[event.greeting][0]!;
        this.fx.burst('star', event.greeting === 'highfive' ? 14 : 8, x, y, { speed: 380 + r, gravity: 200, life: 0.7, ...(event.greeting === 'pat' && { tint: 0xff7fb4 }) });
        if (event.greeting === 'highfive') this.shake = 0.7;
        this.say(event.greeting === 'hat' ? 'Piep! Da wohnt ja jemand!' : { shades: 'Aha, da sind ja Augen!', pat: 'Ahhh … schon viel besser!', highfive: 'Klatsch! Wir sind ein Team!' }[event.greeting], state, 2.2);
        break;
      }
      case 'bibWorn': this.fx.burst('star', 7, 0, 810, { speed: 460, gravity: 300, life: 0.6 }); this.say('Sitzt, wackelt und hat Luft!', state, 1.8); break;
      case 'bibMissed': this.say('Das Lätzchen gehört um den Hals!', state); break;
      case 'tooDark': this.say('Zu dunkel! Erst alle Lampen an.', state, 2.6, 'urgent'); break;
      case 'orderGiven': this.hud.press(event.order); this.say(event.order === 'eyesClose' && !state.patient.eyesResting ? '„Darf ich gucken?“' : ORDER_CAPTIONS[event.order], state, 1.5); break;
      case 'suckerHooked': this.say('Schlürfi hängt und saugt! Nimm dir ein anderes Gerät.', state, 3); break;
      case 'suckerGone': this.sucker.release(event.side, event.fell); if (event.fell) this.say('Plopp! Schlürfi ist rausgefallen.', state, 2.2); break;
      case 'fidget': this.say(event.what === 'sleep' ? 'Zzzzz … Eingeschlafen! Weck es auf!' : event.what === 'mouth' ? 'Ups! Der Mund ist wieder zu.' : state.patient.look.guise === 'dog' ? 'Hechel, hechel! Zunge rein!' : 'He! Die Zunge ist im Weg.', state, 3.5, 'urgent'); break;
      case 'toolTaken': if (state.time > this.factUntil) this.say(event.tool === 'suction' && canHook(state) ? 'Schlürfi: Häng ihn in einen Kreis am Mund!' : `${TOOL_NAMES[event.tool]}: ${TECHNIQUE_TEXT[techniqueOf(event.tool)]}`, state, event.tool === 'suction' && canHook(state) ? 4 : 1.8, 'silent'); break;
      // Help wins over whatever is written there.
      case 'helpShown': this.captionUntil = this.factUntil = 0; break;
      case 'trayTurned': this.showTray(event.tray, event.direction); break;
      case 'mirrorRefused':
        this.say(state.obstacle ? 'Erst muss der Mund frei sein!' : !state.lamps.every((l) => l.on) ? 'Zu dunkel! Erst Licht an.' : 'Gleich! Hier ist gerade was los.', state, 2.4, 'urgent');
        break;
      case 'examined': {
        const { tooth } = event;
        if (tooth === null) { this.say('Der ist kerngesund!', state, 1.6); break; }
        this.factUntil = 0;
        this.say(COMPLAINTS[state.teeth[tooth]!.problem!], state, 3, 'urgent');
        const seen = state.mirror && mirrorPoint(state.mirror, tooth, state.patient.mouthOpen);
        this.fx.burst('star', 6, ...(seen ? [LOUPE.x + seen.x, LOUPE.y + seen.y] as const : this.toothPoint(state, tooth)), { speed: 300, gravity: 0, life: 0.5, tint: 0xffffff });
        break;
      }
      case 'diagnosed': this.praisedUntil = state.time + 2.2; this.say(`Richtig erkannt! ${PROBLEM_NAMES[state.teeth[event.tooth]!.problem!]}.`, state, 2.4); break;
      case 'wrongTool': this.say(state.level === 'tricky' && event.tries < 2 ? 'Hm, das hilft hier nicht. Schau genau hin!' : NEEDED_FOR[state.teeth[event.tooth]!.problem!]?.[event.needed] ?? NEEDED[event.needed], state, 3.5, 'urgent'); break;
      case 'reaction':
        this.shake = event.reaction === 'dodge' ? 1 : 0;
        this.say({ dodge: 'Autsch! Doch nicht da!', wet: 'Iiiih, nass!', tickle: 'Hihihi, das kitzelt!' }[event.reaction], state);
        break;
      case 'quirk':
        if (event.guise === 'lion') {
          this.roar = 1;
          this.shake = 1;
          const m = toScenePoint({ x: 0, y: 620 }, state.patient.head);
          for (let i = 0; i < 16; i++) this.fx.spawn('puff', m.x, m.y, { speed: 900, life: 0.7, gravity: 0, scale: 1.6 });
        }
        // Sniffing at a new tool must not hide what a child is reading.
        if (QUIRK_TEXT[event.guise] && !(event.guise === 'meerkat' && state.time < this.factUntil)) this.say(QUIRK_TEXT[event.guise]!, state, event.guise === 'meerkat' ? 1.2 : 2.4);
        break;
      case 'mumbled': this.hud.press(event.order); this.patient?.obstacle.bump(); this.say(OBSTACLE_TEXT[event.obstacle].mumble, state, 1.6); break;
      case 'bubbleBurst': this.fx.burst('star', 12, 0, 580, { speed: 700, gravity: 300, life: 0.6, tint: 0xff9ad2 }); this.shake = 1; this.say('PENG! Jetzt zieh das Kaugummi ab!', state); break;
      case 'obstacleTugged': this.patient?.obstacle.bump(); this.say(event.obstacle === 'longBeard' ? 'Aua! Ziehen hilft nicht. Hol den Rasierer!' : 'Es bewegt sich! Weiter!', state, event.obstacle === 'longBeard' ? 2.4 : 1.4); break;
      case 'obstacleGone':
        this.patient?.obstacle.release(event.pull);
        this.fx.burst('star', 9, 0, 570, { speed: 520, gravity: 200, life: 0.7 });
        this.say(OBSTACLE_TEXT[event.obstacle].gone, state, 3.6);
        break;
      case 'shaved':
        this.fx.burst('hair', 14, state.tool.tip.x, state.tool.tip.y, { speed: 420, life: 1.1, tint: event.what === 'beard' ? state.patient.look.beardColor : state.patient.look.browColor });
        this.say(event.what === 'beard' ? 'Glatt wie ein Babypopo!' : 'He! Meine Augenbraue!', state, 2.6);
        break;
      case 'clipped':
        this.trinkets.drop(event.what, state.patient.look, state.tool.tip.x, state.tool.tip.y);
        this.fx.burst('star', 4, state.tool.tip.x, state.tool.tip.y, { speed: 380, gravity: 900, life: 0.9, scale: 0.8 });
        this.say({ earring: 'Klips! Der Ohrring ist ab.', necklace: 'Klips! Tschüss, Kette!', piercing: 'Klips! Das Piercing ist ab.' }[event.what], state);
        break;
      case 'washedOff': this.say('Die ganze Schminke ist futsch!', state); break;
      case 'helperTaken': case 'helperWanted': break;
      case 'surpriseStarted':
        this.loupe.hush();
        this.shake = 0.8;
        this.say({ blackout: state.patient.look.guise === 'vampire' ? 'Stromausfall! Der Vampir jubelt. Alle Lampen wieder an!' : 'Rums! Stromausfall! Alle Lampen wieder an!', germs: `${this.catcher(state)}Keime entwischt! Tipp sie an!`, hiccups: 'Hicks! Schluckauf! Nach jedem Hicks schlucken!' }[event.surprise], state, 3, 'urgent');
        break;
      case 'surpriseOver':
        this.say(event.solved ? { blackout: 'Es werde Licht! Puh.', germs: 'Alle gefangen! Ab ins Zahnputzglas!', hiccups: 'Weg ist er! … Hoffentlich.' }[event.surprise] : event.surprise === 'germs' ? 'Weg sind sie! Beim nächsten Putzen kriegen wir sie.' : 'Der Schluckauf hat sich gelangweilt.', state, 2.6);
        break;
      case 'germCaught': {
        const { surprise } = state;
        const p = toScenePoint(germAt(surprise!.germs[event.germ]!, state.time - surprise!.startedAt), state.patient.head);
        this.fx.burst('foam', 12, p.x, p.y, { speed: 380, gravity: 300, life: 0.6 });
        this.fx.burst('star', 5, p.x, p.y, { speed: 420, gravity: 0, life: 0.5 });
        break;
      }
      case 'hiccup': {
        this.shake = Math.max(this.shake, 0.25);
        const p = toScenePoint({ x: 0, y: 590 }, state.patient.head);
        this.surprise.hic(p.x, p.y, state.patient.look.guise);
        break;
      }
      case 'swallowedEarly': this.say('Verschluckt! Hihi. Warte auf den nächsten Hicks!', state, 1.8, 'urgent'); break;
      case 'blind': this.say('Hihi, das war die Nase! Ich seh nix. Licht an!', state, 2.2, 'urgent'); break;
      case 'teamwork':
        this.say('Teamwork! Zusammen geht es schneller!', state, 2.4);
        for (const { id } of state.helpers) this.fx.burst('star', 8, HELPER_HOME[id].x, HELPER_HOME[id].y, { speed: 420, gravity: 300, life: 0.7 });
        break;
      case 'fineOpened': if (state.time >= this.praisedUntil) this.captionUntil = 0; break;
      case 'gameNote': {
        const game = openGame(state);
        if (game) this.loupe.games.handle(event.note, game);
        const text = gameNoteText(event.game, event.note);
        if (text) this.say(text, state, 1.6);
        break;
      }
      case 'fineNote': {
        const { note, at } = event;
        if (note === 'ping') break;
        if (note === 'caught') {
          this.fx.burst('foam', 9, at.x, at.y, { speed: 340, gravity: 300, life: 0.5 });
          this.fx.burst('star', 4, at.x, at.y, { speed: 380, gravity: 0, life: 0.5 });
          break;
        }
        if (note !== 'cool' && note !== 'found') this.loupe.bump();
        this.say(NOTE_TEXT[note], state, 1.9, 'urgent');
        break;
      }
      case 'fineDone':
        this.loupe.praiseWith(event.stars);
        this.fx.burst('star', event.stars * 7, LOUPE.x, LOUPE.y, { speed: 620, gravity: 300, life: 0.8 });
        break;
      case 'toolKnocked': {
        const [x, y] = this.visibleTip(state);
        this.fx.burst('star', 3, x, y, { speed: 300, gravity: 500, life: 0.4, scale: 0.8 });
        this.shake = Math.max(this.shake, 0.12);
        break;
      }
      case 'stepDone': {
        const [x, y] = this.toothPoint(state, event.tooth);
        this.fx.burst('star', 5, x, y, { speed: 320, gravity: 200, life: 0.6, scale: 0.8 });
        if (event.tool === 'syringe') this.say('Alles taub! Jetzt tut nichts mehr weh.', state);
        if (event.tool === 'drill') this.germs.escape(x, y);
        break;
      }
      case 'finishing':
        this.say(event.problem === 'dull' ? 'Alles heil! Zum Schluss alle Zähne putzen.' : 'Alles heil! Aber noch ganz gelb: Zeit fürs Bleaching.', state, 3.5);
        this.factUntil = this.captionUntil;
        break;
      case 'toothHealed': {
        const [x, y] = this.toothPoint(state, event.tooth);
        this.fx.burst('star', 16, x, y, { speed: 520, gravity: 260, life: 0.95, scale: 1.25 });
        this.say(FACTS[state.teeth[event.tooth]!.problem!][this.fact++ % 2]!, state, 4.5);
        this.factUntil = this.captionUntil;
        break;
      }
      case 'partyStarted': this.fx.burst('confetti', 70, 0, 500, { speed: 1200, gravity: 700, life: 3 }); break;
      default: break;
    }
  }

  private introduce(state: ReadonlyGameState): void {
    const { guise } = state.patient.look;
    const { name, returning, hard } = state.patient;
    const long = state.greetings.some((g) => !g.done) ? 2.6 : 4;
    if (returning) this.say(`${name} ist wieder da! Diesmal zwickt es woanders.`, state, long);
    if (hard) this.say(`Härtefall! ${remainingTeeth(state)} Baustellen auf einmal!`, state, long);
    if (guise) this.say(GUISE_INTRO[guise], state, state.greetings.some((g) => !g.done) ? 2.4 : 4);
  }

  update(state: ReadonlyGameState, dt: number): void {
    const time = state.time;
    // The hospital may send somebody else before the very first visit has begun.
    const replaced = state.patientNumber === this.patientNumber && state.patient.look !== this.shownLook;
    if (state.patientNumber !== this.patientNumber || replaced) {
      this.patientNumber = state.patientNumber;
      this.shownLook = state.patient.look;
      this.leaving?.view.destroy({ children: true });
      this.leaving = this.patient;
      // Nobody has seen the one before, so nobody leaves.
      if (replaced) { this.patient?.view.destroy({ children: true }); this.leaving = null; }
      this.leaveTime = 0;
      this.patient = new PatientView(state.patient.look);
      this.patientSlot.addChild(this.patient.view);
      this.bibSlot.removeChildren().forEach((c) => c.destroy({ children: true }));
      this.bib = new BibView(state.bib.style);
      this.bibSlot.addChild(this.bib.view);
      this.bibAt = { x: 0, y: 1200 };
      this.arrival = 1;
    }
    if (this.leaving) {
      this.leaveTime += dt;
      this.leaving.leave(Math.min(1, this.leaveTime / this.leaving.exit), this.layout.width);
      if (this.leaveTime >= this.leaving.exit) {
        this.leaving.view.destroy({ children: true });
        this.leaving = null;
      }
    }
    if (!this.leaving || this.leaveTime > this.leaving.exit * 0.67) this.arrival *= Math.exp(-dt * 5);
    // A tool taken from another part of the shelf does not move it.
    if (state.tray !== this.tray) {
      if (this.layout.rail && state.tool.active) this.tray = state.tray;
      else this.showTray(state.tray, 1);
    }
    this.patient!.view.position.y = this.arrival * 900;
    this.patient!.update(state, time, dt);
    this.updateBib(state, dt);
    this.xray.update(state, time, dt);
    this.loupe.update(state, dt);
    // Once everything is lit the lamps leave; they return when one goes out.
    const lit = (state.phase === 'treat' || state.phase === 'party') && state.lamps.every((l) => l.on);
    if (lit !== this.layout.lit) this.resize(this.layout.width, this.layout.compact, state, lit);
    this.layOut(state);
    this.bringTool(state);
    this.moveRail(dt);
    this.camera.approach(lit && state.phase === 'treat' ? this.layout.zoom : 1, dt);
    for (const c of [this.back, this.front]) {
      c.scale.set(this.camera.zoom);
      c.position.y = this.camera.top;
    }
    this.lamps.update(state, this.layout, time, this.leaving !== null);

    this.roar *= Math.exp(-dt * 1.6);
    this.lamps.view.position.x = Math.sin(time * 34) * this.roar * 26;
    this.bibSlot.position.set(Math.sin(time * 52) * this.roar * 16, 0);
    this.shake *= Math.exp(-dt * 5);
    this.shaker.position.set(Math.sin(time * 71) * this.shake * 14, Math.cos(time * 63) * this.shake * 10);

    const elapsed = state.time - state.partyAt;
    this.party.update(state.phase === 'party', elapsed, state.patientNumber, time, this.layout.width);
    this.emitEffects(state, dt);
    this.fx.update(dt);
    this.germs.update(dt);
    this.trinkets.update(dt);
    this.surprise.update(state, time, dt);
    this.sucker.update(state, time, dt);
    this.assistant.update(state, time, dt, (this.layout.base.note.x + this.layout.base.note.w) / this.camera.zoom, ((this.layout.rail ? this.layout.base.tools : this.layout.base.orders).x - 14) / this.camera.zoom);
    this.gallery.update(state, dt, this.layout.width);
    this.turnCall.update(state.announcing, dt, this.layout.width);

    const { tool } = state;
    const touched = tool.contact.kind === 'tooth' ? state.teeth[tool.contact.tooth]! : null;
    const progress = (tool.working || state.closeup !== null) && touched && !atGlass(state) ? touched.progress : null;
    this.hand.setTool(atGlass(state) ? null : tool.active);
    this.hand.ghost = state.closeup !== null;
    const tip = this.visibleTip(state);
    const { rail, tray, loose } = this.layout;
    const overTools = (x: number, y: number, from: number): boolean => {
      const p = this.camera.toScreen({ x, y });
      return rail || loose ? contains(tray, p.x, p.y) : y > from;
    };
    const parked = overTools(tool.tip.x, tool.tip.y, 780);
    this.rest += ((this.resting && (!this.hand.trigger?.on || parked) ? 1 : 0) - this.rest) * (1 - Math.exp(-dt * 9));
    this.hand.parked = this.rest > 0.05;
    const home: Pt = parked ? [272, 690] : [tip[0] + 150 * this.hand.side, tip[1] + 70];
    const at = (k: 0 | 1): number => tip[k] + (home[k] - tip[k]) * this.rest;
    this.hand.update(at(0), at(1), time, tool.down, progress ?? 0);
    this.hand.view.alpha = parked ? 1 : 1 - this.rest * 0.35;
    // The sleeve stays behind tray and buttons while treating, so everything remains visible.
    const behind = !overTools(at(0), at(1), 800);
    this.hand.view.zIndex = behind ? 0.5 : 2;
    const layer = behind ? this.back : this.front;
    if (this.hand.view.parent !== layer) layer.addChild(this.hand.view);
    const inLoupe = state.closeup !== null;
    const aim = fineAim(state);
    const target: Pt | null = inLoupe ? [-172, 262] : tool.contact.kind === 'tooth' ? this.toothPoint(state, tool.contact.tooth) : null;
    const { step } = state.hint;
    const mouth = toScenePoint({ x: 0, y: 590 }, state.patient.head);
    const hint: Pt | null = aim ? [aim.x, aim.y] : step.type === 'obstacle' || (step.type === 'tray' && step.tooth === null) ? [mouth.x, mouth.y]
      : (step.type === 'tooth' || step.type === 'tray') && step.tooth !== null ? this.toothPoint(state, step.tooth) : null;
    const onScreen = (p: Pt | null): Pt | null => {
      if (!p) return null;
      const { x, y } = this.camera.toScreen({ x: p[0], y: p[1] });
      return [x, y];
    };
    this.hud.hintTooth = onScreen(hint);
    if (time > this.captionUntil) {
      this.tone = 'normal';
      this.hud.caption(this.instruction(state));
    }
    this.hud.needs(this.sign(state));
    this.checklist.update(state, this.layout, time, dt, (spot) => { const [x, y] = this.toothPoint(state, spot); const p = this.camera.toScreen({ x, y }); return [p.x, p.y]; });
    this.hud.update(state, time, dt, onScreen(target), progress, this.camera, this.carried);
  }

  /** The hand visibly snaps to the sick tooth it is helping with. */
  private visibleTip(state: ReadonlyGameState): Pt {
    const { tip, contact } = state.tool;
    if (state.closeup !== null || contact.kind !== 'tooth' || contact.tooth >= TOOTH_COUNT) return [tip.x, tip.y];
    const box = spotBox(contact.tooth, state.patient.mouthOpen);
    const p = toFace(tip, state.patient.head);
    const near = (v: number, c: number, half: number): number => Math.min(c + half, Math.max(c - half, v));
    const q = toScenePoint({ x: near(p.x, box.x, box.width * 0.3), y: near(p.y, box.y, box.height * 0.3) }, state.patient.head);
    return [q.x, q.y];
  }

  private updateBib(state: ReadonlyGameState, dt: number): void {
    const { bib } = state;
    const view = this.bib!.view;
    if (bib.worn && view.parent === this.bibSlot) this.patient!.bibSlot.addChild(view);
    const ease = 1 - Math.exp(-dt * (bib.worn ? 16 : 22));
    const { bib: place } = this.layout;
    const resting = !bib.worn && bib.pos.x === BIB_HOME.x && bib.pos.y === BIB_HOME.y;
    const to = resting ? { x: place.x + place.w / 2, y: place.y + place.h / 2 } : bib.pos;
    this.bibAt.x += (to.x - this.bibAt.x) * ease;
    this.bibAt.y += (to.y - this.bibAt.y) * ease;
    // On the tray the folded cloth is centred on the finger, worn it hangs from the neckline.
    view.position.set(this.bibAt.x, this.bibAt.y - (bib.worn ? 0 : 28));
    this.bib!.update(bib, state.time);
  }

  private static readonly SWITCH_TEXT = {
    toggle: 'Licht an! Schalter umlegen!', push: 'Licht an! Drück der Lampe die Nase!', knob: 'Licht an! Dreh am Knopf!',
    dimmer: 'Licht an! Schieb den Regler zur Sonne!', cord: 'Licht an! Zieh am Stern!', button: 'Licht an! Drück den roten Knopf!',
  } as const;

  private instruction(state: ReadonlyGameState): string {
    if (state.phase === 'party') return 'Geschafft! Was für ein Lächeln!';
    const step = nextStep(state);
    if (step.type === 'mirror') return step.go === 'open' ? 'Nimm den Zahnspiegel!' : step.go === null ? 'Schieb den Spiegel herum. Tipp auf einen Zahn!' : step.go === 'upper' ? 'Schau dir die oberen Zähne von unten an!' : step.go === 'lower' ? 'Schau dir die unteren Zähne von oben an!' : `Schieb den Spiegel ganz nach ${step.go === 'left' ? 'links' : 'rechts'}!`;
    if (step.type === 'lamp' && state.phase === 'treat') return 'Huch, dunkel! Lampe wieder an.';
    if (step.type === 'lamp') return step.action === 'switch' ? Scene.SWITCH_TEXT[state.lampModel] : 'Zieh das Licht auf den Mund!';
    if (step.type === 'germ') return `${this.catcher(state)}Fang die Keime! Tipp sie an!`;
    if (step.type === 'order' && state.surprise?.id === 'hiccups' && state.surprise.stage === 'running') return state.surprise.left > 1 ? 'Hicks! Sag: „Schlucken!“' : 'Hicks! Noch einmal schlucken!';
    if (step.type === 'greet') return step.greeting === 'hat' ? HAT_TEXT[state.greetings.find((g) => g.id === 'hat')!.style]! : GREETING_TEXT[step.greeting];
    if (step.type === 'bib') return 'Jetzt das Lätzchen um den Hals!';
    if (step.type === 'order') return step.order === 'aah' ? 'Sag: „Aaah machen!“' : step.order === 'swallow' ? 'Der Zahn wird wieder nass! Schlucken oder absaugen.' : step.order === 'tongueOut' ? (state.level === 'tricky' && state.time >= state.hint.until ? '' : 'Pelzige Zunge! ') + 'Sag: „Zunge raus!“' : 'Die Zunge muss wieder rein!';
    if (step.type === 'obstacle' && this.laid && state.obstacle!.id === 'candyfloss') return 'Ein Bart aus Zuckerwatte! Zieh ihn ab!';
    if (step.type === 'obstacle') return state.obstacle!.burst ? 'Alles klebt! Zieh das Kaugummi ab!' : OBSTACLE_TEXT[state.obstacle!.id].hint;
    if ((step.type === 'tray' || step.type === 'tooth') && step.tooth !== null && state.closeup === null && isSecret(state, step.tooth)) {
      const tooth = state.teeth[step.tooth]!;
      if (tooth.step > 0) return CLUES[step.tool];
      if (state.examined === step.tooth) return COMPLAINTS[tooth.problem!];
      return state.tool.active ? 'Wo passt das? Schau dir die Zähne genau an!' : 'Wo tut es weh? Tipp auf Zähne, Zunge oder Lippen!';
    }
    if (step.type === 'tray' && (this.layout.rail || this.laid)) {
      const what = step.tooth === null ? 'Wo ist der Mund? Bart ab' : PROBLEM_NAMES[state.teeth[step.tooth]!.problem!];
      const way = this.hud.wayTo(step.tool);
      return `${what}! ${way ? `${TOOL_NAMES[step.tool]}: weiter ${way < 0 ? 'unten' : 'oben'} im Regal!` : `Nimm: ${TOOL_NAMES[step.tool]}.`}`;
    }
    if (step.type === 'tray') return `${step.tooth === null ? 'Wo ist der Mund? Bart ab' : PROBLEM_NAMES[state.teeth[step.tooth]!.problem!]}! ${TOOL_NAMES[step.tool]} suchen: ${step.direction > 0 ? 'weiterblättern' : 'zurückblättern'}.`;
    if (step.type === 'tooth') {
      const { problem, step: at } = state.teeth[step.tooth]!;
      if (state.closeup !== null && PROBLEMS[problem!][at]!.game) return gameText(PROBLEMS[problem!][at]!.game!, PROBLEMS[problem!][at]!.thing);
      if (state.closeup !== null) { const { fine, stuff } = PROBLEMS[problem!][at]!; return (fine === 'cover' && stuff === 'hole' ? 'Dichte das ganze Loch ab!' : stuff && STUFF_TEXT[stuff]) || FINE_TEXT[fine!]; }
      const name = PROBLEM_NAMES[problem!];
      return state.tool.active === step.tool ? `${name}! ${TOOL_NAMES[step.tool]}: ${PROBLEMS[problem!][at]!.fine || PROBLEMS[problem!][at]!.game ? step.tooth === TONGUE ? 'an die Zunge halten.' : step.tooth === LIPS ? 'an die Lippen halten.' : 'an den Zahn halten.' : TECHNIQUE_TEXT[techniqueOf(step.tool)]}` : this.hud.wayTo(step.tool) ? `${name}! ${TOOL_NAMES[step.tool]}: weiter ${this.hud.wayTo(step.tool) < 0 ? 'unten' : 'oben'} im Regal!` : `${name}! Nimm: ${TOOL_NAMES[step.tool]}.`;
    }
    return '';
  }

  private emitEffects(state: ReadonlyGameState, dt: number): void {
    const { tool } = state;
    this.spray += dt * 60;
    const ticks = Math.min(4, Math.floor(this.spray));
    this.spray -= Math.floor(this.spray);
    const [x, y] = this.visibleTip(state);
    for (let i = 0; i < ticks; i++) {
      if (tool.down && tool.active === 'shower') this.fx.spawn('water', x, y - 4, { angle: -Math.PI / 2 - 0.35, spread: 1.5, speed: 430, gravity: 1500, life: 0.5, scale: 0.9 });
      if (tool.down && tool.active === 'dryer' && i % 2 === 0) this.fx.spawn('puff', x, y - 10, { angle: -Math.PI / 2 - 0.35, spread: 0.7, speed: 260, gravity: -80, life: 0.35 });
      if (tool.down && tool.active === 'mouthwash') this.fx.spawn('water', x, y - 4, { angle: -Math.PI / 2 - 0.35, spread: 0.7, speed: 520, gravity: 1300, life: 0.5, scale: 1.1 });
      if (tool.down && tool.active === 'toothpaste' && i % 2 === 0) this.fx.spawn('foam', x, y, { speed: 210, gravity: 180, life: 0.9 });
      if (tool.working && tool.active === 'scraper' && i % 2 === 0) this.fx.spawn('dust', x, y, { speed: 300, life: 0.5, scale: 0.8 });
      if (tool.target && tool.active === 'razor' && i % 2 === 0) this.fx.spawn('hair', x, y, { speed: 300, life: 0.8, tint: tool.target.kind === 'beard' ? state.patient.look.beardColor : state.patient.look.browColor });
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
