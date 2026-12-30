# Doktor Sloppy

Ein verrücktes Praxis- und Salonspiel für Kinder von 7 bis 12 Jahren: Auf dem Startbild wählt ihr „Krankenhaus“ oder „Facharzt“. Im Krankenhaus warten fünf Leute auf fünf verschiedene Ärzte, manche auch auf den Frisör. Wen ihr hereinholt, der bestimmt, was ihr als Nächstes seid. Beim Facharzt klappt die Leiste auf, und ihr bleibt bei einem Beruf: Zahnarzt, Frisör, Bauchdoktor, Unfallchirurg, HNO, Hautarzt, Schönheitschirurg, Neurologe oder in der Augen-Werkstatt. Es läuft im Browser, am besten auf einem Tablet im Querformat.

Nach jedem Besuch beim Facharzt sucht ihr im Wartezimmer aus, wer als Nächstes drankommt. Wer nicht drankommt, bleibt sitzen, auch nach dem Neuladen, und nur ein Stuhl wird neu besetzt. „Alle raus!“ tauscht alle drei aus. Der kleine Stern unten rechts im Hauptmenü öffnet „Alle Puzzles“: jede Aufgabe aller Berufe einzeln, mit Häkchen, die auf dem Gerät bleiben.

Jedes Puzzle lässt sich verlinken: `?puzzle=race/race` hinter der Adresse öffnet direkt das Rennen „Ass Zero“, `?puzzle=race/prep` beginnt schon beim Auseinanderziehen der Backen. Alle Links stehen zum Teilen am Ende der Puzzle-Liste (Knopf „…“).

## Starten

Voraussetzung ist Node.js 24.

```bash
npm ci
npm run build
npm run preview
```

Danach ist das Spiel unter `http://localhost:4173` erreichbar. Für ein Tablet im selben Netz gilt die Adresse des Rechners statt `localhost`. Vollbild und wacher Bildschirm hängen vom Browser ab, der wache Bildschirm braucht außerhalb von `localhost` eine HTTPS-Adresse.

Über HTTPS oder `localhost` startet das Spiel nach dem ersten Besuch auch ohne Internet. Auf dem iPhone oder iPad: Teilen, dann „Zum Home-Bildschirm“, dann läuft es ohne Browserleiste. Am besten gleich am Anfang: Die App vom Home-Bildschirm hat meist einen eigenen Speicher, Sammelheft und Album fangen dort leer an.

Unten links auf dem Startbild steht, ob alles gespeichert ist („Bereit für offline“). Buildnummer antippen, dann „Alles neu laden“: holt alle Dateien frisch vom Server. Sammelheft, Album und Optionen bleiben.

Der Ordner `dist/` lässt sich auf jeden Webserver kopieren.

## So wird gespielt: Zahnarzt

1. Eine oder zwei Personen wählen. Zu zweit wechselt ihr euch nach jedem Patienten ab.
2. Alle drei Lampen einschalten und auf den Mund ziehen, dann das Lätzchen umhängen.
3. „Aaah machen!“ antippen, Werkzeug vom Tablett nehmen und den kranken Zahn behandeln.
4. Steckt etwas im Mund, zieh es heraus. Mit den Pfeilen durch die vier Tabletts blättern, Keimlupe, Schlürfi, Spülbrause und Trockner liegen immer bereit. Bei heiklen Handgriffen öffnet sich die große Lupe. Das Fragezeichen zeigt den nächsten Schritt.
   Bei „Sehr leicht“ leuchtet der Umriss des Zahns, der dran ist. Wollt ihr einen anderen, tippt oben links auf den Zahnzähler und dann auf seine Zeile.
5. Sind alle Zähne gesund, gibt es ein Fest und ein Foto für die Praxis-Wand. Tippt es an, um die Patientenakte zu sehen.
6. „Feierabend“ an der Praxis-Wand beendet die Runde. Danach sind die Fotos weg, ebenso beim Neuladen der Seite. Wer an der Wand „Fotos behalten?“ antippt, findet sie später im Album auf dem Startbild. Das Album liegt nur auf dem Gerät und enthält keine Namen der Kinder. Manche Browser löschen gespeicherte Daten, wenn eine Seite lange nicht geöffnet wird, dann ist auch das Album leer.

