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
Kein Minispiel und keine Aktion mit eigenem Ziel MUST in dieser Übersicht fehlen: Zahnprobleme, jedes Minispiel unter der Lupe, Hindernisse im Mund, Lampen, Lätzchen, Zahnspiegel, Begrüßungen, Überraschungen, Frisörwünsche, Bauchbeschwerden, alle Fälle der übrigen Berufe, das Rennen, die Rettungsfahrten und die Schlussspiele. Jedes Puzzle MUST für sich allein lösbar sein und nur diese Aufgabe stellen.

#### Scenario: Neue Aufgabe
- **WHEN** ein Beruf eine Aufgabe dazubekommt
- **THEN** erscheint sie auch hier, sonst schlägt ein Test fehl

#### Scenario: Minispiel öffnen
- **WHEN** ein Minispiel in der Liste angetippt wird
- **THEN** öffnet es sich sofort unter der Lupe, ohne die Schritte davor

#### Scenario: Überraschung endet von allein
- **WHEN** die Keime in der Übung entkommen
- **THEN** kommen sie wieder, bis sie gefangen sind

#### Scenario: Rettungsfahrt missglückt
- **WHEN** der Patient in der Übung zum Engel wird
- **THEN** gilt das Puzzle nicht als gelöst, und die Fahrt kann neu beginnen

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

### Requirement: Link
Eine Adresse mit `?puzzle=` und der festen Kennung MUST dieses Puzzle ohne Umweg öffnen. Eine unbekannte Kennung MUST zum Startbild führen. „Hauptmenü“ MUST auch von dort zum Startbild führen.

#### Scenario: Ass Zero verlinkt
- **WHEN** die Adresse mit `?puzzle=race/race` geöffnet wird
- **THEN** beginnt „Ass Zero“, und die Leiste zeigt seinen Namen

#### Scenario: Unbekannte Kennung
- **WHEN** es die Kennung nicht gibt
- **THEN** erscheint das Startbild

#### Scenario: Weiterblättern nach einem Link
- **WHEN** nach dem Öffnen über einen Link weitergeblättert und neu geladen wird
- **THEN** erscheint das zuletzt gezeigte Puzzle, und die Adresse passt dazu

### Requirement: Ass Zero mit Vorbereitung
Neben dem reinen Rennen MUST es einen Eintrag geben, der ohne Bauchbeschwerden mit dem Auseinanderziehen der Backen beginnt. Danach MUST Gleitgel, Licht und das Rennen folgen. Als gelöst gilt er erst nach dem Rennen.

#### Scenario: Öffnen
- **WHEN** `?puzzle=race/prep` geöffnet wird
- **THEN** ist das Auseinanderziehen der Backen der erste Schritt

#### Scenario: Vorbereitet
- **WHEN** das Licht an ist
- **THEN** beginnt „Ass Zero“ mit demselben Patienten

### Requirement: Links zum Teilen
Am Ende der Liste MUST ein aufklappbarer Abschnitt die Adresse des Startbilds und jedes Puzzles zeigen, jeweils mit einem Knopf zum Teilen. Er MUST das Teilen-Menü des Geräts öffnen oder, wenn es keines gibt, den Link kopieren und das anzeigen. Die Adressen MUST NOT andere Zusätze der eigenen Adresse enthalten.

#### Scenario: Ohne Teilen-Menü
- **WHEN** „Teilen“ angetippt wird und das Gerät kein Teilen-Menü hat
- **THEN** ist der Link kopiert, und der Knopf sagt „Kopiert!“

#### Scenario: Abgebrochen
- **WHEN** das Teilen-Menü geschlossen wird, ohne zu teilen
- **THEN** wird nichts kopiert
