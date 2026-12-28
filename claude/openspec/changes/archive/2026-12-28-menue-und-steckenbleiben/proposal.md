## Why

Beim Spielen aufgefallen: Aus dem Spiel führt kein Weg zurück ins Hauptmenü, deshalb lässt sich die Schwierigkeit nicht umstellen. In der Augen-Werkstatt blieben Kinder zweimal hängen. Beim Farbtest wurden die Pupillen unter der Lampe klein, aber der Schritt endete nicht. Beim „Blick ins Auge“ passierte bei „Knifflig“ nichts, und niemand wusste, welches Gerät gemeint ist.

Ursache: Schritte mit Tippen zählten nur ein neues Antippen. Wer Lampe oder Tropfer von der Leiste aufs Auge zieht, tippt aber nicht. Bei „Knifflig“ gab es außerdem auch mit dem richtigen Gerät in der Hand keinen Hinweis.

## What Changes

- Knopf „Hauptmenü“ in den Optionen, nur während des Spiels, mit Rückfrage. Beruf und Schwierigkeit sind danach vorausgewählt.
- Werkzeuge, mit denen getippt wird, wirken auch beim Darüberziehen und beim Draufhalten.
- Bei „Knifflig“ zeigen Zettel und Markierungen, was zu tun ist, sobald das richtige Werkzeug in der Hand ist.
- Geht es 15 Sekunden nicht voran, erscheint die Hilfe von selbst.

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `clinic`: Handgriffe, Schwierigkeit, Hilfe beim Steckenbleiben
- `options`: Zurück ins Hauptmenü

## Impact

`src/core/clinic.ts`, `src/render/clinic-scene.ts`, Optionen und Startbild. Gilt für Unfallchirurg, HNO, Hautarzt und Augen-Werkstatt. Nicht enthalten: Zahnarzt, Frisör und Bauchdoktor (eigene Spielkerne), Umstellen der Schwierigkeit mitten im Besuch, Speichern des Spielstands.