## So wird gespielt: Frisör

1. Rechts stehen die Wünsche. Was erfüllt ist, bekommt einen Haken.
2. Werkzeug von einer der vier Ablagen nehmen, links Farbe, Länge oder Form wählen und am Kopf arbeiten.
3. Mit „Vorne“, „Hinten“, „Links“ und „Rechts“ dreht sich der Kopf. Das Fragezeichen zeigt den nächsten Schritt.
4. Verschnitten? Das Haarwuchsmittel lässt alles nachwachsen, der Kamm löst jede Frisur, das Wattepad wischt Schminke ab.
5. „Fertig!“ geht jederzeit. Beim Fest hängen Vorher- und Nachher-Bild nebeneinander.

## So wird gespielt: Bauchdoktor mit „Ass Zero“

1. Rechts steht, was dem Patienten wehtut. Abhorchen oder röntgen zeigt, was dahintersteckt, dann hilft das passende Werkzeug.
   Beim Atemtest gibt es zwei Schluck Testsaft, dann pustet ihr einen Ballon auf.
2. Ist der Bauch wieder froh, wird die Kamera vorbereitet: Backen auseinander, Gleitgel, Licht an.
3. Im Rennen folgt die Kamera dem ziehenden Finger. Gas, Bremse und die Schlinge „Schnipp!“ liegen rechts. Polypen lassen sich kurz vorher abknipsen oder umfahren. Rote Bete ist rutschig, Klümpchen kleben auf der Linse, Pupswolken geben Schub.
   Bei „Sehr leicht“ folgt das Licht dem Finger ganz direkt, und die Strecke ist halb so lang.
4. Mit Tastatur: Pfeile lenken, Leertaste schnippt, G gibt Gas, B bremst.
5. Zu zweit fahrt ihr nacheinander dieselbe Strecke, die erste Fahrt ist als Geist zu sehen.

Wem beim Rennen schwindelig wird, der schaltet in den Optionen „Weniger wackeln“ ein.

## So wird gespielt: Unfallchirurg

Etwa jeder zweite Besuch beginnt mit einer Rettungsfahrt: Krankenwagen, Boot, Hubschrauber, Schlitten oder Raumschiff. Tippt auf eine der drei Spuren (oder Pfeil hoch und runter) und weicht aus. Nach vier Treffern wird der Patient zum Engel, und jemand anderes kommt dran.

1. Rote Sterne zeigen, wo es wehtut. Antippen holt die Stelle groß heran, „Zurück“ führt wieder zum ganzen Patienten.
2. Unten liegt, was hier gebraucht wird, bei „Knifflig“ auch einiges, das nicht hilft. Der Zettel nennt den nächsten Schritt, das Fragezeichen zeigt ihn.
3. Untersucht wird auch: Blut abnehmen (Ader ertasten, genau treffen, langsam aufziehen), Blutdruck, Ultraschall, EKG, Sauerstoff-Krokodil und CT im Riesen-Donut.
   Auch die Adern im Bein zeigt der Ultraschall, samt Stau.
   Dazu Lunge abhören und abklopfen, Kerzen auspusten beim Lungentest und ein bunter Fußabdruck.
4. Knochen puzzeln, Gips bemalen, Stacheln ziehen, nähen, verbinden: Gearbeitet wird mit dem Werkzeug oder dem bloßen Finger.
5. Am Labortisch parkt ihr Fett-Taxis, lest die Blutsenkung ab, messt Blutzucker und vergleicht Teststreifen.
6. Nach jedem Besuch ohne Notfall geht es ins Blutlabor, immer mit einem anderen Spiel: Zellen zählen, Farben mischen, Klumpen-Party (Blutgruppe), Zellen-Safari, Flickennetz, Filter-Station (Dialyse) oder Zappel-Angeln. Beim Angeln kommen zwölf bunte Zappler in drei Becher: eine Farbe, die reglosen und die Sonderlinge mit zu vielen Augen oder zu viel Antrieb.
7. Manchmal kippt jemand um oder kommt mit Blaulicht: nachsehen, 112 wählen, 30 Mal im Takt drücken, zwei Mal beatmen. Das gelingt immer.

