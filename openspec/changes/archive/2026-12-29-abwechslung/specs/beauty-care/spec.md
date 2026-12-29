# Spec Delta

## MODIFIED Requirements

### Requirement: Wechselnde Schlussspiele
Hat der Beruf mehrere Schlussspiele, MUST nach jedem Besuch genau eines folgen. Wurde noch keines gespielt, SHALL es die Falten-Flucht sein. Ein gerade gespieltes MUST erst wiederkommen, wenn die meisten anderen dran waren, und nie zweimal nacheinander.

#### Scenario: Zweiter Besuch
- **WHEN** der zweite Besuch endet
- **THEN** folgt ein anderes Schlussspiel als nach dem ersten

#### Scenario: Einzeln üben
- **WHEN** ein Schlussspiel in „Alle Puzzles“ geöffnet wird
- **THEN** beginnt genau dieses
