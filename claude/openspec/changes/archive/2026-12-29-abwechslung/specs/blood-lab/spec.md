# Spec Delta

## MODIFIED Requirements

### Requirement: Ins Labor
Nach jedem Besuch beim Unfallchirurgen MUST eines von sieben Laborspielen folgen, außer wenn ein Notfall dabei war. Ein gerade gespieltes MUST erst wiederkommen, wenn die meisten anderen dran waren. Es MUST NOT Zeitdruck geben, und jedes Spiel MUST mindestens einen Stern bringen.

#### Scenario: Zwei Besuche
- **WHEN** zwei Besuche nacheinander enden
- **THEN** folgen zwei verschiedene Laborspiele

#### Scenario: Notfall
- **WHEN** jemand wiederbelebt wurde
- **THEN** geht es ohne Labor weiter
