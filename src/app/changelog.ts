/** What is new, told roughly, the newest first. `build` is the first one that has it. */
export interface Release { build: number; date: string; title: string; points: readonly string[] }
export const CHANGELOG: readonly Release[] = [
  { build: 128, date: '30.12.2026', title: 'Früchtchen', points: ['Im Hauptmenü hüpfen Früchte, Bonbon, Herz oder Buchstaben mit Augen durchs Bild, dazu echte Stimmen', 'Zahnarzt: Am Ende jeder Behandlung sagt jemand etwas'] },
  { build: 127, date: '30.12.2026', title: 'Bereit für offline', points: ['Das Startbild zeigt, ob das Spiel ohne Internet läuft', 'Hier oben: „Alles neu laden“ holt die neueste Fassung, Sammelheft und Album bleiben'] },
  { build: 125, date: '29.12.2026', title: 'Ass Zero von Anfang an', points: ['„Alle Puzzles“: „Ass Zero“ auch mit Vorbereitung, ab dem Auseinanderziehen der Backen', 'Am Ende der Liste: Links zu allen Spielen zum Teilen'] },
  { build: 124, date: '29.12.2026', title: 'Links auf Spiele', points: ['Ein Link kann ein einzelnes Puzzle öffnen, zum Beispiel „Ass Zero“'] },
  { build: 123, date: '29.12.2026', title: 'Volles Weltall', points: ['Rettungsraumschiff: 38 neue Hindernisse, viele bewegen sich'] },
  { build: 121, date: '29.12.2026', title: 'Rettungsfahrt', points: ['Unfallchirurg: Oft beginnt der Besuch mit Krankenwagen, Boot, Hubschrauber, Schlitten oder Raumschiff', 'Drei Spuren, 64 schräge Hindernisse, Beulen und ein Engel', 'Alle fünf Fahrten auch einzeln unter „Alle Puzzles“'] },
  { build: 120, date: '29.12.2026', title: 'Direkter und klarer', points: ['„Ass Zero“ bei „Sehr leicht“: Das Licht folgt dem Finger direkt, halb so lange Strecke', '„Ass Zero“: Polypen kommen ohne Ruckeln näher, Darmwand ohne Bildfehler', 'Zahnarzt bei „Sehr leicht“: Der ganze Zahn hat einen leuchtenden Umriss'] },
  { build: 119, date: '29.12.2026', title: 'Mehr Abwechslung', points: ['Zuletzt Gespieltes kommt erst später wieder, Neues zuerst, auch nach dem Neuladen', 'Neues Bild auf dem Home-Bildschirm'] },
  { build: 118, date: '29.12.2026', title: 'Goldgrab und Wellenreiter', points: ['HNO: mit dem Finger-Bagger in der Nase nach Gold graben, mit Jubel und Safe', 'HNO: Wellenreiter findet den Ton im Ohr', 'Behoben: Striche, die von Ringen quer durchs Bild schossen'] },
  { build: 117, date: '29.12.2026', title: 'Filter und Zappler', points: ['Blutlabor: Filter-Station (Dialyse) und Zappel-Angeln', 'Unfallchirurg: Ader-Ultraschall', 'Neurologe: Rückenwasser-Test', 'Allergietest mit Mini-Pikser'] },
  { build: 116, date: '29.12.2026', title: 'Kinder-Check', points: ['Kinderarzt in der Klinik: acht Stationen und ein Stempelheft', 'Neurologe: MRT im Klopf-Wal', 'Bauchdoktor: Atemtest mit Ballon'] },
  { build: 115, date: '29.12.2026', title: 'Dreizehn neue Untersuchungen', points: ['Unfallchirurg: Lunge abhören, Lungentest mit Kerzen, Fußabdruck', 'HNO: Fieber, Piep-Test, Trommelfell-Test, Geschmackstest, Rachenabstrich', 'Augen: 3D-Sehtest und Glühwürmchen. Haut: Allergietest und Lupe ins Haar', 'Zahnarzt: Bissprobe'] },
  { build: 114, date: '29.12.2026', title: 'Doktor Sloppy', points: ['Das Spiel hat einen neuen Namen mit bunten Buchstaben', '„Sloppy“ sieht bei jedem Start anders aus'] },
  { build: 113, date: '29.12.2026', title: 'Blutlabor', points: ['Nach dem Unfallchirurgen geht es ins Labor', 'Fünf Spiele: Zellen zählen, Farben mischen, Klumpen-Party, Zellen-Safari, Flickennetz', 'Am Labortisch: Fett-Taxis, Blutsenkung, Blutzucker, Teststreifen'] },
  { build: 112, date: '29.12.2026', title: 'Neurologe', points: ['Dr. Grübel mit sechs Untersuchungen: Gehirnströme, Reflexe, Seiltanz, Fühltest, Sprachtest, Grimassen', 'Schlussspiel „Gedankenblitz“: Deckel auf und gleiche Erinnerungen finden, 30 Bilder und 10 Töne', 'Änderungsliste beim Antippen der Buildnummer'] },
  { build: 109, date: '29.12.2026', title: 'Untersuchungen', points: ['Blut abnehmen mit Ader ertasten und langsam aufziehen', 'Blutdruck, Ultraschall, EKG, Sauerstoff und CT im Riesen-Donut', '„Alle raus!“: hüpfen, wegkriechen, abheben oder als Engel aufsteigen, ohne Flackern', 'Der Frisör arbeitet jetzt auch im Krankenhaus'] },
  { build: 106, date: '29.12.2026', title: 'Krankenhaus', points: ['Startbild mit „Krankenhaus“ und „Facharzt“', 'Großes Wartezimmer mit fünf Leuten für fünf Ärzte', 'Man sieht den Leuten an, zu wem sie wollen'] },
  { build: 104, date: '29.12.2026', title: 'Zahnarzt-Komfort', points: ['„Sehr leicht“: Das Zahnfleisch am richtigen Zahn leuchtet, Zahn in der Liste wählbar', 'Wer im Wartezimmer nicht drankommt, bleibt sitzen', 'Tropfenjagd mit dem Trockner, Keim-Strudel mit dem Spülwasser'] },
  { build: 101, date: '29.12.2026', title: 'Schönheitschirurg', points: ['Dr. Knautsch mit 13 Aufgaben', 'Falten-Flucht, Körperpumpe und vier Knautsch-Minispiele'] },
  { build: 95, date: '28.12.2026', title: 'Zahnspiegel und Minispiele', points: ['Neun Minispiele unter der Lupe', 'Am Ende alle Zähne putzen oder bleichen', 'Mit dem Zahnspiegel überall hinschauen'] },
  { build: 88, date: '28.12.2026', title: 'Sehr leicht', points: ['Neue Stufe „Sehr leicht“, Stufe jederzeit in den Optionen', 'Liste der Krankheiten am Zahnzähler', 'Mehr Zoom und plastischere Zähne'] },
  { build: 83, date: '28.12.2026', title: 'Zielen und Halten', points: ['Zielknopf: erst zielen, dann auslösen', 'Finger und Spitze zählen beide', 'Bauchdoktor ohne Ton spielbar'] },
  { build: 78, date: '28.12.2026', title: 'Alle Puzzles und Wartezimmer', points: ['Jede Aufgabe einzeln spielbar, mit Häkchen', 'Wartezimmer mit drei albernen Leuten', 'Tröte, Zuckerwatte, Marshmallow und Schnorchel im Mund', 'Hilfe nur auf Wunsch'] },
  { build: 70, date: '28.12.2026', title: 'Vier neue Ärzte', points: ['Unfallchirurg mit Notfall', 'HNO mit Popel-Bergwerk', 'Hautarzt mit Plopp-Parade', 'Augen-Werkstatt mit Brillen-Alarm'] },
  { build: 57, date: '27.12.2026', title: 'Bauchdoktor', points: ['Fünf Bauchprobleme', 'Rennen „Ass Zero“, auch zu zweit'] },
  { build: 50, date: '27.12.2026', title: 'Frisör', points: ['Schneiden, färben, flechten, schminken', 'Kopf in vier Ansichten'] },
  { build: 47, date: '27.12.2026', title: 'Optionen', points: ['Handversatz, Ton und Vollbild', 'Verschiebbare Bedienfelder', 'Buildnummer auf dem Startbild'] },
  { build: 41, date: '27.12.2026', title: 'Sammeln und Entdecken', points: ['Lupe für Feinarbeit, Zähne untersuchen', 'Sammelheft und Fotoalbum', 'Überraschungen, Härtefälle, Stammpatienten', 'Vorlesen, läuft ohne Internet und auf dem Handy'] },
  { build: 26, date: '27.12.2026', title: 'Zu zweit', points: ['Mithelfen mit Teddy und Sauger', 'Begrüßungen, Handgriffe und Schwierigkeitsgrade'] },
  { build: 21, date: '27.12.2026', title: 'Der Zahnarzt öffnet', points: ['24 Werkzeuge und viele Zahnprobleme', 'Elf Spaßfiguren', 'Lampen, Lätzchen, Klänge und Praxis-Wand'] },
];

