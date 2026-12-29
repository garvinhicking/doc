## Why

Ohne Ton ist der Bauchdoktor schwierig: Das Stethoskop verrät nur im Klang, wie nah man der Stelle ist. Auch bei einigen anderen Werkzeugen ist an der behandelten Stelle nicht zu sehen, wie weit man ist.

## What Changes

- Das Stethoskop zeigt Schallwellen, ein Geräuschwort und einen gelben Ring, der sich beim Dranbleiben füllt.
- Abhören verlangt mehr Genauigkeit und Geduld: kleinere Stelle, längeres Dranbleiben, beim Wegrutschen läuft der Ring wieder leer.
- Der gelbe Ring erscheint auch bei allen anderen Werkzeugen, deren Fortschritt an der Stelle bisher unsichtbar war.
- Hüpfen im Takt gegen Wasser im Ohr zeigt Sterne bei jedem guten Hüpfer.

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `belly-practice`: Abhören mit den Augen, genauere Stelle
- `clinic`: Fortschritt ist zu sehen
- `options`: Der Finger zählt beim Abhören erst, wenn das Stethoskop die Stelle gefunden hat

## Impact

`src/core/belly.ts`, Darstellung von Bauchdoktor und Praxen. Nicht enthalten: neue Klänge, Comic-Wörter bei anderen Berufen, Zahnarzt, Frisör und Minispiele (dort ist alles schon zu sehen). Die Häkchen in „Alle Puzzles“ bleiben, denn Werkzeuge und Handgriffe sind dieselben.
