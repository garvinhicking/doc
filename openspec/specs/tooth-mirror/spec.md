# tooth-mirror Specification

## Purpose

Lässt Kinder den Mund jederzeit in Ruhe ansehen, von vorn und auf die Kauflächen, wie mit dem Spiegel beim Zahnarzt.

## Requirements

### Requirement: Spiegel jederzeit
Während der Behandlung MUST der Zahnspiegel in jeder Stufe neben Schlürfi liegen. Antippen MUST ihn sofort groß öffnen, dabei geht der Mund auf. Ein Knopf MUST ihn schließen. Fortschritt und Werkzeug in der Hand MUST erhalten bleiben. Der Patient SHALL so lange stillhalten.

#### Scenario: Zwischendurch nachsehen
- **WHEN** mitten im Bohren der Spiegel geöffnet und wieder geschlossen wird
- **THEN** ist der Bohrer noch in der Hand und das Loch so weit gebohrt wie vorher

#### Scenario: Geht gerade nicht
- **WHEN** etwas im Mund steckt oder eine Überraschung läuft
- **THEN** bleibt der Spiegel zu, und der Zettel sagt, warum

#### Scenario: Im Minispiel
- **WHEN** ein Minispiel offen ist
- **THEN** ist der Spiegel nach dem Verlassen wieder greifbar, und das Minispiel geht danach an derselben Stelle weiter

### Requirement: Drei Ansichten
Der Spiegel MUST die Zähne von vorn und die Kauflächen der oberen und der unteren Reihe zeigen. Von vorn MUST er sich mit dem Finger verschieben lassen, bis jeder Zahn zu sehen war. Jede Ansicht MUST den aktuellen Zustand jedes Zahns zeigen.

#### Scenario: Von unten auf die oberen Zähne
- **WHEN** „Oben“ gewählt wird
- **THEN** sind alle acht Kauflächen der oberen Reihe im Bogen zu sehen, auch ein Loch oder eine Lücke

### Requirement: Zahn befragen
Antippen eines Zahns im Spiegel MUST dasselbe verraten wie Antippen im Mund mit leerer Hand. Wischen MUST NOT als Antippen zählen.

#### Scenario: Kranker Zahn
- **WHEN** im Spiegel ein kranker Zahn angetippt wird
- **THEN** sagt der Patient, was dort los ist

### Requirement: Zurück zur Arbeit
Das Fragezeichen MUST den Spiegel schließen und zeigen, wie es weitergeht. Solange er offen ist, MUST NOT eine Überraschung beginnen.

#### Scenario: Hilfe
- **WHEN** bei offenem Spiegel das Fragezeichen angetippt wird
- **THEN** ist er zu, und der nächste Schritt ist markiert