Das Spiel ersetzt keinen Erste-Hilfe-Kurs.

## So wird gespielt: HNO mit „Popel-Bergwerk“

1. Tippt auf Nase, Ohr oder Mund und fahrt in die Höhle hinein. Bedient wird wie beim Unfallchirurgen.
2. Beim Hör- und Riechtest steht der Hinweis auch auf dem Zettel, es geht also ohne Ton.
   Beim „Goldgrab“ popelt ihr mit dem passenden Finger wie mit einem Bagger: im Kreis um jeden Popel, dann aufs Taschentuch damit. Der Goldklumpen darunter kommt in den Safe.
   Beim „Wellenreiter“ sucht ihr den Ton im Ohr: Finger nach rechts macht die Welle schneller, nach oben höher. Passt beides, haltet ihr sie fünf Sekunden. Das geht auch ohne Ton.
   Auch Fieber, Piep-Test, Trommelfell, Geschmack und Rachenabstrich gibt es, immer auch zum Sehen statt nur zum Hören.
3. Danach geht es ins Bergwerk: Tippt dahin, wo die Figur graben soll. Vier Popel passen in die Taschen, abgeladen wird an der Lore.
4. Kitzelt es, dann schnell an ein Nasenhaar oder in die Lore, sonst fliegt die Beute weg. Mit Tastatur: Pfeile.

## So wird gespielt: Hautarzt mit „Plopp-Parade“

1. Pickel mit dem warmen Tuch reif machen, drücken und im grünen Feld loslassen. Zu viel Druck landet an der Scheibe.
2. Mitesser, Warzen, Zecken, Pilze und Tattoos haben eigene Handgriffe. Wer bemalt wird, tanzt am Ende bemalt.
3. In der Plopp-Parade auf der Knallblasen-Matte nur die reifen Blasen mit weißem Ring antippen, gern mit mehreren Fingern. Fünf hintereinander geben Bonus.

Echte Pickel bitte nicht selbst drücken.

## So wird gespielt: Augen-Werkstatt mit „Brillen-Alarm“

1. Beim Sehtest ist die Tafel so unscharf, wie das Glas falsch ist. Schiebt den Knopf, bis er grün wird, für jedes Auge einzeln.
   Mit der 3D-Brille schwebt ein Bild vor der Tafel, und beim Glühwürmchen-Test zählt, was am Rand auftaucht.
2. An der Werkbank baut, putzt, biegt und tönt ihr Brillen. Was fertig ist, sitzt danach auf der Nase.
3. Beim Brillen-Alarm macht die Lupe das unscharfe Zimmer klar. Brille entdeckt? Lupe kurz still halten.

Das ist kein echter Sehtest.

## So wird gespielt: Kinderarzt in der Klinik

Kinder mit Papierkrone und Lolli warten auf den großen Kinder-Check. An vier oder fünf Stationen wird gemessen, geguckt, gezählt, abgehört, geimpft, gemalt, geklopft und gehüpft. Für jede gibt es einen Stempel ins Heft an der Wand.

## So wird gespielt: Neurologe mit „Gedankenblitz“

1. Dr. Grübel misst Gehirnströme, klopft auf Reflexe und lässt balancieren. Beim Seiltanz haltet ihr mit dem Finger dagegen, umfallen kann niemand.
2. Beim Fühltest kitzelt es kurz an einer Stelle. Merkt sie euch und tippt sie an. Der Roboter verdreht Wörter: Was meint er?
   Beim Rückenwasser-Test macht ihr einen Katzenbuckel, tastet die Lücke und fangt klare Tröpfchen auf. Das machen in echt nur Ärztinnen und Ärzte.
   Beim MRT geht es mit Kopfhörern in den Klopf-Wal: Klopft im Takt mit!
3. Beim Gedankenblitz löst der Bohrer vier Schrauben, dann klappt der Schädeldeckel auf. Drückt zwei Windungen mit derselben Erinnerung oder demselben Ton.

