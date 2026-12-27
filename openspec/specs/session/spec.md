# session Specification

## Purpose

Kinder sollen allein oder zu zweit lokal abwechseln können.

## Requirements

### Requirement: Start
Die Startansicht MUSS (SHALL) ein oder zwei Spieler und drei Schwierigkeitsgrade anbieten, leicht als Standard.

#### Scenario: Start im Spiel
- **WHEN** zwei spielen
- **THEN** werden beide Namen vor dem Wartezimmer erfasst

### Requirement: Wartezimmer
Das Wartezimmer MUSS (SHALL) drei zufällige Patienten zur Wahl zeigen.

#### Scenario: Wartezimmer im Spiel
- **WHEN** ein Kind auswählt
- **THEN** beginnt genau dieser Fall mit zufälligem stufenabhängigem Umfang ohne Zeitlimit

### Requirement: Praxiswand
Jeder Erfolg MUSS (SHALL) ein Polaroid mit Spielerfarbe für diese Sitzung hinterlassen.

#### Scenario: Praxiswand im Spiel
- **WHEN** der nächste Patient ansteht
- **THEN** erscheint der nächste Name im Wechsel ohne Punkte und die Wand bleibt einsehbar
