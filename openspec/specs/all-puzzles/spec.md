# all-puzzles Specification

## Purpose

Lässt Kinder jede einzelne Aufgabe aller Berufe durchblättern und zeigt dauerhaft, was schon geschafft ist.

## Requirements

### Requirement: Zugang
Das Hauptmenü MUST unten rechts ein kleines Sternsymbol haben, das den Modus „Alle Puzzles“ öffnet. Er SHALL dort weitermachen, wo zuletzt geblättert wurde. Es gilt die im Hauptmenü gewählte Schwierigkeit.

#### Scenario: Öffnen
- **WHEN** der Stern angetippt wird
- **THEN** erscheint ein Puzzle, das sofort gespielt werden kann

### Requirement: Alle Aufgaben
Der Modus MUST jede einzelne Aufgabe jedes Berufs enthalten: Zahnprobleme, Hindernisse im Mund, Frisörwünsche, Bauchbeschwerden, alle Fälle der übrigen Berufe, das Rennen und die Minispiele. Jedes Puzzle MUST für sich allein lösbar sein und nur diese Aufgabe stellen.

#### Scenario: Neue Aufgabe
- **WHEN** ein Beruf eine Aufgabe dazubekommt
- **THEN** erscheint sie ohne weiteres Zutun auch hier

### Requirement: Leiste
Unter dem Spiel MUST eine Leiste Beruf und Name des Puzzles zeigen und dabei nichts vom Spiel verdecken. Das Spiel MUST wie beim jeweiligen Beruf aussehen und sich so bedienen lassen. Pfeile unten links und unten rechts MUST zum vorigen und nächsten Puzzle wechseln, am Ende geht es vorn weiter.

#### Scenario: Weiterblättern
- **WHEN** der rechte Pfeil angetippt wird
- **THEN** erscheint das nächste Puzzle mit passendem Beruf und Namen

### Requirement: Geschafft
Ein Symbol MUST grün sein, wenn das Puzzle schon einmal gelöst wurde. Beim Lösen MUST es sofort umspringen, und der rechte Pfeil SHALL auffallen.

#### Scenario: Gelöst
- **WHEN** die Aufgabe des Puzzles erfüllt ist
- **THEN** wird das Symbol grün

### Requirement: Liste
Ein Knopf „…“ MUST eine scrollbare Liste aller Puzzles nach Berufen öffnen, mit grünem Häkchen bei gelösten. Antippen MUST direkt zum Puzzle springen. Solange die Liste offen ist, SHALL das Spiel anhalten.

#### Scenario: Springen
- **WHEN** ein Eintrag angetippt wird
- **THEN** schließt sich die Liste und dieses Puzzle erscheint

### Requirement: Häkchen bleiben
Gelöste Puzzles MUST auf dem Gerät gespeichert bleiben. Ein Häkchen MUST NOT verfallen, solange das Puzzle gleich funktioniert, und MUST verfallen, wenn es sich funktional geändert hat. Ohne Speicher MUST der Modus trotzdem laufen.

#### Scenario: Neu geladen
- **WHEN** die Seite nach dem Lösen neu geladen wird
- **THEN** ist das Häkchen noch da

#### Scenario: Puzzle geändert
- **WHEN** eine neue Fassung andere Schritte für ein Puzzle hat
- **THEN** ist nur dieses Häkchen weg

#### Scenario: Neue Bilder
- **WHEN** eine neue Fassung nur Aussehen, Texte oder Orte ändert
- **THEN** bleiben alle Häkchen
