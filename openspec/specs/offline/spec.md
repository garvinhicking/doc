# offline Specification

## Purpose

Macht das Spiel zu einem Symbol auf dem Gerät, das auch ohne Internet startet.

## Requirements

### Requirement: Start ohne Netz
Wurde das Spiel einmal über HTTPS oder `localhost` geladen, MUST es danach ohne Internet starten und vollständig spielbar sein. Eine neue Fassung SHALL beim nächsten Start mit Netz erscheinen.

#### Scenario: Kein Netz
- **WHEN** das Gerät offline ist und das Spiel neu geladen wird
- **THEN** startet es mit Schriften und Grafik

#### Scenario: Schlechtes Netz
- **WHEN** der Server nicht binnen drei Sekunden oder mit einem Fehler antwortet
- **THEN** startet das gespeicherte Spiel

#### Scenario: Unsichere Adresse
- **WHEN** das Spiel über eine einfache HTTP-Adresse im Heimnetz läuft
- **THEN** funktioniert es wie bisher, nur nicht offline

### Requirement: Auf dem Startbildschirm
Das Spiel MUST sich mit eigenem Symbol und Namen zum Startbildschirm hinzufügen lassen und dort im Querformat ohne Browserleiste starten, soweit das Gerät es erlaubt.

#### Scenario: Hinzugefügt
- **WHEN** das Spiel vom Startbildschirm geöffnet wird
- **THEN** erscheint es ohne Adressleiste
