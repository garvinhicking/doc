## MODIFIED Requirements

### Requirement: Vollständiger Werkzeugsatz
Tabletts und Dauerwerkzeuge MUST zusammen 27 Werkzeuge enthalten. Jedes hat ein eigenes Bild und ein eigenes Geräusch, und jedes in der Hand geführte eine eigene Bewegung.

#### Scenario: Bohren
- **WHEN** das Tablett Bohren sichtbar ist
- **THEN** liegen dort Röntgengerät, Spritze, Bohrer, Füllung und Dichtung

#### Scenario: Putzen
- **WHEN** das Tablett Putzen sichtbar ist
- **THEN** liegen dort Zahncreme, Bürste, Zahnseide, Zieher, Kratzer und Zungenreiniger

#### Scenario: Ziehen
- **WHEN** das Tablett Ziehen sichtbar ist
- **THEN** liegen dort Spritze, Weitungszange, Zahnzange, Ersatzzahn, Spülwasser und Bleaching-Lampe

#### Scenario: Schön machen
- **WHEN** das Tablett Schön machen sichtbar ist
- **THEN** liegen dort Kleber, Krone, Brücke, Zahnspange, Mundcreme und Rasierer

### Requirement: Dauerwerkzeuge
Zahnspiegel, Keimlupe, Schlürfi, Spülbrause und Trockner MUST während der Behandlung neben dem Gesicht immer greifbar sein, unabhängig vom sichtbaren Tablett. Alle außer dem Zahnspiegel lassen sich wie Tablettwerkzeuge aufnehmen und zurücklegen.

#### Scenario: Blättern
- **WHEN** ein anderes Tablett erscheint
- **THEN** bleiben die Dauerwerkzeuge an ihrem Platz und lassen sich nehmen, ohne dass das Tablett wechselt

#### Scenario: Stromausfall
- **WHEN** während der Behandlung eine Lampe ausgeht
- **THEN** bleiben die Dauerwerkzeuge greifbar, nur der Zahnspiegel fehlt, bis es wieder hell ist
