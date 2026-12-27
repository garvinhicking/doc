# tools Specification

## Purpose

Beschreibt das Tablett am unteren Rand und wie Werkzeuge mit der Hand aufgenommen, geführt und zurückgelegt werden.

## Requirements

### Requirement: Werkzeugtablett
Am unteren Rand MUST genau ein Tablett mit fünf bis sieben Werkzeugen liegen. Es gibt vier Tabletts nach Aufgabe: Bohren, Putzen, Ziehen und Schönmachen. Häufig gebrauchte Werkzeuge SHALL auf mehreren Tabletts liegen dürfen.

#### Scenario: Anzahl
- **WHEN** die Behandlung läuft
- **THEN** liegen alle Werkzeuge des sichtbaren Tabletts außer dem benutzten darauf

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

### Requirement: Vollständiger Werkzeugsatz
Die Tabletts MUST zusammen 24 Werkzeuge enthalten. Jedes hat ein eigenes Bild, eine eigene Bewegung und ein eigenes Geräusch.

#### Scenario: Bohren
- **WHEN** das Tablett Bohren sichtbar ist
- **THEN** liegen dort Bohrer, Spülbrause, Trockner, Füllung, Dichtung und Sabbersauger

#### Scenario: Putzen
- **WHEN** das Tablett Putzen sichtbar ist
- **THEN** liegen dort Zahncreme, Bürste, Spülbrause, Zahnseide, Zieher, Kratzer und Zungenreiniger

#### Scenario: Ziehen
- **WHEN** das Tablett Ziehen sichtbar ist
- **THEN** liegen dort Röntgengerät, Spritze, Weitungszange, Zahnzange, Ersatzzahn und Spülwasser

#### Scenario: Schön machen
- **WHEN** das Tablett Schön machen sichtbar ist
- **THEN** liegen dort Kleber, Krone, Brücke, Zahnspange, Mundcreme und Rasierer

### Requirement: Tablettwechsel
Pfeile an beiden Enden des Tabletts MUST zum vorigen und nächsten Tablett blättern, nach dem letzten folgt das erste. Der Name des Tabletts SHALL während der Behandlung sichtbar sein. Ein aktives Werkzeug MUST beim Blättern in der Hand bleiben.

#### Scenario: Weiterblättern
- **WHEN** viermal vorwärts geblättert wird
- **THEN** liegt wieder das erste Tablett da und das aktive Werkzeug ist unverändert

#### Scenario: Fremdes Werkzeug ablegen
- **WHEN** das aktive Werkzeug nicht auf dem sichtbaren Tablett liegt
- **THEN** wird das Namensschild zur Ablage, und kurzes Antippen legt das Werkzeug zurück

#### Scenario: Finger liegt auf dem Schild
- **WHEN** der Finger beim Arbeiten an Zunge oder Lippen auf dem Schild liegt
- **THEN** bleibt das Werkzeug in der Hand

#### Scenario: Neuer Patient
- **WHEN** ein neuer Patient kommt
- **THEN** liegt das erste Tablett bereit

### Requirement: Hilfe findet das Tablett
Liegt das nötige Werkzeug auf einem anderen Tablett, MUST die Hilfe zuerst auf den kürzeren Weg dorthin zeigen und nach dem Blättern von selbst auf das Werkzeug.

#### Scenario: Werkzeug nicht sichtbar
- **WHEN** Hilfe angefordert wird und das nötige Werkzeug nicht auf dem sichtbaren Tablett liegt
- **THEN** zeigt sie auf einen Pfeil und nach dem Blättern auf Zahn und Werkzeug
