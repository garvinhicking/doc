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

### Requirement: Anzeige auf dem Startbild
Das Startbild MUST zeigen, ob das Spiel ohne Internet bereit ist: beim Speichern den Fortschritt, danach „Bereit für offline“, sonst dass es Internet braucht. „Bereit“ MUST erst erscheinen, wenn alle Dateien gespeichert sind. Die Anzeige MUST keinen Knopf verdecken und das Spielen nicht aufhalten.

#### Scenario: Erster Besuch
- **WHEN** das Spiel zum ersten Mal über HTTPS geladen wird
- **THEN** erscheint der Fortschritt und nach der letzten Datei „Bereit für offline“

#### Scenario: Unsichere Adresse
- **WHEN** der Browser das Speichern nicht erlaubt
- **THEN** steht dort, dass das Spiel nur mit Internet läuft, und die Änderungsliste nennt den Grund

### Requirement: Fehlendes nachladen
Fehlen gespeicherte Dateien, MUST das Spiel sie beim nächsten Start mit Netz nachladen. Eine abgebrochene Einrichtung MUST vorhandene Dateien weiterverwenden.

#### Scenario: Datei fehlt
- **WHEN** eine Datei aus dem Speicher verschwunden ist und das Spiel mit Netz startet
- **THEN** wird nur diese Datei geladen, und danach erscheint „Bereit für offline“

### Requirement: Dauerhaft behalten
Nach dem Speichern SHALL das Spiel den Browser bitten, die Daten dauerhaft zu behalten. Eine Ablehnung MUST ohne Folgen für das Spiel bleiben.

#### Scenario: Abgelehnt
- **WHEN** der Browser ablehnt
- **THEN** läuft das Spiel unverändert weiter
