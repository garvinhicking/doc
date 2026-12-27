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
Eine Anzeige MUST die Zahl der noch zu behandelnden Zähne nennen. Zähler, Hilfe, Ton und Vollbild SHALL klein nebeneinander in der oberen Ecke stehen; solange dort Lampen hängen, darunter.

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

### Requirement: Problem beim Namen nennen
Die Anleitung SHALL bei „Leicht“ das gerade zu behandelnde Problem in kindgerechten Worten nennen, zusammen mit dem nächsten Werkzeug. Bei „Knifflig“ nennt sie beides nach dem Antippen der Hilfe.

#### Scenario: Nächster Schritt
- **WHEN** bei „Leicht“ der nächste Schritt an einem kranken Zahn ansteht
- **THEN** nennt die Anleitung Problem und Werkzeug

#### Scenario: Hilfe bei Knifflig
- **WHEN** bei „Knifflig“ die Hilfe angetippt wird
- **THEN** nennt die Anleitung Problem und Werkzeug, solange sie blinkt

### Requirement: Kurze Wege
Ist noch kein Problem begonnen, SHALL die Hilfe zuerst eines vorschlagen, das mit dem offenen Tablett beginnt.

#### Scenario: Passendes Tablett offen
- **WHEN** das offene Tablett das erste Werkzeug für ein Problem enthält
- **THEN** schlägt die Hilfe dieses Problem vor, statt zum Blättern aufzufordern

### Requirement: Hilfe hat Vorrang
Wird Hilfe angefordert, MUST der Text sofort den nächsten Schritt nennen, auch wenn gerade ein Zahnfakt zu lesen ist.

#### Scenario: Fakt steht noch da
- **WHEN** direkt nach einer Heilung das Fragezeichen angetippt wird
- **THEN** ersetzt die Anleitung den Zahnfakt
