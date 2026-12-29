## Context

Die Spielkerne kennen bisher nur die Spitze, der Zahnarzt zusätzlich den Abstand `lift` nach unten.

## Decisions

- Der Befehl `pointer` bekommt optional `finger`. Ohne ihn (Maus, bloßer Finger) bleibt alles wie bisher.
- Die Spitze hat Vorrang. Der Finger springt nur ein, wenn die Spitze nichts trifft und der Finger auf etwas liegt, das das Werkzeug gerade braucht. Fehler und Quatsch löst nur die Spitze aus.
- Was einmal gegriffen ist (ziehen, einpassen, drücken, schieben), folgt bis zum Loslassen demselben Punkt.
- Nahe am Rand schrumpft der Abstand, damit alles erreichbar bleibt.
- Die Häkchen in „Alle Puzzles“ bleiben: Die Aufgaben selbst sind unverändert.

## Risks / Trade-offs

- Rätsel: Liegen Spitze und Finger auf zwei Antworten, gilt die Spitze. Das Spiel verrät nichts.
