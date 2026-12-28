# race-display Specification

## Purpose

Legt fest, was während des Rennens zu sehen ist, damit Kinder Strecke, Fortschritt und Patient im Blick haben.

## Requirements

### Requirement: Tunnel
Der Tunnel MUST kommende Kurven und Hindernisse so früh zeigen, dass Ausweichen möglich ist.

#### Scenario: Polyp voraus
- **WHEN** ein Polyp bei höchstem Tempo auf der eigenen Linie liegt
- **THEN** ist er mindestens eine Sekunde vorher zu sehen

### Requirement: Karte
Eine Karte MUST einen gewundenen Darm mit einem Punkt für den Fortschritt zeigen.

#### Scenario: Halbzeit
- **WHEN** die halbe Strecke geschafft ist
- **THEN** steht der Punkt auf halber Länge des Darms

### Requirement: Gesicht des Patienten
Ein kleines Gesicht des Patienten MUST auf die Fahrt reagieren und sich bei einem Zusammenstoß kurz schmerzhaft verziehen.

#### Scenario: Zusammenstoß
- **WHEN** der Lichtpunkt anstößt
- **THEN** verzieht sich das Gesicht kurz und beruhigt sich wieder
