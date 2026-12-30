# Rettungsfahrt

## Why

Beim Unfallchirurgen sitzt der Patient einfach da. Wie er ins Krankenhaus kommt, ist ein eigenes kleines Abenteuer.

## What Changes

- Kommt jemand beim Unfallchirurgen an, beginnt der Besuch mit 50 % Wahrscheinlichkeit mit einer Rettungsfahrt: Krankenwagen, Rettungsboot, Rettungshubschrauber, Rettungsschlitten auf Kufen oder Rettungsraumschiff
- Etwa eine Minute von links nach rechts durch eine Landschaft mit Parallaxe (Straße, Rheinufer, Wolkenhimmel, Winterberge, Weltall), drei Spuren: hinten, Mitte, vorn
- Zwölf bis sechzehn schräge Hindernisse; ein Treffer wirbelt das Fahrzeug herum und beschädigt es
- Nach vier Treffern zerfällt das Fahrzeug, der Patient wird zum Engel, und jemand Neues kommt dran
- Am Ziel rollt der Patient mit „Aua! Aua!“ ins Krankenhaus und wird behandelt
- Hindernisse im Weltall lassen sich als Ordner mit SVG und `meta.json` in `plugins/space` ergänzen
- Eigene Einträge in „Alle Puzzles“: „Krankenwagen“, „Rettungsboot“, „Rettungshubschrauber“, „Rettungsschlitten“, „Rettungsraumschiff“

## Capabilities

### New Capabilities

- `rescue-ride`: die fünf Fahrten

### Modified Capabilities

- `trauma-care`: Der Notfall schließt den Engel der Rettungsfahrt ausdrücklich aus
- `all-puzzles`: nennt die Rettungsfahrten

## Impact

Neuer Kern `src/core/ride.ts`, neue Szene, Ablauf im Unfallchirurgen, ein Befehl „jemand anderes kommt“ in der Praxis.

Nicht dabei: Fahrten bei anderen Ärzten, Spiel zu zweit gleichzeitig, Bestenlisten. Alle Figuren sind eigene Entwürfe, keine Figuren aus anderen Spielen oder Serien und keine echten Personen.
