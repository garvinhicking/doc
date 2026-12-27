## MODIFIED Requirements

### Requirement: Werkzeugtablett
Am unteren Rand MUST genau ein Tablett mit fünf bis sieben Werkzeugen liegen. Es gibt vier Tabletts nach Aufgabe: Bohren, Putzen, Ziehen und Schönmachen. Häufig gebrauchte Werkzeuge SHALL auf mehreren Tabletts liegen dürfen.

#### Scenario: Anzahl
- **WHEN** die Behandlung läuft
- **THEN** liegen alle Werkzeuge des sichtbaren Tabletts außer dem benutzten darauf

## ADDED Requirements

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
- **THEN** wird das Namensschild zur Ablage, und Antippen legt das Werkzeug zurück

#### Scenario: Neuer Patient
- **WHEN** ein neuer Patient kommt
- **THEN** liegt das erste Tablett bereit

### Requirement: Hilfe findet das Tablett
Liegt das nötige Werkzeug auf einem anderen Tablett, MUST die Hilfe zuerst auf den kürzeren Weg dorthin zeigen und nach dem Blättern von selbst auf das Werkzeug.

#### Scenario: Werkzeug nicht sichtbar
- **WHEN** Hilfe angefordert wird und das nötige Werkzeug nicht auf dem sichtbaren Tablett liegt
- **THEN** zeigt sie auf einen Pfeil und nach dem Blättern auf Zahn und Werkzeug
