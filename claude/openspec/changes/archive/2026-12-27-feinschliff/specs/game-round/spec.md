# Spec Delta

## ADDED Requirements

### Requirement: Feierabend
An der Praxis-Wand MUST sich die Runde beenden lassen. Weil dabei alle Fotos verschwinden, MUST das Spiel vorher nachfragen.

#### Scenario: Aus Versehen
- **WHEN** Feierabend einmal angetippt wird
- **THEN** fragt der Knopf nach und die Runde läuft weiter

#### Scenario: Doppelt getippt
- **WHEN** direkt nach der Nachfrage noch einmal getippt wird
- **THEN** läuft die Runde weiter

#### Scenario: Beenden
- **WHEN** die Nachfrage angetippt wird
- **THEN** erscheint das Startbild für eine neue Runde
