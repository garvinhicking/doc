# trauma-care Specification

## Purpose

Beschreibt Unfälle, Verletzungen, Werkzeuge und den Notfall des Unfallchirurgen samt fachlicher Leitplanken.

## Requirements

### Requirement: Unfälle
Jeder Patient MUST einen lustigen Unfallhergang nennen. Es SHALL mindestens diese Verletzungen geben: Knochenbruch, Schnittwunde, Kaktusstacheln, Verbrennung, Muskelriss, Beule, ausgekugelte Schulter, Finger in der Flasche. Dazu SHALL es Blutabnehmen und Reflexprüfung geben. Darstellungen MUST NOT Blut oder offene Wunden zeigen.

#### Scenario: Neuer Patient
- **WHEN** ein Patient hereinkommt
- **THEN** erzählt er, was passiert ist, und die verletzten Stellen sind zu sehen

### Requirement: Knochenbruch
Ein Bruch MUST geröntgt, wie ein Puzzle eingerichtet, eingegipst, bemalt und am Ende aufgesägt werden.

#### Scenario: Bruchstück einpassen
- **WHEN** ein Bruchstück in die Nähe seines Platzes gezogen wird
- **THEN** rastet es ein

### Requirement: Fachlich richtig
Verbrennungen MUST mit Wasser gekühlt und sauber abgedeckt werden, nie mit Eis oder Salbe. Scherben MUST vor dem Säubern gezogen werden. Muskelverletzungen SHALL gekühlt, gestützt und hochgelagert werden. Bei der Wiederbelebung MUST zuerst angesprochen und die Atmung geprüft, dann die 112 gerufen, dann 30 Mal gedrückt und 2 Mal beatmet werden. Der Zieltakt SHALL zwischen 100 und 120 pro Minute liegen.

#### Scenario: Eis auf die Verbrennung
- **WHEN** Eis auf eine Verbrennung gelegt wird
- **THEN** hilft es nicht, und der Zettel erklärt, warum Wasser besser ist

### Requirement: Notfall
Der Notfall MUST in zwei Formen vorkommen: als Einlieferung mit Blaulicht und selten als theatralisches Umkippen mitten in der Behandlung. Die Wiederbelebung MUST immer gelingen, auch im falschen Takt. Danach SHALL der Patient aufspringen und tanzen. Es MUST NOT jemand sterben oder Schmerzen zeigen.

#### Scenario: Falscher Takt
- **WHEN** 30 Mal ohne jeden Takt gedrückt und danach beatmet wird
- **THEN** wacht der Patient trotzdem auf

#### Scenario: Richtiger Takt
- **WHEN** im Takt der Musik gedrückt wird
- **THEN** leuchtet das Herz bei jedem Druck
