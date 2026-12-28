# Design

## Context

Fünfter Beruf auf dem gemeinsamen Kern `clinic` (Motivation: proposal.md). Ein Beruf besteht dort aus Daten (`Plan`), Bildern (`ClinicArt`) und einem `FinaleMode`. Der Kopf wird in allen Berufen von `SalonHeadView` gezeichnet und hängt nur von `Look` ab. Nase, Ohren, Kinn, Augenhöhe und Mundneigung sind dort schon Zahlen, die Monobraue ist eine vorhandene Brauenform.

## Goals / Non-Goals

**Goals:** alle Aufgaben aus vorhandenen Handgriffen; verändertes Gesicht ohne neuen Spielzustand; Ton durch Tests abgesichert.

**Non-Goals:** neue Handgriffe im Kern, frei verformbares Gesicht (kommt mit `knautsch-minispiele`), Umbau anderer Berufe.

## Decisions

- **Aussehen wird abgeleitet, nicht gespeichert.** `ClinicArt` bekommt eine optionale Funktion, die aus Fällen und Auswahl einen veränderten `Look` berechnet. Was der `Look` nicht kann (Rüssel, Fledermausohren), zeichnet `wear` darüber. Alternative: den Kopf im Kern umbauen, das würde Regeln und Darstellung vermischen. Ohne die Funktion bleibt alles wie bisher.
- **Zug beim Straffen ist der Handgriff `press`.** Halten erhöht den Zug, Loslassen im grünen Feld sitzt, darüber knallt es und gilt trotzdem. `dial` hätte kein „zu straff“. Danach `tap` (Tacker), `turn` (Schleife), `beat` (Lachen).
- **Enthaaren ist `rub`, `hold`, `pull`.** Zu frühes Loslassen meldet der Kern schon als `slipped`, daran hängt der Streifen am Arzt.
- **Höchstens eine Aufgabe je Körperstelle gilt weiter.** Straffen, Verrutschen, Grimasse und Original teilen sich das Gesicht, Brauen-Flucht und Monobraue die Stirn. So widersprechen sich keine zwei Umbauten.
- **Monobraue setzt die Brauenform.** Der abgeleitete `Look` zeigt vorher immer die Monobraue, danach zwei buschige Brauen.
- **Falten-Flucht mit eigenem Kern `src/core/wrinkles.ts`.** Falten haben Ort und Richtung, Streichen wird als Strecke ausgewertet wie im Kern `clinic`. Mops statt Mensch, weil die Falten dort dazugehören und das Ende den Witz auflöst.
- **Finger mit Kennung in `Finale`.** Zwei Finger müssen zwei Falten schieben können. Die Kennung ist ein zusätzliches Argument, vorhandene Schlussspiele bleiben unverändert.
- **Sperrliste als Test** über alle Texte des Berufs. Sie ersetzt kein Lesen, fängt aber Rückfälle ab. Der Rest wird im Review geprüft.

## Risks / Trade-offs

- [Kinder lernen „Gesichter gehören repariert“] → nur Quatschwünsche und Missgeschicke, kein Ergebnis gilt als schöner, der Mops will seine Falten zurück
- [Tacker wird nachgeahmt] → übergroßes Quatschgerät, Gummihaut, Hinweis auf dem Zettel
- [Ironie geht an Siebenjährigen vorbei] → jeder Spruch funktioniert auch wörtlich
- [Verschobene Gesichtsteile passen nicht zum Schmuck oder Bart] → Bildschirmfotos mit allen Kopfformen und Spaßfiguren
- [Acht Berufe auf dem kleinsten Handy] → Anordnung prüfen, Browsertest in allen Größen
