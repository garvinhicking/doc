# rubber-face Specification

## Purpose

Beschreibt das Minispiel Gummigesicht, bei dem ein federndes Gesicht in eine vorgegebene Form gezogen wird.

## Requirements

### Requirement: Ziehen und Zurückfedern
Das Gesicht MUST an mehreren Griffpunkten ziehbar sein und nach dem Loslassen zurückfedern. Wird ein gezogener Punkt kurz stillgehalten, MUST eine Klammer ihn festhalten, bis er angetippt oder weitergezogen wird. Sitzt sie falsch, MUST das zu sehen sein. Die Zahl der Klammern SHALL kleiner sein als die Zahl der Griffpunkte.

#### Scenario: Losgelassen
- **WHEN** ein gezogener Punkt ohne Klammer losgelassen wird
- **THEN** federt er zurück

#### Scenario: Geklammert
- **WHEN** ein gezogener Punkt geklammert und losgelassen wird
- **THEN** bleibt er, wo er ist

### Requirement: Schattenform
Ein Schatten MUST die Zielform zeigen. Passt das Gesicht ungefähr und kurz genug lang, MUST die Form gelten und die nächste erscheinen. Jede Form MUST mit einem Finger und den vorhandenen Klammern lösbar sein.

#### Scenario: Form getroffen
- **WHEN** alle verlangten Punkte eine halbe Sekunde nah genug am Schatten sind
- **THEN** macht es Klick, und die nächste Form erscheint

### Requirement: Mehrere Finger
Mehrere Punkte MUST gleichzeitig ziehbar sein, damit zwei Kinder zusammen spielen können.

#### Scenario: Zwei Finger
- **WHEN** zwei Finger zwei verschiedene Punkte ziehen
- **THEN** folgt jeder Punkt seinem Finger

### Requirement: Ende
Das Spiel SHALL etwa 60 Sekunden dauern und MUST immer mit mindestens einem Stern enden. Danach MUST das Gesicht mit einem Schnalzen seine alte Form haben.

#### Scenario: Nichts getan
- **WHEN** niemand zieht
- **THEN** endet das Spiel mit einem Stern und unverändertem Gesicht
