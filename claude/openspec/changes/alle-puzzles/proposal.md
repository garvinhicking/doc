## Why

Garvin möchte alle Aufgaben aller Berufe einzeln durchblättern und ausprobieren können, mit bleibender Anzeige, was schon geschafft ist.

## What Changes

- Stern unten rechts im Hauptmenü öffnet den Modus „Alle Puzzles“.
- Eine Leiste unter dem Spiel zeigt Beruf, Name und grünes Häkchen, dazu Pfeile unten links und rechts und „…“ für die Liste.
- Häkchen bleiben auf dem Gerät. Ein Häkchen verfällt nur, wenn sich das Puzzle funktional geändert hat.

## Capabilities

### New Capabilities

- `all-puzzles`: Modus, Leiste, Liste, bleibende Häkchen

### Modified Capabilities

Keine.

## Impact

Neu: `src/core/puzzles.ts`, `src/app/puzzle-{book,page}.ts`, `src/render/puzzle-names.ts`. Berufe lassen sich jetzt ohne Neuladen wechseln. Nicht enthalten: Begrüßungen, Lampen und Überraschungen als eigene Puzzles, Spiel zu zweit, Zurücksetzen der Häkchen von Hand, Zählen fürs Sammelheft und Album.
