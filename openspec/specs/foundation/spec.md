# foundation Specification

## Purpose

Das Spiel muss reproduzierbar und ohne Browser prüfbar sein.

## Requirements

### Requirement: Architektur
Die Spiellogik MUSS (SHALL) headless in TypeScript strikt vom Renderer getrennt sein.

#### Scenario: Architektur im Spiel
- **WHEN** dieselbe Eingabefolge mit gleichem Seed ohne DOM ausgeführt wird
- **THEN** entstehen identische Zustände ohne Grafik, Audio, Timer oder Netzwerk

### Requirement: Bildschirm
Das Spiel MUSS (SHALL) auf Desktop, Tablet und Telefon in beiden Ausrichtungen laufen und Vollbild anbieten.

#### Scenario: Bildschirm im Spiel
- **WHEN** Vollbild fehlt oder die Orientierung wechselt
- **THEN** bleibt der Zustand im verfügbaren Fenster bedienbar

### Requirement: Eingabe
Die Eingabe MUSS (SHALL) 120 Hz unterstützen.

#### Scenario: Eingabe im Spiel
- **WHEN** eine Sekunde Kontakt in 60 oder 120 Schritten verarbeitet wird
- **THEN** ist der Behandlungsfortschritt gleich und die Darstellung folgt der Displayrate
