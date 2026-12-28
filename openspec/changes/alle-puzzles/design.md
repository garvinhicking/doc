## Context

Bisher lief je Seitenaufruf ein Beruf. Der Zahnarzt besteht von Anfang an, die anderen Berufe kommen dazu.

## Decisions

- **Umschalten ohne Neuladen**, sonst ginge das Vollbild verloren. Jeder Beruf hört auf eine eigene Glasscheibe über der Zeichenfläche. Beim Wechsel verschwindet sie samt Zuhörern (`AbortSignal`).
- **Zahnarzt** bleibt dasselbe Spiel und bekommt den Befehl `practice`: vorbereiteter Patient mit genau einem Problem oder Hindernis.
- **Platz:** Die Leiste zählt wie der Rand am unteren Bildschirmrand (`Insets.bottom`), die Szenen werden entsprechend kleiner und nichts wird verdeckt.
- **Kennzeichen je Puzzle** (`mark`): Prüfsumme aus Werkzeugen, Handgriffen, Mengen und Reihenfolge. Orte, Bilder und Texte zählen nicht. Ändert sich die Funktion, ohne dass die Daten es zeigen, wird `REVISIONS` in `puzzles.ts` erhöht. Ein Snapshot-Test macht auf jede Änderung aufmerksam.
