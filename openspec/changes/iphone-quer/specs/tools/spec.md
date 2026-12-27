# Spec Delta

## ADDED Requirements

### Requirement: Dauerwerkzeuge
Keimlupe, Sabbersauger, Spülbrause und Trockner MUST während der Behandlung neben dem Gesicht immer greifbar sein, unabhängig vom sichtbaren Tablett. Sie lassen sich wie Tablettwerkzeuge aufnehmen und zurücklegen.

#### Scenario: Blättern
- **WHEN** ein anderes Tablett erscheint
- **THEN** bleiben die Dauerwerkzeuge an ihrem Platz und lassen sich nehmen, ohne dass das Tablett wechselt

#### Scenario: Stromausfall
- **WHEN** während der Behandlung eine Lampe ausgeht
- **THEN** bleiben die Dauerwerkzeuge greifbar

### Requirement: Werkzeugregal auf Handys
Auf Handys im Querformat MUST statt des Tabletts am unteren Rand ein Regal am rechten Rand stehen, das alle vier Tabletts untereinander zeigt und senkrecht scrollt. Antippen oder seitliches Herausziehen SHALL ein Werkzeug nehmen, senkrechtes Wischen MUST NOT eines nehmen. Bei „Leicht“ fährt das Regal selbst zum passenden Abschnitt.

#### Scenario: Scrollen
- **WHEN** ein Finger auf einem Werkzeug senkrecht wischt
- **THEN** bewegt sich das Regal und kein Werkzeug wird genommen

#### Scenario: Herausziehen
- **WHEN** ein Finger ein Werkzeug zur Seite aus dem Regal zieht
- **THEN** liegt es in der Hand und kann in derselben Bewegung benutzt werden

#### Scenario: Ablegen
- **WHEN** der Platz des benutzten Werkzeugs aus dem Bild gescrollt ist
- **THEN** erscheint unten im Regal ein Feld, das es zurücklegt

## MODIFIED Requirements

### Requirement: Werkzeugtablett
Auf Tablets MUST am unteren Rand genau ein Tablett mit fünf bis sieben Werkzeugen liegen. Es gibt vier Tabletts nach Aufgabe: Bohren, Putzen, Ziehen und Schönmachen. Mehrfach gebrauchte Werkzeuge SHALL auf mehreren Tabletts liegen dürfen.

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
