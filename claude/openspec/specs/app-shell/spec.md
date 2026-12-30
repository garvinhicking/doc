# app-shell Specification

## Purpose

Bringt das Spiel auf den Bildschirm: Start, Vollbild und eine Darstellung, die auf Tablets im Querformat den Platz ausnutzt.

## Requirements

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

### Requirement: Robuster Start
Start MUST erst bedienbar sein, wenn das Spiel bereit ist. Scheitert das Laden, SHALL eine kindgerechte Meldung einen neuen Versuch anbieten.

#### Scenario: Laden scheitert
- **WHEN** die Grafik nicht gestartet werden kann
- **THEN** bietet der Startknopf einen neuen Versuch an

### Requirement: Maskottchen
Der Startbildschirm SHALL ein animiertes Maskottchen zeigen, das beim Antippen wechselnd reagiert. Es MUST zum gewählten Beruf gehören: der Zahn zum Zahnarzt, die Schere zum Frisör.

#### Scenario: Antippen
- **WHEN** das Maskottchen mehrmals angetippt wird
- **THEN** reagiert es mit wechselnden Sprüchen

#### Scenario: Beruf wechseln
- **WHEN** ein anderer Beruf gewählt wird
- **THEN** wechseln Maskottchen und Sprüche

### Requirement: Bildschirmfüllende Skalierung
Die Szene MUST bei Seitenverhältnissen von 4:3 bis 26:10 ohne Verzerrung und ohne leere Ränder die sichtbare Fläche füllen. Bedienelemente MUST vollständig sichtbar bleiben und Abstand zu Aussparungen und zum Streifen für Systemgesten halten. Das Bild MUST darunter weiterlaufen, und die Seite ohne Aussparung SHALL genutzt werden.

#### Scenario: Verschiedene Querformate
- **WHEN** die Anwendung in einem Querformat zwischen 4:3 und 26:10 läuft
- **THEN** füllt die Szene das Fenster und der Kernbereich ist vollständig sichtbar

#### Scenario: Größenänderung
- **WHEN** sich die Fenstergröße ändert
- **THEN** passt sich die Szene ohne Neustart an

#### Scenario: Verspätete Größe nach dem Drehen
- **WHEN** der Browser nach dem Drehen zuerst eine falsche Höhe meldet und sie ohne Ereignis berichtigt
- **THEN** ist kurz darauf trotzdem die ganze Szene sichtbar

#### Scenario: Systemgesten
- **WHEN** das Gerät am unteren Rand einen Streifen für Gesten meldet
- **THEN** liegen alle Werkzeuge darüber und das Tablett ist bis zum Rand gezeichnet

#### Scenario: Aussparung links
- **WHEN** ein iPhone mit der Aussparung nach links liegt
- **THEN** reichen die Bedienelemente rechts bis kurz vor den Rand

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

### Requirement: Näher heran auf Handys
Auf Handys im Querformat MUST der Kopf näher heranrücken, sobald Licht, Lätzchen und Begrüßung erledigt sind, damit das Gebiss größer zu sehen ist. Lupe und Werkzeugspitze SHALL mitwachsen und genau unter dem Finger bleiben. Alle Zähne und die ganze Lupe MUST sichtbar bleiben.

#### Scenario: Behandlung beginnt
- **WHEN** die Vorbereitung auf einem Handy abgeschlossen ist
- **THEN** rückt der Kopf weich näher heran

#### Scenario: Stromausfall
- **WHEN** eine Lampe ausgeht
- **THEN** geht das Bild zurück, bis alles wieder leuchtet

### Requirement: Knöpfe federn
Patientenanweisungen, Fragezeichen und Optionen-Knopf MUST beim Antippen sofort sichtbar reagieren, in jedem Beruf und auch dann, wenn sonst nichts weiter geschieht.

#### Scenario: Anweisung
- **WHEN** eine Patientenanweisung angetippt wird
- **THEN** taucht der Knopf kurz ein und federt zurück

#### Scenario: Fragezeichen
- **WHEN** das Fragezeichen in einem beliebigen Beruf angetippt wird
- **THEN** federt es genauso

### Requirement: Frucht im Hauptmenü
Immer wenn sich das Hauptmenü öffnet, MUST genau eine Figur von oben hereinfallen, mehrmals aufspringen, sich dabei drehen und verformen und seitlich aus dem Bild verschwinden. Figuren sind Melone, Erdbeere, Kiwi, Banane, Bonbon, Herz und die einzelnen Buchstaben H, M, P, Y, N, G und C, alle mit Augen. Zweimal hintereinander SHALL nicht dieselbe Figur kommen. Sie MUST keine Berührung abfangen. Wünscht das Gerät weniger Bewegung, SHALL sie ausbleiben.

#### Scenario: Flugbahn
- **WHEN** eine Figur auf einem beliebigen Bildschirm im Querformat fällt
- **THEN** springt sie mindestens zweimal auf, wird beim Aufprall flacher und breiter und ist nach höchstens sechs Sekunden seitlich draußen

#### Scenario: Zurück ins Hauptmenü
- **WHEN** ein Spiel verlassen wird
- **THEN** fällt im Hauptmenü wieder eine Figur

#### Scenario: Während des Falls
- **WHEN** ein Knopf hinter der Figur angetippt wird
- **THEN** reagiert er wie immer

### Requirement: Stimme im Hauptmenü
Zur Figur MUST eine zufällige Aufnahme aus `src/audio/Anfang` erklingen. Erlaubt der Browser noch keinen Ton, MUST sie mit der ersten Berührung erklingen, und im Hauptmenü fällt dazu noch eine Figur, falls gerade keine unterwegs ist.

#### Scenario: Erster Besuch
- **WHEN** der Browser Ton erst nach einer Berührung erlaubt
- **THEN** erklingt die Aufnahme bei der ersten Berührung, auch wenn sie das Spiel startet
