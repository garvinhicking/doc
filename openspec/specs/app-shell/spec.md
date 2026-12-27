# app-shell Specification

## Purpose

Bringt das Spiel auf den Bildschirm: Start, Vollbild und eine Darstellung, die auf Tablets im Querformat den Platz ausnutzt.

## Requirements

### Requirement: Start mit Vollbild
Die Anwendung SHALL einen Startbildschirm zeigen und beim Antippen von Start das Spiel beginnen und den Vollbildmodus anfordern.

#### Scenario: Vollbild verfügbar
- **WHEN** Start angetippt wird und der Browser Vollbild erlaubt
- **THEN** beginnt das Spiel im Vollbild

#### Scenario: Vollbild nicht verfügbar
- **WHEN** der Browser Vollbild ablehnt oder nicht unterstützt
- **THEN** beginnt das Spiel trotzdem im normalen Fenster

### Requirement: Zurück ins Vollbild
Verlässt das Spiel das Vollbild, SHALL ein Knopf erscheinen, der es wieder herstellt.

#### Scenario: Versehentlich verlassen
- **WHEN** das Vollbild während des Spiels endet und der Browser Vollbild unterstützt
- **THEN** erscheint der Vollbild-Knopf, bis das Vollbild wieder aktiv ist

### Requirement: Robuster Start
Start MUST erst bedienbar sein, wenn das Spiel bereit ist. Scheitert das Laden, SHALL eine kindgerechte Meldung einen neuen Versuch anbieten.

#### Scenario: Laden scheitert
- **WHEN** die Grafik nicht gestartet werden kann
- **THEN** bietet der Startknopf einen neuen Versuch an

### Requirement: Maskottchen
Der Startbildschirm SHALL ein animiertes Zahn-Maskottchen zeigen, das beim Antippen wechselnd reagiert.

#### Scenario: Antippen
- **WHEN** das Maskottchen mehrmals angetippt wird
- **THEN** reagiert es mit wechselnden Sprüchen

### Requirement: Bildschirmfüllende Skalierung
Die Szene MUST bei Seitenverhältnissen von 4:3 bis 20:9 ohne Verzerrung und ohne leere Ränder die Fläche füllen. Bedienelemente MUST vollständig sichtbar bleiben.

#### Scenario: Verschiedene Querformate
- **WHEN** die Anwendung in einem Querformat zwischen 4:3 und 20:9 läuft
- **THEN** füllt die Szene das Fenster und der Kernbereich ist vollständig sichtbar

#### Scenario: Größenänderung
- **WHEN** sich die Fenstergröße ändert
- **THEN** passt sich die Szene ohne Neustart an

### Requirement: Hinweis im Hochformat
Die Anwendung SHALL im Hochformat darum bitten, das Gerät zu drehen.

#### Scenario: Gerät hochkant
- **WHEN** das Fenster höher als breit ist
- **THEN** erscheint ein Drehhinweis, der im Querformat wieder verschwindet

### Requirement: Keine störenden Browsergesten
Berührungen im Spiel MUST NOT Scrollen, Zoomen, Textauswahl oder Kontextmenüs auslösen.

#### Scenario: Ziehen im Spiel
- **WHEN** ein Finger über das Spielfeld zieht
- **THEN** bewegt sich die Seite nicht
