# Spec Delta

## MODIFIED Requirements

### Requirement: Start mit Vollbild
Die Anwendung SHALL einen Startbildschirm zeigen und beim Antippen von Start das Spiel beginnen und den Vollbildmodus anfordern, sofern er in den Optionen nicht abgeschaltet ist.

#### Scenario: Vollbild verfügbar
- **WHEN** Start angetippt wird und der Browser Vollbild erlaubt
- **THEN** beginnt das Spiel im Vollbild

#### Scenario: Vollbild nicht verfügbar
- **WHEN** der Browser Vollbild ablehnt oder nicht unterstützt
- **THEN** beginnt das Spiel trotzdem im normalen Fenster

#### Scenario: Vollbild abgeschaltet
- **WHEN** Vollbild in den Optionen aus ist und Start angetippt wird
- **THEN** beginnt das Spiel im normalen Fenster

### Requirement: Zurück ins Vollbild
Die Optionen MUST einen Schalter für das Vollbild haben, der zeigt, ob es aktiv ist. Kann der Browser kein Vollbild, SHALL dort stattdessen der Weg über den Home-Bildschirm stehen.

#### Scenario: Versehentlich verlassen
- **WHEN** das Vollbild während des Spiels endet und der Browser Vollbild unterstützt
- **THEN** stellt der Schalter in den Optionen es wieder her
