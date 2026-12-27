# surprises Specification

## Purpose

Kleine Zwischenfälle halten lange Runden spannend, ohne jemanden zu bestrafen.

## Requirements

### Requirement: Seltene Überraschungen
Ab dem dritten Patienten MUST manchmal, aber nicht immer, genau eine Überraschung eintreten. Sie beginnt nach einem fertigen Schritt, wenn gerade kein Werkzeug gedrückt wird und ein Zahnfakt zu Ende gelesen werden konnte. Dieselbe MUST NOT zweimal hintereinander kommen.

#### Scenario: Eingewöhnung
- **WHEN** die ersten beiden Patienten behandelt werden
- **THEN** gibt es keine Überraschung

#### Scenario: Abwechslung
- **WHEN** viele Patienten behandelt werden
- **THEN** kommen alle Überraschungen vor, und manche Patienten haben keine

### Requirement: Stromausfall
Beim Stromausfall MUST jede Lampe ausgehen. Solange es dunkel ist, richten Werkzeuge an den Zähnen nichts aus. Sind alle wieder eingeschaltet, geht es weiter. Im Dunkeln SHALL etwas Lustiges zu sehen sein.

#### Scenario: Licht zurück
- **WHEN** alle Lampen wieder an sind
- **THEN** ist die Überraschung vorbei

### Requirement: Keime fangen
Entwischte Keime MUST über das Gesicht laufen und sich mit jedem Finger antippen lassen, auch während ein anderer Finger behandelt. Nicht gefangene Keime verschwinden nach einer Weile von selbst.

#### Scenario: Gefangen
- **WHEN** der letzte Keim angetippt wird
- **THEN** ist die Überraschung vorbei und das Spiel lobt

#### Scenario: Zu zweit
- **WHEN** ein Kind bohrt und das andere Keime antippt
- **THEN** arbeitet der Bohrer weiter

### Requirement: Schluckauf
Beim Schluckauf MUST der Kopf regelmäßig hüpfen, bis der Patient nach zwei Hicksern je einmal geschluckt hat oder eine Weile vergangen ist.

#### Scenario: Schlucken hilft
- **WHEN** nach zwei verschiedenen Hicksern „Schlucken“ angesagt wird
- **THEN** hört der Schluckauf auf

#### Scenario: Doppelt getippt
- **WHEN** zweimal direkt hintereinander „Schlucken“ angetippt wird
- **THEN** zählt nur das erste Mal

### Requirement: Hilfe bei Überraschungen
Hilfe und Anleitung MUST während einer Überraschung sagen, was hilft. Keine Überraschung MUST die Behandlung dauerhaft verhindern.

#### Scenario: Den Hinweisen folgen
- **WHEN** ein automatischer Spieler nur den Hinweisen folgt
- **THEN** wird jeder Patient trotz Überraschung geheilt
