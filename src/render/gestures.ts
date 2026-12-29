/** How a hand uses a tool once it is in place; the picture follows when the button is pressed. */
export type Gesture = 'stab' | 'squeeze' | 'plunge' | 'swing' | 'pour' | 'rub' | 'buzz' | 'shine' | 'hold';

const g = (gesture: Gesture, verb: string): readonly [Gesture, string] => [gesture, verb];
/** Tools of all professions; what has the same name is used in the same way. The word stands on the button. */
const GESTURES: Readonly<Record<string, readonly [Gesture, string]>> = {
  // Dentist
  drill: g('buzz', 'Bohren'), shower: g('squeeze', 'Spritzen'), dryer: g('buzz', 'Pusten'), filling: g('stab', 'Füllen'), sealant: g('squeeze', 'Drücken'), suction: g('hold', 'Saugen'),
  toothpaste: g('squeeze', 'Drücken'), brush: g('rub', 'Bürsten'), floss: g('rub', 'Fädeln'), pick: g('swing', 'Zupfen'), scraper: g('rub', 'Kratzen'), tongueCleaner: g('rub', 'Schaben'),
  xray: g('shine', 'Röntgen'), syringe: g('plunge', 'Drücken'), spreader: g('plunge', 'Spreizen'), pliers: g('squeeze', 'Packen'), spareTooth: g('stab', 'Einsetzen'), mouthwash: g('pour', 'Spülen'),
  loupe: g('shine', 'Gucken'), glue: g('squeeze', 'Kleben'), crown: g('stab', 'Aufsetzen'), bridge: g('stab', 'Einsetzen'), braces: g('stab', 'Einsetzen'), lipBalm: g('rub', 'Cremen'), razor: g('buzz', 'Rasieren'), whitener: g('shine', 'Leuchten'), mirror: g('shine', 'Gucken'),
  // Hair salon
  spray: g('squeeze', 'Sprühen'), shampoo: g('squeeze', 'Drücken'), blower: g('buzz', 'Föhnen'), scissors: g('hold', 'Schnipp!'), clipper: g('buzz', 'Scheren'), comb: g('rub', 'Kämmen'), tonic: g('pour', 'Tupfen'),
  dye: g('rub', 'Färben'), roller: g('squeeze', 'Wickeln'), iron: g('squeeze', 'Drehen'), braider: g('squeeze', 'Flechten'), dreader: g('squeeze', 'Drehen'), knotter: g('squeeze', 'Knoten'), pin: g('stab', 'Klick!'),
  shaver: g('rub', 'Rasieren'), stencil: g('stab', 'Anlegen'), ring: g('stab', 'Klick!'), stud: g('stab', 'Klick!'),
  shadow: g('rub', 'Malen'), liner: g('hold', 'Malen'), mascara: g('rub', 'Tuschen'), blush: g('rub', 'Malen'), lipstick: g('rub', 'Malen'), pad: g('rub', 'Wischen'),
  // Tummy
  stethoscope: g('hold', 'Horchen'), massage: g('hold', 'Kneten'), meter: g('hold', 'Messen'), rod: g('squeeze', 'Angeln'), foam: g('squeeze', 'Löschen'), plum: g('pour', 'Füttern'), tea: g('pour', 'Trinken'), bottle: g('hold', 'Wärmen'), juice: g('pour', 'Trinken'), balloon: g('squeeze', 'Pusten'),
  // Ear, nose and throat
  torch: g('shine', 'Leuchten'), scope: g('shine', 'Gucken'), feather: g('rub', 'Kitzeln'), hook: g('hold', 'Angeln'), tweezers: g('squeeze', 'Packen'), gas: g('hold', 'Schlummern'), mallet: g('swing', 'Klopfen'), dropper: g('squeeze', 'Tropfen'),
  stick: g('hold', 'Zeichnen'), coldpack: g('hold', 'Kühlen'), spoon: g('hold', 'Löffeln'), icecream: g('pour', 'Schlecken'), spatula: g('hold', 'Drücken'), inhaler: g('squeeze', 'Atmen'), lancet: g('stab', 'Piks!'), glove: g('swing', 'Boxen'), towel: g('rub', 'Reiben'), fork: g('swing', 'Pling!'),
  // Skin
  cloth: g('rub', 'Wischen'), swabs: g('plunge', 'Drücken'), steam: g('hold', 'Dampfen'), loop: g('hold', 'Ziehen'), file: g('rub', 'Feilen'), freezer: g('squeeze', 'Frosten'), bronzer: g('rub', 'Bräunen'), glitter: g('pour', 'Streuen'),
  cream: g('rub', 'Cremen'), wrap: g('hold', 'Wickeln'), tickcard: g('hold', 'Schieben'), pen: g('hold', 'Malen'), sunscreen: g('rub', 'Cremen'), gel: g('squeeze', 'Drücken'), lens: g('shine', 'Gucken'), footbath: g('pour', 'Baden'), powder: g('squeeze', 'Pudern'), laser: g('shine', 'Lasern'),
  // Eyes
  rinse: g('squeeze', 'Spülen'), puffer: g('plunge', 'Pusten'), drops: g('squeeze', 'Tropfen'), slitlamp: g('shine', 'Leuchten'), grinder: g('buzz', 'Schleifen'), screwdriver: g('buzz', 'Schrauben'), heater: g('buzz', 'Wärmen'), uvlamp: g('shine', 'Leuchten'),
  // Beauty
  wrench: g('hold', 'Drehen'), putty: g('rub', 'Kneten'), stamp: g('plunge', 'Stempeln'), rollingpin: g('rub', 'Rollen'), net: g('swing', 'Fangen'), remover: g('rub', 'Wischen'), stapler: g('plunge', 'Tackern'), waxer: g('rub', 'Streichen'), strip: g('hold', 'Andrücken'), lotion: g('rub', 'Cremen'), wand: g('hold', 'Malen'),
  // Emergency room
  sponge: g('rub', 'Tupfen'), needle: g('stab', 'Nähen'), plaster: g('rub', 'Gipsen'), saw: g('buzz', 'Sägen'), water: g('pour', 'Kühlen'), ice: g('hold', 'Kühlen'), salve: g('rub', 'Cremen'),
  earthermo: g('hold', 'Messen'), swab: g('rub', 'Tupfen'), testdrops: g('squeeze', 'Tropfen'), inkroll: g('rub', 'Rollen'), pricker: g('stab', 'Pieks!'), numbing: g('rub', 'Cremen'),
  bandage: g('hold', 'Wickeln'), tape: g('hold', 'Kleben'), strap: g('hold', 'Wickeln'), cuff: g('hold', 'Wickeln'), probe: g('shine', 'Suchen'), hammer: g('swing', 'Klopfen'), soap: g('rub', 'Seifen'), bag: g('plunge', 'Pumpen'),
};

