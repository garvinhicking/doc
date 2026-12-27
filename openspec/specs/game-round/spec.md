# game-round Specification

## Purpose

Ein oder zwei Kinder spielen eine Runde und sammeln Fotos ihrer geheilten Patienten.

## Requirements

### Requirement: Spielerzahl
Vor dem Start MUST das Spiel fragen, ob eine oder zwei Personen spielen. Allein SHALL das Spiel ohne weitere Eingabe beginnen.

#### Scenario: Allein
- **WHEN** ein Spieler gewählt wird
- **THEN** beginnt das Spiel sofort

#### Scenario: Zu zweit
- **WHEN** zwei Spieler gewählt werden
- **THEN** fragt das Spiel nach beiden Namen

### Requirement: Namen
Namen MUST höchstens zwölf Zeichen lang sein. Leere Namen SHALL durch lustige Vorschläge ersetzt werden. Namen verlassen das Gerät nicht und werden nicht gespeichert.

#### Scenario: Kein Name
- **WHEN** ein Name leer bleibt
- **THEN** verwendet das Spiel den Vorschlag

### Requirement: Abwechseln
Zu zweit MUST nach jedem geheilten Patienten die andere Person dran sein. Das Spiel MUST den Namen groß ansagen und warten, bis die Ansage angetippt wird. Der Name bleibt während der Behandlung sichtbar.

#### Scenario: Nächster Patient
- **WHEN** zu zweit der nächste Patient kommt
- **THEN** erscheint der Name der anderen Person und Eingaben am Patienten sind bis zum Antippen gesperrt

#### Scenario: Doppelt getippt
- **WHEN** direkt nach dem Erscheinen der Ansage noch einmal getippt wird
- **THEN** bleibt die Ansage stehen

### Requirement: Foto
Beim Fest MUST ein Foto des strahlenden Patienten entstehen, mit allen Spuren der Behandlung.

#### Scenario: Klick
- **WHEN** das Fest eine Weile läuft
- **THEN** blitzt es und ein Polaroid mit Namen des Patienten erscheint

### Requirement: Praxis-Wand
Beim Fest MUST sich die Praxis-Wand mit den Polaroids der laufenden Runde öffnen lassen. Zu zweit SHALL jedes Bild die Farbe der behandelnden Person tragen, dazu die Zahl der Bilder je Person.

#### Scenario: Wand ansehen
- **WHEN** die Praxis-Wand geöffnet wird
- **THEN** hängen dort alle geheilten Patienten, die neuesten zuletzt

#### Scenario: Patientenakte
- **WHEN** ein Foto an der Wand angetippt wird
- **THEN** erscheint es groß mit allem, was geheilt wurde

#### Scenario: Viele Patienten
- **WHEN** mehr Bilder da sind, als auf eine Seite passen
- **THEN** lässt sich blättern

#### Scenario: Zurück
- **WHEN** die Wand geschlossen wird
- **THEN** läuft das Fest weiter und der nächste Patient kann kommen

### Requirement: Feierabend
An der Praxis-Wand MUST sich die Runde beenden lassen. Das Spiel MUST vorher nachfragen und dabei warnen, wenn Fotos verschwinden. Laufendes Speichern MUST vorher fertig werden.

#### Scenario: Aus Versehen
- **WHEN** Feierabend einmal angetippt wird
- **THEN** fragt der Knopf nach und die Runde läuft weiter

#### Scenario: Doppelt getippt
- **WHEN** direkt nach der Nachfrage noch einmal getippt wird
- **THEN** läuft die Runde weiter

#### Scenario: Beenden
- **WHEN** die Nachfrage angetippt wird
- **THEN** erscheint das Startbild für eine neue Runde

#### Scenario: Fotos behalten
- **WHEN** „Fotos behalten“ eingeschaltet ist und Feierabend angetippt wird
- **THEN** fragt der Knopf nach, ohne vor Fotoverlust zu warnen
