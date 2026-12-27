# Spec Delta

## Purpose

Lässt Kinder das Spiel an ihre Hände anpassen, damit sie beim Arbeiten alles sehen.

## ADDED Requirements

### Requirement: Optionen öffnen
Startbild und Spiel MUST einen Knopf für die Optionen haben. Solange sie im Spiel offen sind, SHALL das Spiel anhalten. Die Auswahl MUST nach einem Neuladen erhalten bleiben; ohne Speicher gilt sie bis dahin.

#### Scenario: Mitten im Spiel
- **WHEN** die Optionen während der Behandlung geöffnet und geschlossen werden
- **THEN** geht es an derselben Stelle weiter, und die Auswahl gilt sofort

### Requirement: Handversatz
Die Optionen MUST die Wahl zwischen Automatisch, Links, Rechts, Oben und Unten bieten. Bei einer Richtung MUST die Spitze des Instruments bei Berührung etwa einen Finger breit in dieser Richtung neben dem Finger arbeiten, auch unter der Lupe. Alle Zähne MUST erreichbar bleiben.

#### Scenario: Links
- **WHEN** „Links“ gewählt ist und ein Finger rechts neben einem Zahn aufliegt
- **THEN** arbeitet das Instrument an diesem Zahn und nichts davon liegt unter dem Finger

#### Scenario: Automatisch
- **WHEN** nichts gewählt wurde
- **THEN** arbeitet die Spitze wie bisher knapp über dem Finger

#### Scenario: Maus
- **WHEN** mit der Maus gespielt wird
- **THEN** bleibt die Spitze am Mauszeiger
