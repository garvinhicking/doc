# tools Specification

## Purpose

Beschreibt das Tablett am unteren Rand und wie Werkzeuge mit der Hand aufgenommen, geführt und zurückgelegt werden.

## Requirements

### Requirement: Werkzeugtablett
Am unteren Rand MUST ein Tablett mit fünf bis sieben Werkzeugen liegen. Für den Durchstich sind das Bohrer, Spülbrause, Trockner, Füllung, Sabbersauger und Bürste.

#### Scenario: Anzahl
- **WHEN** die Behandlung läuft
- **THEN** liegen alle Werkzeuge außer dem benutzten auf dem Tablett

### Requirement: Aufnehmen und Zurücklegen
Antippen MUST ein Werkzeug aktivieren und einen leeren Platz hinterlassen. Antippen des leeren Platzes MUST es zurücklegen. Es ist höchstens ein Werkzeug aktiv.

#### Scenario: Wechseln
- **WHEN** ein anderes Werkzeug angetippt wird, während eines aktiv ist
- **THEN** wird das erste zurückgelegt und das zweite aktiv

#### Scenario: Direkt ziehen
- **WHEN** ein Werkzeug vom Tablett direkt zum Mund gezogen wird
- **THEN** ist es aktiv und arbeitet dort ohne weiteres Antippen

### Requirement: Hand führt das Werkzeug
Das aktive Werkzeug MUST an einer Hand der Berührung folgen und arbeiten, solange gedrückt wird. Die Werkzeugspitze SHALL bei Touch oberhalb des Fingers liegen, damit der Zahn sichtbar bleibt.

#### Scenario: Schnelles Ziehen
- **WHEN** zwischen zwei Bildern mehrere Berührungspunkte eintreffen
- **THEN** werden alle Punkte in ihrer Reihenfolge verarbeitet

#### Scenario: Zweiter Finger
- **WHEN** ein Finger ein Werkzeug führt und ein zweiter eine Anweisung antippt
- **THEN** wird die Anweisung ausgeführt

#### Scenario: Loslassen
- **WHEN** der Finger abhebt
- **THEN** hört das Werkzeug auf zu arbeiten und bleibt aktiv
