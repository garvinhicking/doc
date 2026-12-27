# difficulty Specification

## Purpose

Kinder von sieben bis zwölf Jahren können selbst wählen, wie viel das Spiel ihnen beim Finden der Werkzeuge abnimmt.

## Requirements

### Requirement: Auswahl auf dem Startbild
Das Startbild MUST „Leicht“ und „Knifflig“ anbieten, mit einer kurzen Erklärung. „Leicht“ ist vorgewählt. Die Wahl gilt für die ganze Runde, auch zu zweit.

#### Scenario: Knifflig wählen
- **WHEN** „Knifflig“ angetippt und das Spiel gestartet wird
- **THEN** läuft die Runde knifflig

### Requirement: Tablett kommt von selbst
Bei „Leicht“ MUST nach einem fertigen Schritt und zu Beginn der Behandlung das Tablett mit dem nächsten nötigen Werkzeug von selbst erscheinen, sobald kein Werkzeug gedrückt wird. Wer selbst blättert, MUST NOT zurückgeholt werden.

#### Scenario: Schritt fertig
- **WHEN** ein Schritt fertig ist, das nächste Werkzeug woanders liegt und der Finger abhebt
- **THEN** erscheint das passende Tablett

#### Scenario: Selbst blättern
- **WHEN** ein Kind danach selbst weiterblättert
- **THEN** bleibt das gewählte Tablett liegen

### Requirement: Selbst suchen
Bei „Knifflig“ MUST das Tablett nur durch Blättern oder durch einen neuen Patienten wechseln.

#### Scenario: Schritt fertig bei Knifflig
- **WHEN** ein Schritt fertig ist
- **THEN** bleibt das Tablett liegen
