# iPhone im Querformat

## Why

Auf dem iPhone ist im Querformat nur die obere Hälfte des Kopfes zu sehen. Das Spiel übernimmt beim Drehen eine veraltete Höhe. Außerdem löst der Griff zum Tablett den App-Wechsel aus, rechts bleibt Platz leer und oft gebrauchte Werkzeuge sind weit weg.

## What Changes

- Die Szene folgt laufend der wirklich sichtbaren Fläche, auch ohne Größenereignis des Browsers
- Bedienelemente halten Abstand zur Kameraaussparung und zum Gestenstreifen unten, Randspalten nutzen die volle Breite
- Lampen fahren weg, sobald alles leuchtet
- Keimlupe, Sabbersauger, Spülbrause und Trockner sind immer greifbar
- Zähler, Hilfe und Ton klein in der Ecke
- Auf Handys stehen alle Werkzeuge in einem Regal am rechten Rand, das senkrecht scrollt; unten liegt nichts mehr, was gezogen wird

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `app-shell`: Größenänderung und sichere Ränder
- `lamps`: Lampen machen Platz
- `tools`: Dauerwerkzeuge, neue Aufteilung der Tabletts
- `help-and-progress`: Zähler und Hilfe in der Ecke

## Impact

Programmstart und Seitenlayout. Nicht enthalten: Hochformat, frei wählbare Dauerwerkzeuge, Regal links für Linkshänder.
