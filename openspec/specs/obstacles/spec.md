# obstacles Specification

## Purpose

Manchmal steckt etwas im Mund des Patienten. Erst wenn es weg ist, kann behandelt werden.

## Requirements

### Requirement: Hindernisse
Ab dem zweiten Patienten MUST manchmal, aber nicht immer, ein Hindernis vor dem Mund sein: Zigarette, Seifenblasenpfeife, langer Bart, Kaugummiblase, riesiger Lutscher, Quietscheente, Spaghetti, Partytröte, Zuckerwatte-Bart, Riesen-Marshmallow oder Schnorchel.

#### Scenario: Vielfalt
- **WHEN** viele Patienten erzeugt werden
- **THEN** kommt jedes Hindernis vor, und es gibt auch Patienten ohne Hindernis

#### Scenario: Passend
- **WHEN** ein Patient ein Hindernis hat
- **THEN** haben nur Erwachsene Zigarette oder Pfeife und nur Männer einen langen Bart

#### Scenario: Erster Patient
- **WHEN** das Spiel beginnt
- **THEN** hat der erste Patient kein Hindernis

### Requirement: Mund bleibt zu
Solange ein Hindernis da ist, MUST der Mund zu bleiben, auch auf Anweisung. Das Spiel SHALL auf das Hindernis hinweisen.

#### Scenario: Aaah mit Lutscher
- **WHEN** "Aaah machen" angewiesen wird, während ein Hindernis da ist
- **THEN** bleibt der Mund zu und der Patient nuschelt

### Requirement: Herausziehen
Gegenstände MUST sich mit dem Finger herausziehen lassen, auch wenn ein Werkzeug in der Hand ist. Zu kurzes Ziehen federt zurück. Mehrfaches Antippen SHALL ebenso zum Ziel führen.

#### Scenario: Weit genug
- **WHEN** weit genug gezogen wird
- **THEN** löst sich der Gegenstand und fliegt davon

#### Scenario: Zu kurz
- **WHEN** nach kurzem Ziehen losgelassen wird
- **THEN** rutscht der Gegenstand zurück

### Requirement: Kaugummiblase
Die Blase MUST beim Antippen platzen und als Kaugummi im Gesicht kleben, das sich dann abziehen lässt.

#### Scenario: Platzen und abziehen
- **WHEN** die Blase angetippt und der Rest abgezogen wird
- **THEN** ist der Mund frei

### Requirement: Langer Bart
Ein langer Bart MUST mit dem Rasierer entfernt werden.

#### Scenario: Freirasieren
- **WHEN** der Rasierer lange genug über den Bart gehalten wird
- **THEN** ist der Mund frei

### Requirement: Hilfe beim Hindernis
Die Hilfe MUST zuerst auf das Hindernis zeigen, beim langen Bart auch auf den Weg zum Rasierer.

#### Scenario: Automatisch spielen
- **WHEN** ein automatischer Spieler nur dem Hilfe-Hinweis folgt
- **THEN** beseitigt er jedes Hindernis und heilt den Patienten

### Requirement: Zuckerwatte
Der Zuckerwatte-Bart MUST sich abziehen lassen und SHALL sich unter Wasser auflösen.

#### Scenario: Wegbrausen
- **WHEN** die Brause lange genug auf die Zuckerwatte gehalten wird
- **THEN** ist sie geschmolzen und der Mund frei