Echte Köpfe haben keinen Deckel. So etwas machen nur Chirurgen.

## So wird gespielt: Schönheitschirurg mit „Falten-Flucht“

1. Bei Dr. Knautsch bestellt die Kundschaft Quatsch: Rüssel statt Nase, Fledermausohren, ein Popo-Kinn. Andere haben sich beim Niesen das Gesicht verrutscht. Was ihr umbaut, bleibt bis zum Ende des Besuchs, danach ist alles wieder wie vorher.
2. Beim Straffen zieht ihr die Haut nach hinten, lasst im grünen Feld los und tackert die Gummihaut fest. Wachsstreifen in einem Zug abziehen, sonst kleben sie wieder an.
3. Bei der Falten-Flucht schiebt ihr die Falten von Mops Sir Knautsch hinter seine Ohren, gern mit mehreren Fingern. Nur gedrückt hüpfen sie woanders hin. Zwei zusammengeschoben zählen mehr. Am Ende will er alle zurück.

4. Nach jedem weiteren Besuch wechseln sich die Schlussspiele ab:
   - **Körperpumpe:** Körperteil antippen, Hebel halten. Pumpen macht prall, „Luft raus“ geht bis zum Skelett. Links hängt die Bestellung. „Schlauch ab!“ macht alles wieder normal.
   - **Schlauchboot-Lippen:** Jeder Hub zählt mehr. Zittern die Lippen, schnell sichern.
   - **Nasen-Fließband:** Jedem Kopf die bestellte Nase ins Gesicht ziehen, oder Nase und Kopf antippen.
   - **Spiegel-Schnitt:** An der Linie schneiden, die zweite Schere macht es spiegelverkehrt nach. Zu zweit schneidet jeder eine Seite.
   - **Gummigesicht:** In die Schattenform ziehen. Kurz stillhalten setzt eine Klammer, Antippen löst sie.

Echte Tacker sind nur für Papier, Luftpumpen nur für Reifen und Bälle, und kein Gesicht muss repariert werden.

## Noch nicht überall

Sammelheft, Album und Praxis-Wand gehören bisher nur zur Zahnarztpraxis, ebenso die verschiebbaren Bedienfelder.

## Für alle Berufe

In den Optionen (Zahnrad) stehen Ton und Vollbild. Dort legt auch „Handversatz“ fest, auf welcher Seite des Fingers das Instrument arbeitet, damit nichts verdeckt ist.

Die Bedienfelder lassen sich am kleinen Griff oben links verschieben. Zweimal schnell auf den Griff tippen stellt sie zurück.

Das Sammelheft auf dem Startbild zeigt, welche Figuren und Probleme ihr schon entdeckt habt.

Verlieren kann man nicht. Falsche Werkzeuge lohnen sich trotzdem.

Tippt auf dem Startbild auf die Buildnummer unten rechts, dann seht ihr, was in welcher Fassung neu ist.

## Entwickeln

```bash
npm run dev      # Entwicklungsserver
npm run check    # Typen, Tests und Browsertest gleichzeitig
```

Der Browsertest braucht einmalig `npx playwright install chromium`.

Das Projekt entsteht strikt spec-driven mit [OpenSpec](https://github.com/Fission-AI/OpenSpec). Anforderungen stehen in `openspec/specs/`, Änderungen beginnen in `openspec/changes/`. Die Spiellogik in `src/core` kennt weder Browser noch Grafik.

Zum Ausprobieren: `?debug&seed=5&guise=pirate&obstacle=duck&problems=cavity,stuck`.

## Lizenz

MIT, siehe `LICENSE`. Schriften: Bangers und Baloo 2 (SIL Open Font License).

## Vorlesen

Gibt es auf dem Gerät eine deutsche Vorlesestimme, liest das Spiel die Hinweise vor. Antippen des Hinweiszettels wiederholt den Text, in den Optionen lässt sich das Vorlesen abschalten. Online-Stimmen werden nie benutzt, damit kein Text und kein Name das Gerät verlässt.
