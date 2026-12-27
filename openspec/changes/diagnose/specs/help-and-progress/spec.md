# Spec Delta

## MODIFIED Requirements

### Requirement: Problem beim Namen nennen
Die Anleitung SHALL bei „Leicht“ das gerade zu behandelnde Problem in kindgerechten Worten nennen, zusammen mit dem nächsten Werkzeug. Bei „Knifflig“ nennt sie beides nach dem Antippen der Hilfe.

#### Scenario: Nächster Schritt
- **WHEN** bei „Leicht“ der nächste Schritt an einem kranken Zahn ansteht
- **THEN** nennt die Anleitung Problem und Werkzeug

#### Scenario: Hilfe bei Knifflig
- **WHEN** bei „Knifflig“ die Hilfe angetippt wird
- **THEN** nennt die Anleitung Problem und Werkzeug, solange sie blinkt