/** The entry this build belongs to; `text` is what stands on the start page. */
export function releaseOf(text: string): Release | undefined {
  const build = Number(/Build (\d+)/.exec(text)?.[1] ?? NaN);
  return CHANGELOG.find((r) => r.build <= build);
}

/** Opens when the number of the build is tapped. */
export function setupChangelog(): void {
  const page = document.getElementById('changes')!;
  const opener = document.getElementById('build')!;
  const rows = page.querySelector('.rows')!;
  const back = page.querySelector<HTMLButtonElement>('.close')!;
  const title = document.getElementById('title')!;
  opener.addEventListener('click', () => {
    const mine = releaseOf(opener.textContent ?? '');
    rows.replaceChildren(...CHANGELOG.map((release) => {
      const row = document.createElement('article');
      row.toggleAttribute('data-mine', release === mine);
      const head = document.createElement('h3');
      head.append(release.title, Object.assign(document.createElement('small'), { textContent: `ab Build ${release.build} · ${release.date}` }));
      const list = document.createElement('ul');
      list.append(...release.points.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
      row.append(head, list);
      return row;
    }));
    page.hidden = false;
    page.scrollTop = 0;
    title.inert = true;
    back.focus({ preventScroll: true });
  });
  const close = (): void => {
    page.hidden = true;
    title.inert = false;
    opener.focus({ preventScroll: true });
  };
  back.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !page.hidden) close(); });
}
