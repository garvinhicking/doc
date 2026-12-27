# Proposal

## Why

Lampen und Lätzchen eröffnen jede Behandlung. Wechselnde Modelle mit eigener Bedienung machen diesen Einstieg jedes Mal neu und lustig.

## What Changes

- Sechs Lampenmodelle, pro Patient eines, jedes mit eigenem Schalter und eigener Bedienung
- Lätzchen liegt auf dem Tablett und wird dem Patienten umgelegt, in sieben Varianten

Nicht enthalten: weitere Werkzeuge, wackelnde Lampen beim Löwen (Change zu Spaßfiguren), endgültige Klänge.

## Capabilities

### New Capabilities
- `bib`: Lätzchen auswählen, umlegen und befestigen

### Modified Capabilities
- `lamps`: Lampenmodelle und Schalterarten; Lätzchen als Teil der Vorbereitung

## Impact

`src/core` (Vorbereitungsphase), `src/render/lamps.ts`, neue Darstellung für Lätzchen, `src/app/input.ts`, `src/audio`.
