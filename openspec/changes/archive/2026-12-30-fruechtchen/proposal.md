# Früchtchen im Hauptmenü und Stimmen der Familie

## Why

Das Hauptmenü soll lustig begrüßen, und jede Zahnbehandlung soll mit einer echten Stimme enden.

## What Changes

- Öffnet sich das Hauptmenü, fällt eine Figur herunter (Melone, Erdbeere, Kiwi, Banane, Bonbon, Herz oder einer der Buchstaben H, M, P, Y, N, G, C) und hüpft seitlich aus dem Bild
- Dazu ist eine Aufnahme aus `src/audio/Anfang` zu hören
- Am Ende jeder Zahnbehandlung ist eine Aufnahme aus `src/audio/Ende` zu hören

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `app-shell`: Frucht im Hauptmenü
- `celebration`: Stimme zum Schluss
- `sound`: Aufnahmen neben den erzeugten Klängen

## Impact

Startbild, `Sound`, `Speaker`, Offline-Speicher (rund 1 MB mehr). Nicht dabei: Aufnahmen bei den anderen Berufen, Fangen oder Antippen der Frucht. Kein Minispiel, also kein Eintrag in „Alle Puzzles“.
