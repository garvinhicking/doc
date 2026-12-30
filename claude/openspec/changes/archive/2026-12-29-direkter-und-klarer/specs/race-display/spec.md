## ADDED Requirements

### Requirement: Gleichmäßiges Näherkommen
Hindernisse und Wand MUST sich bei gleichmäßiger Fahrt ohne Sprünge bewegen. Die Wand MUST in Kurven und am Übergang zweier Abschnitte lückenlos sein und in der Ferne ins Dunkle übergehen.

#### Scenario: Polyp hinter einer Kurve
- **WHEN** bei gleichmäßiger Fahrt durch Kurven ein Polyp näher kommt
- **THEN** ändert sich seine Bewegung im Bild von einem Bild zum nächsten nur allmählich

#### Scenario: Übergang
- **WHEN** ein Abschnitt in den nächsten übergeht
- **THEN** schließen die Wände beider Abschnitte aneinander an
