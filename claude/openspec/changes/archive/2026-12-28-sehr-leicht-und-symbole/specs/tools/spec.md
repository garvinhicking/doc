## ADDED Requirements

### Requirement: Schlürfi einhängen
Solange Schlürfi in der Hand und der Mund offen ist, MUST an beiden Mundwinkeln ein kleiner Kreis zeigen, wo er hängen kann. Wird er dort losgelassen, MUST er hängen bleiben, dauerhaft Speichel absaugen und die Hand für ein anderes Gerät frei machen. Das gilt in jeder Stufe.

#### Scenario: Eingehängt
- **WHEN** Schlürfi am Mundwinkel losgelassen und danach ein anderes Gerät genommen wird
- **THEN** sinkt der Speichel weiter, während das andere Gerät arbeitet

#### Scenario: Daneben losgelassen
- **WHEN** Schlürfi fern von beiden Kreisen losgelassen wird
- **THEN** bleibt er in der Hand wie jedes andere Gerät

### Requirement: Schlürfi fällt heraus
Geht der Mund zu, gewollt oder von selbst, MUST Schlürfi herausfallen und wieder an seinem Platz liegen.

#### Scenario: Schlucken
- **WHEN** Schlürfi hängt und „Schlucken“ gesagt wird
- **THEN** fällt er heraus

### Requirement: Schlürfi zurückholen
Solange Schlürfi hängt, MUST sein Platz bei den Geräten leer sein. Antippen des leeren Platzes MUST ihn dorthin zurückholen, ohne das Gerät in der Hand zu ändern.

#### Scenario: Leeren Platz antippen
- **WHEN** Schlürfi hängt, der Bohrer in der Hand ist und der leere Platz angetippt wird
- **THEN** liegt Schlürfi wieder dort, und der Bohrer bleibt in der Hand
