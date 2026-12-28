## ADDED Requirements

### Requirement: Build Metadata
Der Startscreen MUSS (SHALL) Buildnummer und Builddatum unten rechts anzeigen.

#### Scenario: Lokaler Build
- **WHEN** der Build ohne Metadaten-Umgebungsvariablen erstellt wird
- **THEN** zeigt der Startscreen eine nichtleere Buildnummer und ein ISO-Datum

### Requirement: Movable Panels
Spielpanels MUSS (SHALL) einen kleinen Drag-Handle am oberen Rand besitzen.

#### Scenario: Panel verschieben
- **WHEN** das Kind den Handle eines Panels per Pointer oder Touch zieht
- **THEN** folgt das gesamte Panel der Geste, ohne eine Zahn- oder Werkzeugaktion auszulösen

#### Scenario: Aktionsgruppe
- **WHEN** das Handle der linken Aktionsgruppe gezogen wird
- **THEN** bewegt sich die gesamte Gruppe gemeinsam
