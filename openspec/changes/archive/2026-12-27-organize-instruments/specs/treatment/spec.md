## ADDED Requirements

### Requirement: Werkzeugfächer
Pro Tablett DÜRFEN (SHALL) höchstens sechs verschiedene Geräte liegen.

#### Scenario: Werkzeugfächer im Spiel
- **WHEN** zwischen verfügbaren Fächern gewechselt wird
- **THEN** sind die Werkzeuge neu gruppiert und die aktive Hand ist wieder frei

### Requirement: Werkzeughilfe
Die Hilfe MUSS (SHALL) das richtige Fach öffnen.

#### Scenario: Werkzeughilfe im Spiel
- **WHEN** ein Kind ein anderes Fach nutzt und Hilfe antippt
- **THEN** blinken Ziel und Werkzeug zusammen und Fortschritt bleibt erhalten

