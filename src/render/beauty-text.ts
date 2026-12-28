import type { BeautyId } from '../core/beauty';

/**
 * Dry humour with one rule: it laughs at vanity, advertising, prices and the doctor, never at a body, an age or a skin.
 * Nothing that comes out is called prettier than what was there before. Every joke also works for those who take it literally.
 */
export const NAMES: Record<BeautyId, string> = {
  nose: 'Nase tauschen', ears: 'Neue Ohren', chin: 'Popo-Kinn', slipped: 'Gesicht verrutscht', grimace: 'Grimasse klemmt', brows: 'Brauen auf der Flucht', original: 'Zurück zum Original', lift: 'Gesicht straffen',
  armpits: 'Achsel-Dschungel', legs: 'Beine mähen', arms: 'Teddy-Arme', monobrow: 'Monobraue', scar: 'Narbe mit Geschichte',
};
export const COMPLAINTS: Record<BeautyId, string> = {
  nose: '„Meine Nase langweilt sich. Haben Sie was mit Steckdose?“', ears: '„Ich will hören, was die Nachbarn kochen!“', chin: '„Alle Filmstars haben da eine Delle. Ich will zwei.“',
  slipped: '„Ich hab nur kurz geniest!“', grimace: '„Mama hat gesagt, das bleibt so. Mama hatte recht.“', brows: '„Meine Augenbrauen haben gekündigt.“', original: '„Der Billig-Doktor hatte Räumungsverkauf.“',
  lift: '„Einmal straffen. Ich will immer überrascht aussehen.“', armpits: '„Da drin wohnt seit gestern ein Vogel.“', legs: '„Mein Bein meldet: Schaf gesichtet.“', arms: '„Mein Arm schläft. Als Bär.“',
  monobrow: '„Aus eins mach zwei. Steht so im Prospekt.“', scar: '„Die ist vom Hai!“ In der Akte steht: Käsereibe.',
};
export const STEPS: Record<BeautyId, readonly string[]> = {
  nose: ['Schraub die Nase ab: im Kreis herum! Wie ein Marmeladendeckel.', 'Such eine neue aus! Umtausch jederzeit, Kaufreue inklusive.', 'Steck die Nase ins Gesicht!', 'Klopf sie fest! Drei Mal, ganz wissenschaftlich.'],
  ears: ['Schraub das linke Ohr ab, immer im Kreis!', 'Jetzt das rechte! Das Gewinde ist dasselbe.', 'Welche Ohren dürfen es sein?', 'Steck links und rechts ein Ohr an!', 'Festklopfen! Beide Seiten, sonst flattert es.'],
  chin: ['Knete aufs Kinn, ordentlich reiben!', 'Stempel halten! Ist der Pfeil im Grünen, lass los.', 'Funktionstest! Stups das Kinn drei Mal.'],
  slipped: ['Alles an seinen Platz! Zieh Augen, Nase und Mund zurück.', 'Haltespray drauf, sonst rutscht es gleich wieder!', 'Nies-Test! Stups die Nase drei Mal.'],
  grimace: ['Eingerostet! Halt die Wärmflasche an beide Backen.', 'Jetzt ausrollen wie Plätzchenteig!', 'Locker klopfen, schön im Takt!'],
  brows: ['Da krabbeln sie! Fang beide mit dem Kescher.', 'Setz sie zurück über die Augen!', 'Ein bisschen Haltespray, dann schlafen sie ein.'],
  original: ['Zieh alles ab, was angeklebt ist!', 'Klebereste wegreiben!', 'Und jetzt der ehrliche Spiegel. Halt ihn vors Gesicht!'],
  lift: ['Halte erst eine Backe, dann die andere. Im Grünen loslassen!', 'Ka-tschack! Tacker das Gummi an vier Stellen fest.', 'Da ist was übrig. Dreh es oben zur Schleife!', 'Belastungstest: kitzeln, bis es wackelt!'],
  armpits: ['Honigwachs auf den Dschungel streichen!', 'Streifen andrücken! Der Vogel ist gewarnt.', 'Und ratsch! Nicht zögern, durchziehen.', 'Pudern! Zwei Tupfer je Seite.'],
  legs: ['Streich das Wachs auf die Wiese!', 'Streifen andrücken!', 'Ratsch! In einem Zug nach oben.', 'Pflegemilch drauf, das Bein hat was erlebt.'],
  arms: ['Wachs aufs Fell streichen!', 'Streifen andrücken!', 'Ratsch! Ganz abziehen.', 'Mit Pflegemilch einreiben!'],
  monobrow: ['Wachs auf die Brücke zwischen den Brauen!', 'Streifen andrücken!', 'Eins, zwei, ratsch!', 'Kämm die beiden, sie sind jetzt getrennt.'],
  scar: ['Narbencreme einreiben, an allen drei Stellen!', 'Sanft massieren: im Kreis herum!', 'Blass machen oder schmücken? Alles ist richtig.', 'Fahr die Narbe von Punkt zu Punkt nach!'],
};
/** Short enough to be read on a phone. */
export const FACTS: Record<BeautyId, string> = {
  nose: 'Sitzt! Echte Nasen kann man nicht abschrauben. Bitte nicht probieren.', ears: 'Empfang ausgezeichnet! Echte Ohren bleiben bitte dran.', chin: 'Ein Kinn mit Po! Echte Grübchen gibt es gratis von den Eltern.',
  slipped: 'Alles wieder da! Übrigens: Kein Gesicht ist links und rechts gleich.', grimace: 'Gelöst! Keine Grimasse bleibt für immer. Also ruhig weitermachen.', brows: 'Sie schlafen. Brauen halten Schweiß aus den Augen. Kündigung abgelehnt!',
  original: '„Ach, da bin ich ja!“ Ein Original. Die Rechnung kommt trotzdem.', lift: '„Ich bin total überrascht!“ „Sind Sie nicht. Das bleibt jetzt so.“ Echte Tacker sind nur für Papier!', armpits: 'Der Vogel ist umgezogen. Haare dürfen bleiben oder gehen, wie du magst.',
  legs: 'Gemäht! In ein paar Wochen ist die Wiese zurück. Das Schaf auch.', arms: 'Der Bär ist wach und weg. Haare auf den Armen hat fast jeder.', monobrow: 'Zwei zum Preis von einer! Eine war genauso gut, nur mit weniger Personal.',
  scar: 'Fertig! Narben verblassen und dürfen bleiben. Sonnencreme mögen sie sehr.',
};
export const FUNNY = ['„Steht das auch so im Prospekt?“', '„Kostet das extra?“', '„Meine Versicherung hat aufgelegt.“', 'Dr. Knautsch: „Kenn ich. Zweimal gesehen, im Fernsehen.“', 'Dr. Knautsch: „Vertrauen Sie mir, mein Diplom ist laminiert.“', 'Dr. Knautsch: „Ein Meisterwerk! Ich meine mich.“', 'Dr. Knautsch: „Das macht man so. Glaube ich.“', '„Das kitzelt im Geldbeutel.“', '„War das der Arzt oder der Hausmeister?“', '„Ich wollte nur nach dem Weg fragen.“'] as const;
export const SPECIAL: Record<string, string> = {
  'stapler:nose': 'Getackert wird hier nur Gummi. Und Rechnungen.', 'mallet:lift': '„Sanfter! Ich bin ein Premium-Kunde.“', 'mirror:nose': '„Oh, hallo! Sie kenne ich doch.“', 'rollingpin:ears': '„Ich wollte Ohren, keine Pizza!“', 'net:monobrow': '„Die ist festgewachsen. Ich hab gefragt.“', 'feather:scar': '„Hihi! Das zählt nicht als Behandlung.“',
};
/** Said when something happens. */
export const CALLS = {
  noses: ['Törööö! Sitzt wie angewachsen.', 'Bitte nichts einstecken!', 'Hasen werden Sie lieben.', 'Grunz! Sehr vornehm.'],
  ears: ['Jetzt kopfüber schlafen.', 'Achtung bei Wind!', 'Ostern wird anstrengend.', '120 Programme, nichts läuft.'],
  scars: ['Ganz sanft. Die Geschichte bleibt.', 'Zack! Klassisch, beliebt, gewittrig.', 'Folge der Linie zum Schatz!', 'Praktisch: Taschengeld rein, zu.'],
  tight: 'SCHNALZ! Zu straff. Hält aber, sagt der Prospekt.', dent: 'BOING! Eher ein Krater. Auch schick.', staple: 'Ka-tschack!', rip: ['Ratsch!', 'Und weg!', 'Hui, frisch!'], paper: 'Nur für Gummi! Echte Tacker sind nur für Papier.', hot: 'Heiß! Echtes Wachs nur mit Erwachsenen.', stuck: 'Zu zaghaft! Der Streifen klebt am Arzt. Noch mal!',
  toot: 'Pfffrt! Es kann sogar sprechen.', sneeze: 'Ha… ha… hält!', caught: 'Erwischt!', peeled: ['Wimpern: aus Fensterleder.', 'Wangenknochen: Plastikei.', 'Lippen: Schwimmflügel.', 'Preisschild. Reduziert.'],
} as const;
export const CHASE = {
  start: 'Falten-Flucht bei Sir Knautsch! Schieb die Falten hinter seine Ohren.', go: 'Schieben, nicht drücken! Zwei zusammen zählen mehr.', hop: 'Plopp! Gedrückt hüpft sie nur woanders hin.', merge: 'Doppelfalte! Die ist mehr wert.', big: 'Dreifach-Falte! Schnell hinters Ohr!',
  back: '„Meine Falten! Alle! Sofort zurück!“', verdicts: ['„Danke. Ich hänge an jeder einzelnen Falte.“ Ein Stern.', 'Sir Knautsch will alle zurück: „Das ist mein Gesicht!“ Ein Stern.', '„Glatt? Furchtbar! Her damit.“ Alle Falten zurück. Zwei Sterne!', '„Glatt wie ein Ei! Falten zurück, aber zackig.“ Drei Sterne!'],
} as const;
type Shape = 'full' | 'normal' | 'empty';
export const PUMP = {
  start: 'Die Körperpumpe! Tipp auf einen Körperteil, dann pumpen oder Luft raus.', free: 'Alles geliefert! Jetzt pump, wie du willst. Oder: Schlauch ab!', more: 'Tipp auf einen Körperteil und halt den Hebel gedrückt!', picture: 'Bestellung wie abgebildet. Farbe kann abweichen.',
  served: ['Geliefert! Bitte hier unterschreiben.', 'Passt! Leider ohne Garantie.', 'Und weg damit! Alles ausverkauft.'], floating: 'Abgehoben! Bitte Fenster schließen.', skeleton: 'Klapper, klapper! Das Skelett tanzt schon mal vor.',
  full: 'Quietsch! Mehr geht nicht rein.', empty: 'Klapper! Mehr geht nicht raus.', released: 'Pfffffft! Garantie erloschen!', landed: 'Alles wie vorher. Bis auf die Frisur vielleicht.', sure: 'Schlauch wirklich ab? Dann tipp noch mal!',
  verdicts: ['„Und das hält?“ – „Bis Sie bezahlt haben.“ Echte Luftpumpen nur für Reifen und Bälle!', '„Alles wieder da, wo es war. Puh!“ Echte Luftpumpen nur für Reifen und Bälle!', '„Nett. Ich nehm trotzdem den gebrauchten.“ Zwei Sterne! Echte Pumpen: nur für Reifen und Bälle.', '„Traumkörper, dreimal geliefert, dreimal zurück.“ Drei Sterne! Echte Pumpen: nur für Reifen und Bälle.'],
  buttons: { pump: 'Pumpen', drain: 'Luft raus', off: 'Schlauch ab!', order: 'Bestellung' },
  parts: {
    arms: { full: 'Arme wie Popcorn', empty: 'Arme wie Spaghetti', normal: 'Arme wie geliefert' }, legs: { full: 'Beine wie Baumstämme', empty: 'Beine wie Stelzen', normal: 'Beine wie geliefert' },
    belly: { full: 'Bauch wie ein Wasserball', empty: 'Bauch: einmal Xylophon', normal: 'Bauch wie geliefert' }, bottom: { full: 'Po wie zwei Melonen', empty: 'Po: heute geschlossen', normal: 'Po wie geliefert' },
    head: { full: 'Kopf wie ein Ballon', empty: 'Kopf: einmal Totenkopf', normal: 'Kopf wie geliefert' },
  } satisfies Record<string, Record<Shape, string>>,
} as const;
export const LIPS = {
  start: 'Schlauchboot-Lippen! Pumpen bringt Punkte. Aber nicht zu viel!', go: 'Noch einen Hub? Oder lieber sichern?', tremble: 'Sie zittern! Sichern? Oder einer geht noch …', slept: 'Runde verschlafen. Auch gesund.', banked: 'Gesichert! Schwimmt sogar.', flown: 'Pfffffft! Eine Lippe zu weit.', idle: 'Tipp auf „Pumpen“!',
  buttons: { pump: 'Pumpen!', stop: 'Sichern!' }, round: 'Runde',
  verdicts: ['„Ich nehm die Lippen, die ich mitgebracht hab.“ Ein Stern.', '„Küsschen? Geht erst, wenn ich gelandet bin.“ Ein Stern.', '„Seetauglich! Fast.“ Luft raus, zwei Sterne!', '„Mit diesen Lippen brauch ich kein Boot.“ Luft raus, drei Sterne!'],
} as const;
export const BELT_TEXT = {
  start: 'Nasen-Fließband! Zieh jedem die bestellte Nase ins Gesicht.', go: 'Nase nehmen, Kopf treffen! Antippen geht auch.', odd: ['Hm. Auch eine Nase.', 'Reklamation ausgeschlossen!', 'War anders bestellt. Steht aber.', 'Der Kunde nimmt, was kommt.'], missed: 'Zu spät: Karotte. Die ist gesund.', streak: 'in Serie! Plus 2 extra!',
  verdicts: ['Lauter Karotten. Die Hasen applaudieren. Ein Stern.', 'Qualität braucht Zeit. Ein Stern.', 'Der Betriebsrat ist zufrieden. Zwei Sterne!', 'Nase des Monats! Drei Sterne!'],
} as const;
export const CUT = {
  start: 'Gurkenmaske! Schneid von oben nach unten an der Linie entlang.', go: 'Die zweite Schere macht alles nach. Zu zweit: jeder eine Seite!', olive: 'Plopp! Die Olive macht sich davon.', done: ['Passt! Vorsicht, Gurkenalarm.', 'Sitzt, wackelt, tropft.', 'Und das essen wir danach.'], next: 'Nächste Gurke!',
  verdicts: ['Die Gurke bleibt heute ganz. Ein Stern.', 'Schief ist das neue Gerade. Ein Stern.', 'Fast wie aus dem Prospekt. Zwei Sterne!', 'Links wie rechts! Das schafft kein Gesicht. Drei Sterne!'],
} as const;
export const RUBBER = {
  start: 'Gummigesicht! Zieh es in den Schatten. Stillhalten: Klammer!', go: 'Ziehen und kurz stillhalten: Dann klemmt eine Klammer.', noPegs: 'Alle Klammern weg! Den hier musst du festhalten.', off: 'Klammer ab, schnalz!', wrong: 'Die rote Klammer sitzt falsch. Tipp sie an!', matched: ['Klick! Passt.', 'Bitte recht freundlich!', 'Kunst! Kann man so lassen.', 'So sieht mein Passfoto aus.'],
  verdicts: ['„Ich bleib, wie ich bin.“ Vernünftig. Ein Stern.', 'Schnalz! Alles wieder da. Ein Stern.', 'Dehnbar wie eine Ausrede! Zwei Sterne!', 'Schnalz! Drei Sterne, und kein bisschen ausgeleiert!'],
} as const;
/** Every text, for the test. */
export const ALL_TEXTS: readonly string[] = [NAMES, COMPLAINTS, STEPS, FACTS, FUNNY, SPECIAL, CALLS, CHASE, PUMP, LIPS, BELT_TEXT, CUT, RUBBER].flatMap((part) => JSON.stringify(part).split('","'));
