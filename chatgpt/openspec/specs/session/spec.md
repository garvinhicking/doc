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

### Requirement: Tierbesuch
Löwe, Hund, Katze, Faultier und Erdmännchen MÜSSEN (SHALL) als zufällige Gäste erscheinen.

#### Scenario: Tierbesuch im Spiel
- **WHEN** ein Kind ein Tier auswählt
- **THEN** bleiben Fell, Gesicht und Name bis zur Praxiswand erhalten

### Requirement: Tierspiel
Die Gasttiere MÜSSEN (SHALL) individuelle Reaktionen zeigen.

#### Scenario: Tierspiel im Spiel
- **WHEN** ein Gast behandelt wird
- **THEN** brüllt der Löwe und lässt Lampen wackeln, der Hund hechelt bis Zunge rein, die Katze schnurrt beim Beruhigen und trägt eine Gräte, das Faultier döst und das Erdmännchen schnüffelt am Werkzeug
