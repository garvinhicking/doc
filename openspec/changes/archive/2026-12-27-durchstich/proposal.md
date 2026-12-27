# Proposal

## Why

Bevor viele Inhalte entstehen, muss feststehen, dass Grafikstil und Spielgefühl stimmen. Ein kompletter Durchlauf mit einem Patienten macht beides früh prüfbar.

## What Changes

- Ein frontal gezeigter, menschlicher Patient mit Mimik, Blinzeln, Angstperlen, Sabber und Freude
- Drei Lampen, die eingeschaltet und auf den Mund gerichtet werden
- Sprechblase mit sieben Anweisungen, auf die der Patient reagiert; ab und zu wird er unruhig
- Löcher in Zähnen mit vollständiger Behandlungskette: bohren, ausspülen, trocknen, füllen
- Zahnbelag als zweites Problem: bürsten, ausspülen
- Ein Tablett mit sechs Werkzeugen, geführt von einer Hand, bedienbar per Tippen und Ziehen
- Fortschritt in Prozent, Zähler für offene Zähne, Hilfe-Knopf
- Reaktionen auf falsche Anwendung
- Gewinnanimation und nächster Patient
- Erste Klänge im Code als Vorgeschmack, mit Stumm-Knopf

Nicht enthalten: weitere Zahnprobleme und Tabletts, Lampen- und Lätzchenvarianten, Spaßfiguren, Hindernisse wie Bart oder Zigarette, nasse Haare und Abschminken, Spielerauswahl und Galerie. Dafür folgen eigene Changes.

## Capabilities

### New Capabilities
- `patient`: Aussehen aus Seed, Gefühle und Verhalten des Patienten
- `lamps`: Schalten und Ausrichten der Lampen als Voraussetzung der Behandlung
- `mouth-commands`: Sprechblase mit Anweisungen und Unruhe des Patienten
- `treatment`: Zahnprobleme, Behandlungsketten und falsche Anwendung
- `tools`: Werkzeugtablett, Hand und Bedienung
- `help-and-progress`: Prozentanzeige, Zähler und Hilfe-Knopf
- `celebration`: Gewinnanimation und Patientenwechsel

### Modified Capabilities

Keine.

## Impact

Erweitert `src/core` um Spielregeln und Inhaltsdaten, `src/render` um Szene und Figuren, neu `src/audio`. Keine neuen Abhängigkeiten.
