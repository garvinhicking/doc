# Spec Delta

## MODIFIED Requirements

### Requirement: Feierabend
An der Praxis-Wand MUST sich die Runde beenden lassen. Das Spiel MUST vorher nachfragen und dabei warnen, wenn Fotos verschwinden. Laufendes Speichern MUST vorher fertig werden.

#### Scenario: Aus Versehen
- **WHEN** Feierabend einmal angetippt wird
- **THEN** fragt der Knopf nach und die Runde läuft weiter

#### Scenario: Doppelt getippt
- **WHEN** direkt nach der Nachfrage noch einmal getippt wird
- **THEN** läuft die Runde weiter

#### Scenario: Beenden
- **WHEN** die Nachfrage angetippt wird
- **THEN** erscheint das Startbild für eine neue Runde

#### Scenario: Fotos behalten
- **WHEN** „Fotos behalten“ eingeschaltet ist und Feierabend angetippt wird
- **THEN** fragt der Knopf nach, ohne vor Fotoverlust zu warnen
