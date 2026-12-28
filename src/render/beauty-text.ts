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
  lift: '„Einmal straffen. Ich will immer überrascht aussehen.“', armpits: '„Da drin wohnt seit gestern ein Vogel.“', legs: '„Mein Bein meldet: Schaf gesichtet.“', arms: '„Kinder nennen mich Teddy. Zahlen will keins.“',
  monobrow: '„Aus eins mach zwei. Steht so im Prospekt.“', scar: '„Die ist vom Hai!“ In der Akte steht: Käsereibe.',
};
export const STEPS: Record<BeautyId, readonly string[]> = {
  nose: ['Schraub die Nase ab: im Kreis herum! Wie ein Marmeladendeckel.', 'Such eine neue aus! Umtausch ausgeschlossen. Na gut, doch nicht.', 'Steck die Nase ins Gesicht!', 'Klopf sie fest! Drei Mal, ganz wissenschaftlich.'],
  ears: ['Dreh die Ohren ab! Eins für beide, die hängen innen zusammen.', 'Welche Ohren dürfen es sein?', 'Steck links und rechts ein Ohr an!', 'Festklopfen! Beide Seiten, sonst flattert es.'],
  chin: ['Knete aufs Kinn, ordentlich reiben!', 'Stempel halten! Ist der Pfeil im Grünen, lass los.', 'Klingelt da was? Stups das Kinn drei Mal!'],
  slipped: ['Alles an seinen Platz! Zieh Augen, Nase und Mund zurück.', 'Haltespray drauf, sonst rutscht es gleich wieder!', 'Nies-Test! Stups die Nase drei Mal.'],
  grimace: ['Eingerostet! Halt die Wärmflasche an beide Backen.', 'Jetzt ausrollen wie Plätzchenteig!', 'Locker klopfen, schön im Takt!'],
  brows: ['Da krabbeln sie! Fang beide mit dem Kescher.', 'Setz sie zurück über die Augen!', 'Ein bisschen Haltespray, dann schlafen sie ein.'],
  original: ['Zieh alles ab, was angeklebt ist!', 'Klebereste wegreiben!', 'Und jetzt der ehrliche Spiegel. Halt ihn vors Gesicht!'],
  lift: ['Zieh die Haut nach hinten! Halten, im Grünen loslassen.', 'Ka-tschack! Tacker das Gummi an vier Stellen fest.', 'Da ist was übrig. Dreh es oben zur Schleife!', 'Belastungstest: kitzeln, bis es wackelt!'],
  armpits: ['Honigwachs auf den Dschungel streichen!', 'Streifen andrücken! Der Vogel ist gewarnt.', 'Und ratsch! Nicht zögern, durchziehen.', 'Pudern! Zwei Tupfer je Seite.'],
  legs: ['Streich das Wachs auf die Wiese!', 'Streifen andrücken!', 'Ratsch! In einem Zug nach oben.', 'Pflegemilch drauf, das Bein hat was erlebt.'],
  arms: ['Wachs aufs Fell streichen!', 'Streifen andrücken!', 'Ratsch! Ganz abziehen.', 'Mit Pflegemilch einreiben!'],
  monobrow: ['Wachs auf die Brücke zwischen den Brauen!', 'Streifen andrücken!', 'Eins, zwei, ratsch!', 'Kämm die beiden, sie sind jetzt getrennt.'],
  scar: ['Narbencreme einreiben, an allen drei Stellen!', 'Sanft massieren: im Kreis herum!', 'Blass machen oder schmücken? Alles ist richtig.', 'Fahr die Narbe von Punkt zu Punkt nach!'],
};
export const FACTS: Record<BeautyId, string> = {
  nose: 'Sitzt! Echte Nasen kann man nicht abschrauben. Bitte auch nicht probieren.', ears: 'Empfang ausgezeichnet! Echte Ohren wachsen ein Leben lang ein kleines bisschen weiter.', chin: 'Ein Kinn mit Po. Grübchen vererben sich oft, und bezahlen muss man dafür nichts.',
  slipped: 'Alles wieder da, wo es herkam. Kein Gesicht ist links und rechts ganz gleich.', grimace: 'Gelöst! Keine Grimasse bleibt für immer. Zum Üben also bitte weitermachen.', brows: 'Sie schlafen. Augenbrauen halten den Schweiß aus den Augen, Kündigung abgelehnt.',
  original: '„Ach, da bin ich ja!“ Original, kein Nachbau. Die Rechnung kommt trotzdem.', lift: '„Ich bin total überrascht!“ – „Nein, das ist jetzt Ihr Gesicht.“ Echte Tacker sind nur für Papier!', armpits: 'Der Vogel ist umgezogen. Haare dürfen bleiben oder gehen, das entscheidet jeder selbst.',
  legs: 'Gemäht! In ein paar Wochen ist die Wiese wieder da, und das Schaf auch.', arms: 'Glatt! Oder eben nicht: Haare auf den Armen haben fast alle, manche sieht man nur nicht.', monobrow: 'Zwei zum Preis von einer! Eine war genauso richtig, sie hatte nur weniger Personal.',
  scar: 'Fertig! Narben verblassen mit der Zeit und dürfen bleiben. Sonnencreme mögen sie sehr.',
};
export const FUNNY = ['„Steht das auch so im Prospekt?“', '„Kostet das extra?“', '„Meine Versicherung hat aufgelegt.“', '„Das kitzelt im Geldbeutel.“', '„War das der Arzt oder der Hausmeister?“', '„Ich wollte nur nach dem Weg fragen.“'] as const;
export const SPECIAL: Record<string, string> = {
  'stapler:nose': 'Getackert wird hier nur Gummi. Und Rechnungen.', 'mallet:lift': '„Sanfter! Ich bin ein Premium-Kunde.“', 'mirror:nose': '„Oh, hallo! Sie kenne ich doch.“', 'rollingpin:ears': '„Ich wollte Ohren, keine Pizza!“', 'net:monobrow': '„Die ist festgewachsen. Ich hab gefragt.“', 'feather:scar': '„Hihi! Das zählt nicht als Behandlung.“',
};
/** Said when something happens. */
export const CALLS = {
  noses: ['Törööö! Sitzt wie angewachsen.', 'Bitte nichts einstecken!', 'Hasen werden Sie lieben.', 'Grunz! Sehr vornehm.'],
  ears: ['Jetzt kopfüber schlafen.', 'Achtung bei Wind!', 'Zum Glück ohne Eier.', '120 Programme, nichts läuft.'],
  scars: ['Ganz sanft. Die Geschichte bleibt.', 'Zack! Klassisch, beliebt, gewittrig.', 'Folge der Linie zum Schatz!', 'Praktisch: Taschengeld rein, zu.'],
  tight: 'SCHNALZ! Zu straff. Hält aber, sagt der Prospekt.', dent: 'BOING! Eher ein Krater. Auch schick.', staple: 'Ka-tschack!', rip: ['Ratsch!', 'Und weg!', 'Hui, frisch!'], stuck: 'Zu zaghaft! Der Streifen klebt am Arzt. Noch mal!',
  toot: 'Pfffrt! Es kann sogar sprechen.', sneeze: 'Ha… ha… hält!', caught: 'Erwischt!', peeled: ['Wimpern: aus Fensterleder.', 'Wangenknochen: Plastikei.', 'Lippen: Schwimmflügel.', 'Preisschild. Reduziert.'],
} as const;
export const CHASE = {
  start: 'Falten-Flucht bei Sir Knautsch! Schieb die Falten hinter seine Ohren.', go: 'Schieben, nicht drücken! Zwei zusammen zählen mehr.', hop: 'Plopp! Gedrückt hüpft sie nur woanders hin.', merge: 'Doppelfalte! Die ist mehr wert.', big: 'Dreifach-Falte! Schnell hinters Ohr!',
  verdicts: ['„Danke. Ich hänge an jeder einzelnen Falte.“ Ein Stern.', 'Sir Knautsch will alle zurück: „Das ist mein Gesicht!“ Ein Stern.', '„Glatt? Furchtbar! Her damit.“ Alle Falten zurück. Zwei Sterne!', '„Glatt wie ein Ei! Falten zurück, aber zackig.“ Drei Sterne!'],
} as const;
/** Every text, for the test. */
export const ALL_TEXTS: readonly string[] = [NAMES, COMPLAINTS, STEPS, FACTS, FUNNY, SPECIAL, CALLS, CHASE].flatMap((part) => JSON.stringify(part).split('","'));
