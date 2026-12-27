# help-and-progress Specification

## Purpose

Zeigt Kindern jederzeit, wie weit sie sind und was als Nächstes zu tun ist.

## Requirements

### Requirement: Prozentanzeige
Während ein Schritt Zeit am Zahn braucht, MUST der Fortschritt in Prozent am Zahn angezeigt werden.

#### Scenario: Fortschritt
- **WHEN** das richtige Werkzeug am Zahn arbeitet
- **THEN** steigt die Anzeige stetig von 0 auf 100 Prozent

### Requirement: Zähler
Eine Anzeige MUST die Zahl der noch zu behandelnden Zähne nennen.

#### Scenario: Zahn fertig
- **WHEN** ein Zahn geheilt ist
- **THEN** sinkt die Zahl um eins

### Requirement: Hilfe-Knopf
Ein Fragezeichen-Knopf MUST den nächsten sinnvollen Schritt zeigen: das Ziel und, wenn nötig, das Werkzeug oder die Anweisung blinken einige Sekunden lang.

#### Scenario: Falsches Werkzeug in der Hand
- **WHEN** Hilfe angetippt wird und ein anderes Werkzeug gebraucht wird
- **THEN** blinken der Zahn und das passende Werkzeug

#### Scenario: Mund zu
- **WHEN** Hilfe bei geschlossenem Mund angetippt wird
- **THEN** blinkt die Anweisung "Aaah machen"

#### Scenario: Lampen
- **WHEN** Hilfe in der Lampenphase angetippt wird
- **THEN** blinkt eine Lampe, die noch aus oder nicht ausgerichtet ist
