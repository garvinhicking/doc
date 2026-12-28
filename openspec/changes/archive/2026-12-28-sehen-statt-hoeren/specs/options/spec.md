## MODIFIED Requirements

### Requirement: Finger und Spitze treffen
Wo ein Werkzeug eine bestimmte Stelle treffen muss, MUST sowohl die Spitze als auch der Finger als Treffer zählen (Ausnahmen: Suchen mit dem Stethoskop, Großflächiges beim Frisör), in jeder Einstellung des Handversatzes und auch unter der Lupe. Trifft die Spitze, MUST sie Vorrang haben. Der Finger MUST nur an Stellen zählen, die das Werkzeug gerade braucht. Was gegriffen wurde, MUST bis zum Loslassen demselben Punkt folgen.

#### Scenario: Spitze daneben, Finger trifft
- **WHEN** die Spitze neben der gesuchten Stelle liegt und der Finger darauf
- **THEN** zählt es als Treffer

#### Scenario: Beide treffen Verschiedenes
- **WHEN** Spitze und Finger auf zwei möglichen Stellen liegen
- **THEN** gilt die Stelle unter der Spitze, und nur sie

## ADDED Requirements

### Requirement: Suchen mit dem Stethoskop
Beim Abhören MUST NOT der Finger eine Beschwerde finden, auf der das Stethoskop noch nicht war. War es dort und ist der Fortschritt noch nicht verloren, MUST auch der Finger auf der Stelle zählen.

#### Scenario: Finger zufällig auf der Stelle
- **WHEN** der Finger auf einer noch nicht gehörten Stelle ruht und das Stethoskop daneben
- **THEN** geschieht nichts

#### Scenario: Nachgefasst
- **WHEN** das Stethoskop die Stelle schon gehört hat und gleich danach der Finger auf ihr liegt
- **THEN** geht das Abhören weiter
