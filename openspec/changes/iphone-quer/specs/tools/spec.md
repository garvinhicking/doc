# Spec Delta

## ADDED Requirements

### Requirement: Dauerwerkzeuge
Keimlupe, Sabbersauger, Spülbrause und Trockner MUST während der Behandlung neben dem Gesicht immer greifbar sein, unabhängig vom sichtbaren Tablett. Sie lassen sich wie Tablettwerkzeuge aufnehmen und zurücklegen.

#### Scenario: Blättern
- **WHEN** ein anderes Tablett erscheint
- **THEN** bleiben die Dauerwerkzeuge an ihrem Platz und lassen sich nehmen, ohne dass das Tablett wechselt

## MODIFIED Requirements

### Requirement: Werkzeugtablett
Am unteren Rand MUST genau ein Tablett mit fünf bis sieben Werkzeugen liegen. Es gibt vier Tabletts nach Aufgabe: Bohren, Putzen, Ziehen und Schönmachen. Mehrfach gebrauchte Werkzeuge SHALL auf mehreren Tabletts liegen dürfen.

#### Scenario: Anzahl
- **WHEN** die Behandlung läuft
- **THEN** liegen alle Werkzeuge des sichtbaren Tabletts außer dem benutzten darauf

### Requirement: Vollständiger Werkzeugsatz
Tabletts und Dauerwerkzeuge MUST zusammen 25 Werkzeuge enthalten. Jedes hat ein eigenes Bild, eine eigene Bewegung und ein eigenes Geräusch.

#### Scenario: Bohren
- **WHEN** das Tablett Bohren sichtbar ist
- **THEN** liegen dort Röntgengerät, Spritze, Bohrer, Füllung und Dichtung

#### Scenario: Putzen
- **WHEN** das Tablett Putzen sichtbar ist
- **THEN** liegen dort Zahncreme, Bürste, Zahnseide, Zieher, Kratzer und Zungenreiniger

#### Scenario: Ziehen
- **WHEN** das Tablett Ziehen sichtbar ist
- **THEN** liegen dort Spritze, Weitungszange, Zahnzange, Ersatzzahn und Spülwasser

#### Scenario: Schön machen
- **WHEN** das Tablett Schön machen sichtbar ist
- **THEN** liegen dort Kleber, Krone, Brücke, Zahnspange, Mundcreme und Rasierer
