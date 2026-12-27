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