export const isKnown = (tool: string): boolean => tool in GESTURES;
export const gestureOf = (tool: string): Gesture => GESTURES[tool]?.[0] ?? 'hold';
export const verbOf = (tool: string): string => GESTURES[tool]?.[1] ?? 'Los!';

/** Around the middle of the screen the arm stays on its side. */
const FLANK = 40;
/** Which arm holds a tool at this place: 1 for the right one, -1 for the left one; `now` is the one that does so far. */
export const armFor = (x: number, now: 1 | -1): 1 | -1 => (Math.abs(x) < FLANK ? now : x > 0 ? 1 : -1);

/** Displacement of the tool in the hand; the tip is at 0, 0 and the handle points down. */
export interface Pose {
  x: number;
  y: number;
  /** Turned round the tip, or round the hand for a swing. */
  turn: number;
  swing: number;
  /** Width, narrower while squeezed. */
  wide: number;
}

/** `press` goes from 0 while aiming to 1 while held, `since` are the seconds since the button came down. */
export function poseOf(gesture: Gesture, press: number, since: number): Pose {
  const pose: Pose = { x: 0, y: 12 * (1 - press), turn: 0, swing: 0, wide: 1 };
  switch (gesture) {
    // A long way in, and a little recoil.
    case 'stab': pose.y = 24 * (1 - press) + press * Math.exp(-since * 7) * Math.sin(since * 38) * 16; break;
    case 'squeeze': pose.wide = 1 - press * (0.2 + 0.08 * Math.sin(since * 11)); break;
    case 'plunge': pose.wide = 1 - press * 0.08; break;
    // Strikes at once and draws back for the next blow.
    case 'swing': pose.swing = press * 0.17 * (1 - Math.cos(since * 9)); break;
    case 'pour': pose.turn = press * (0.3 + 0.05 * Math.sin(since * 9)); break;
    case 'rub': pose.x = press * Math.sin(since * 14) * 15; break;
    case 'buzz': pose.x = press * Math.sin(since * 95) * 2.6; break;
    case 'shine': pose.y -= press * 6 * Math.exp(-since * 5); break;
    case 'hold': pose.y += press * Math.sin(since * 6) * 3; break;
  }
  return pose;
}
