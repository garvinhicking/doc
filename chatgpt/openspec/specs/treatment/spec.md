# treatment Specification

## Purpose

Ein kompletter erster Fall verbindet Mundpflege und spielerisches Ausprobieren.

## Requirements

### Requirement: Instrumente
Bürste, Zahnpasta, Brause, Sauger und Fremdkörperzieher MÜSSEN (SHALL) per Tippen und Ziehen funktionieren.

#### Scenario: Instrumente im Spiel
- **WHEN** ein Gerät gewählt wird
- **THEN** bleibt sein Platz zum Zurücklegen frei und nur bei Benutzung erscheinen animierte Hand, Geräusch und Effekt

### Requirement: Behandlung
Zahnzahl, Prozentanzeige und Hilfe MÜSSEN (SHALL) dem Fall folgen.

#### Scenario: Behandlung im Spiel
- **WHEN** das Fragezeichen gedrückt wird
- **THEN** blinken das offene Ziel und das nächste Werkzeug, Teilfortschritt bleibt erhalten

### Requirement: Unfug
Fehler MÜSSEN (SHALL) ohne Verletzung oder Niederlage spielerische Reaktionen auslösen.

#### Scenario: Unfug im Spiel
- **WHEN** Wasser ins Gesicht kommt oder wiederholt falsch behandelt wird
- **THEN** tropft Wasser beziehungsweise schließt die Figur den Mund und lässt sich beruhigen

### Requirement: Jubel
Die Figur MUSS (SHALL) für jeden geheilten Zahn Freude zeigen.

#### Scenario: Jubel im Spiel
- **WHEN** alle Aufgaben erfüllt sind
- **THEN** erscheinen Konfetti, Discokugel, strahlende Zähne und jubelnde Arme genau einmal pro Fall

### Requirement: Werkzeugfächer
Pro Tablett DÜRFEN (SHALL) höchstens sechs verschiedene Geräte liegen.

#### Scenario: Werkzeugfächer im Spiel
- **WHEN** zwischen verfügbaren Fächern gewechselt wird
- **THEN** sind die Werkzeuge neu gruppiert und die aktive Hand ist wieder frei

### Requirement: Werkzeughilfe
Die Hilfe MUSS (SHALL) das richtige Fach öffnen.

#### Scenario: Werkzeughilfe im Spiel
- **WHEN** ein Kind ein anderes Fach nutzt und Hilfe antippt
- **THEN** blinken Ziel und Werkzeug zusammen und Fortschritt bleibt erhalten

### Requirement: Karies und Füllungen
Das Spiel MUSS (SHALL) Löcher und faule Zähne mit Bohrer, Füllung und Versiegelung behandeln lassen.

#### Scenario: Karies und Füllungen im Spiel
- **WHEN** ein Loch korrekt bearbeitet wird
- **THEN** ändert sich die sichtbare Oberfläche pro Schritt bis zum geheilten Zahn

### Requirement: Bruch und Krone
Ein abgebrochener Zahn MUSS (SHALL) an der Bruchkante erkennbar sein.

#### Scenario: Bruch und Krone im Spiel
- **WHEN** der Zahn getrocknet und Kleber aufgetragen ist
- **THEN** schließt die Krone die Lücke und der Zähler sinkt

### Requirement: Instrumentenfeedback
Jedes neue Gerät MUSS (SHALL) mit einer eigenen gezeichneten Form, einem passenden Geräusch und einer Bewegung reagieren.

#### Scenario: Instrumentenfeedback im Spiel
- **WHEN** das Gerät in Gebrauch ist
- **THEN** bleiben Ziel und Fortschritt gut erkennbar

### Requirement: Mundpflege
Die Fälle MÜSSEN (SHALL) trockene oder spröde Lippen, belegte Zunge, Zahnzwischenräume und Zahnfleischentzündung abdecken.

#### Scenario: Mundpflege im Spiel
- **WHEN** ein solcher Fall erscheint
- **THEN** sind Mundcreme, Zungenreiniger, Zahnseide, Kratzer und antibakterielle Spülung passend zum Ziel verfügbar

### Requirement: Zungenstellung
Die Hilfe MUSS (SHALL) Zunge raus zum Reinigen und Zunge rein für die weitere Behandlung anbieten.

#### Scenario: Zungenstellung im Spiel
- **WHEN** eine belegte Zunge behandelt wird
- **THEN** arbeitet der Reiniger nur auf der ausgestreckten Zunge und der nächste Hinweis führt weiter

### Requirement: Zählung
Der Zähler MUSS (SHALL) Zähne und zusätzliche Pflegeziele unterscheiden.

#### Scenario: Zählung im Spiel
- **WHEN** ein Pflegeziel abgeschlossen ist
- **THEN** erlischt nur dessen Markierung und der Jubel wartet auf sämtliche Ziele

### Requirement: Wackelzahn
Der Wackelzahn MUSS (SHALL) vor dem Ziehen betäubt werden.

#### Scenario: Wackelzahn im Spiel
- **WHEN** die Zange zu früh angesetzt wird
- **THEN** bleibt der Zahn erhalten und die Hilfe führt zur Spritze, nach dem Ziehen passt der Ersatzzahn in die Lücke

### Requirement: Schiefer Zahn
Bei Schiefstand MUSS (SHALL) nach der Weitungszange die Spange passen.

#### Scenario: Schiefer Zahn im Spiel
- **WHEN** die Behandlung endet
- **THEN** steht der Zahn gerade

### Requirement: Entzündete Wurzel
Die Wurzelentzündung MUSS (SHALL) per Röntgen sichtbar werden.

#### Scenario: Entzündete Wurzel im Spiel
- **WHEN** der schwere Comicfall einen nicht erhaltbaren Zahn zeigt
- **THEN** folgen Betäubung, Zange und Brücke

### Requirement: Spezialwerkzeuge
Ein viertes Fach MUSS (SHALL) sechs Instrumente mit eigenen Bildern, Bewegung und Klang enthalten.

#### Scenario: Spezialwerkzeuge im Spiel
- **WHEN** die Hilfe von der Spezialbehandlung zur Brücke führt
- **THEN** öffnet sich das Reparaturfach
