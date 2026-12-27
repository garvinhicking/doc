## ADDED Requirements

### Requirement: Problem beim Namen nennen
Die Anleitung SHALL das gerade zu behandelnde Problem in kindgerechten Worten nennen, zusammen mit dem nächsten Werkzeug.

#### Scenario: Nächster Schritt
- **WHEN** der nächste Schritt an einem kranken Zahn ansteht
- **THEN** nennt die Anleitung Problem und Werkzeug

### Requirement: Kurze Wege
Ist noch kein Problem begonnen, SHALL die Hilfe zuerst eines vorschlagen, das mit dem offenen Tablett beginnt.

#### Scenario: Passendes Tablett offen
- **WHEN** das offene Tablett das erste Werkzeug für ein Problem enthält
- **THEN** schlägt die Hilfe dieses Problem vor, statt zum Blättern aufzufordern
