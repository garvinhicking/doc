# collection Specification

## Purpose

Zeigt Kindern, was sie schon entdeckt und geheilt haben und was noch auf sie wartet.

## Requirements

### Requirement: Heft auf dem Startbild
Das Startbild MUST ein Sammelheft anbieten, das alle Spaßfiguren und alle Probleme enthält und nennt, wie viele davon entdeckt sind.

#### Scenario: Noch nichts entdeckt
- **WHEN** das Heft vor dem ersten Patienten geöffnet wird
- **THEN** sind alle Figuren als Schatten und alle Probleme als Fragezeichen zu sehen

### Requirement: Entdecken
Ist ein Patient geheilt, MUST das Heft seine Figur und jedes geheilte Problem zählen. Kommt etwas zum ersten Mal vor, SHALL das Spiel es beim Foto sagen.

#### Scenario: Neue Figur
- **WHEN** zum ersten Mal ein Pirat geheilt wurde
- **THEN** sagt das Spiel, dass er neu im Sammelheft ist, und das Heft zeigt sein Bild

#### Scenario: Nach dem Neuladen
- **WHEN** das Spiel neu geladen wird
- **THEN** ist alles Entdeckte noch im Heft

### Requirement: Einträge ansehen
Entdeckte Einträge MUST Namen, Bild und Anzahl zeigen, bei Feinarbeit auch die besten Sterne. Antippen eines Problems SHALL Wissenswertes dazu zeigen.

#### Scenario: Antippen
- **WHEN** ein entdecktes Problem angetippt wird
- **THEN** erscheint ein kurzer, wahrer Fakt, beim nächsten Antippen ein zweiter

### Requirement: Nur auf dem Gerät
Das Heft MUST NOT Namen oder andere Angaben über Kinder speichern. Es MUST sich nach einer Nachfrage leeren lassen. Ohne Speicher MUST das Spiel normal laufen.

#### Scenario: Speicher gesperrt
- **WHEN** der Browser das Speichern verweigert
- **THEN** gibt es keinen Absturz und das Heft zählt nur bis zum Neuladen
