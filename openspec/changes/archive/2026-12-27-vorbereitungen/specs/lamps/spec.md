# Spec Delta

## MODIFIED Requirements

### Requirement: Drei schaltbare Lampen
Links, rechts und über dem Kopf MUST je eine Lampe hängen, die einzeln ein- und ausgeschaltet werden kann. Beim ersten Patienten sind alle aus, danach ist mindestens eine noch nicht bereit.

#### Scenario: Schalten
- **WHEN** der Schalter einer Lampe betätigt wird
- **THEN** wechselt nur diese Lampe zwischen an und aus

### Requirement: Ausrichten auf den Mund
Jede Lampe MUST durch Ziehen ausrichtbar sein. Beim ersten Patienten zeigt keine Lampe auf den Mund. Nahe am Ziel SHALL sie sanft einrasten.

#### Scenario: Einrasten
- **WHEN** der Lichtkegel einer eingeschalteten Lampe nah genug am Mund losgelassen wird
- **THEN** gilt sie als ausgerichtet

#### Scenario: Zum Mund ziehen
- **WHEN** eine eingeschaltete Lampe am Gehäuse gegriffen und der Finger bis zum Mund gezogen wird
- **THEN** folgt das Licht dem Finger und rastet am Mund ein

#### Scenario: Ausgeschaltete Lampe
- **WHEN** eine ausgeschaltete Lampe gezogen wird
- **THEN** bewegt sie sich, zählt aber nicht als Licht auf dem Mund

### Requirement: Licht als Voraussetzung
Die Behandlung MUST erst beginnen, wenn alle drei Lampen leuchten und ausgerichtet sind, das Lätzchen umgelegt und die Begrüßung erledigt ist.

#### Scenario: Licht fertig
- **WHEN** die letzte Lampe eingeschaltet und ausgerichtet ist und Lätzchen und Begrüßung erledigt sind
- **THEN** beginnt die Behandlungsphase und die Sprechblase erscheint

#### Scenario: Lampe während der Behandlung aus
- **WHEN** eine Lampe während der Behandlung ausgeschaltet wird
- **THEN** weisen Anleitung und Hilfe auf diese Lampe hin

#### Scenario: Zu dunkel
- **WHEN** vorher ein Werkzeug gewählt wird
- **THEN** bleibt es liegen und das Spiel weist auf die Lampen hin
