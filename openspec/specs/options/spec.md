# options Specification

## Purpose

Lässt Kinder das Spiel an ihre Hände anpassen, damit sie beim Arbeiten alles sehen.

## Requirements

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

#### Scenario: Finger landet auf einem Knopf
- **WHEN** die Spitze genau auf einer Stelle liegt, die das Werkzeug in der Hand braucht, der Finger dabei aber auf einem Knopf, Werkzeug oder Helfer aufsetzt
- **THEN** wird gearbeitet, sobald der Finger liegen bleibt oder sich bewegt, und nur ein kurzes Tippen bedient den Knopf

#### Scenario: Automatisch
- **WHEN** nichts gewählt wurde
- **THEN** arbeitet die Spitze wie bisher knapp über dem Finger

#### Scenario: Maus
- **WHEN** mit der Maus gespielt wird
- **THEN** bleibt die Spitze am Mauszeiger

### Requirement: Weniger wackeln
Die Optionen MUST einen Schalter „Weniger wackeln“ haben. Ist er an, MUST das Bild im Rennen ruhiger bleiben: kein Rütteln, kein Drehen, sanftere Schwenks. Strecke und Schwierigkeit MUST gleich bleiben. Wünscht das Gerät weniger Bewegung, SHALL er von Anfang an eingeschaltet sein.

#### Scenario: Eingeschaltet
- **WHEN** „Weniger wackeln“ an ist und der Lichtpunkt anstößt
- **THEN** rüttelt das Bild nicht, und der Zusammenstoß ist trotzdem zu erkennen

### Requirement: Zurück ins Hauptmenü
Während des Spiels MUST in den Optionen ein Knopf ins Hauptmenü führen. Weil der Besuch dabei endet, MUST er erst nach einer Rückfrage wirken. Im Hauptmenü SHALL der zuletzt gespielte Beruf und die Schwierigkeit vorausgewählt sein, beides MUST sich dort ändern lassen. Fotos auf dem Weg ins Album MUST vorher ankommen. Gehen Fotos verloren, MUST die Rückfrage das sagen. Ein Doppeltipp MUST NOT als Antwort gelten.

#### Scenario: Schwierigkeit umstellen
- **WHEN** im Spiel „Hauptmenü“ gewählt und bestätigt wird
- **THEN** erscheint das Startbild mit demselben Beruf, und die Schwierigkeit lässt sich neu wählen

#### Scenario: Aus Versehen getippt
- **WHEN** „Hauptmenü“ nur einmal angetippt und danach „Fertig“ gewählt wird
- **THEN** geht das Spiel an derselben Stelle weiter

#### Scenario: Auf dem Startbild
- **WHEN** die Optionen vom Startbild aus geöffnet werden
- **THEN** ist der Knopf nicht zu sehen

### Requirement: Hilfe einschalten
Die Optionen MUST einen Schalter „Hilfe“ haben, der ab Werk aus ist. Ist er an, SHALL in jedem Beruf ständig zu sehen sein, was das Fragezeichen zeigt. Bei Rätseln und freier Auswahl MUST NOT die Lösung verraten werden, sie kommt nur auf „?“. Ist er aus, MUST Hilfe nur nach dem Antippen von „?“ erscheinen, nie nach Ablauf einer Zeit. In Rennen und Minispielen gilt weiter nur das Fragezeichen.

#### Scenario: Ausgeschaltet
- **WHEN** der Schalter aus ist und lange nichts geschieht
- **THEN** erscheint keine Hilfe

#### Scenario: Eingeschaltet
- **WHEN** der Schalter an ist
- **THEN** sind nächstes Werkzeug und nächste Stelle ohne Antippen markiert, auch nach jedem Schritt

#### Scenario: Wieder ausgeschaltet
- **WHEN** der Schalter mitten im Besuch ausgeschaltet wird
- **THEN** verschwindet die Hilfe sofort
