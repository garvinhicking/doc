# Zahn auswählen

## Why

Bei „Sehr leicht“ bestimmt das Spiel, welcher Zahn als Nächstes dran ist. Kinder wollen das selbst entscheiden, ohne die Übersicht zu verlieren.

## What Changes

- Bei „Sehr leicht“ macht Antippen einer Zeile in der Liste der Krankheiten diesen Zahn zum aktiven, sein Gerät liegt bereit
- Die Zeile des aktiven Zahns hat bei „Sehr leicht“ einen funkelnden Rand
- Nach der Wahl bleibt die Liste offen

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `help-and-progress`: Zahn in der Liste auswählen, funkelnder Rand, Schließen der Liste

## Impact

Betroffen sind der Zahnarzt-Kern (ein Befehl), die Liste und die Eingabe. Baut auf `zahnfleisch-leuchtet` auf: Das leuchtende Zahnfleisch folgt der Wahl.

Nicht enthalten: Auswahl bei „Leicht“ und „Knifflig“, andere Berufe. Es entsteht kein Minispiel und keine Aktion mit eigenem Ziel, also kein Eintrag in „Alle Puzzles“.
