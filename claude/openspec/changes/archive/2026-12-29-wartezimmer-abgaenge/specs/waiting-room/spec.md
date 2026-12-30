# Spec Delta

## MODIFIED Requirements

### Requirement: Alle raus
Im Wartezimmer MUST ein kleiner Knopf „Alle raus!“ alle drei durch neue Leute ersetzen. Er MUST NOT jemanden drannehmen. Die Abgänge SHALL verschieden sein: davonhüpfen, nach oben aus dem Bild schießen, umfallen und wegkriechen oder mit Flügeln aufsteigen. Dabei MUST NOT das Bild flackern. Hinausgeschickte Spaßfiguren SHALL später wiederkommen.

#### Scenario: Durchtauschen
- **WHEN** „Alle raus!“ angetippt wird
- **THEN** gehen alle drei, und drei andere setzen sich

#### Scenario: Schon gewählt
- **WHEN** gerade jemand gewählt wurde
- **THEN** bewirkt der Knopf nichts mehr

#### Scenario: Kein Flackern
- **WHEN** alle draußen sind und neue Leute kommen
- **THEN** sind die Stühle durchgehend zu sehen, und niemand erscheint kurz unfertig auf seinem Platz

#### Scenario: Weniger wackeln
- **WHEN** „Weniger wackeln“ an ist
- **THEN** wechseln die Leute ohne Abgang
