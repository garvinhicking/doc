# Spec Delta

## Purpose

Die Lampen eröffnen jede Behandlung: Erst wenn genug Licht auf den Mund fällt, kann es losgehen.

## ADDED Requirements

### Requirement: Drei schaltbare Lampen
Links, rechts und über dem Kopf MUST je eine Lampe hängen, die einzeln ein- und ausgeschaltet werden kann. Zu Beginn jedes Patienten sind alle aus.

#### Scenario: Schalten
- **WHEN** der Schalter einer Lampe betätigt wird
- **THEN** wechselt nur diese Lampe zwischen an und aus

### Requirement: Ausrichten auf den Mund
Jede Lampe MUST durch Ziehen ausrichtbar sein. Zu Beginn zeigt keine Lampe auf den Mund. Nahe am Ziel SHALL sie sanft einrasten.

#### Scenario: Einrasten
- **WHEN** der Lichtkegel einer eingeschalteten Lampe nah genug am Mund losgelassen wird
- **THEN** gilt sie als ausgerichtet

#### Scenario: Ausgeschaltete Lampe
- **WHEN** eine ausgeschaltete Lampe gezogen wird
- **THEN** bewegt sie sich, zählt aber nicht als Licht auf dem Mund

### Requirement: Licht als Voraussetzung
Die Behandlung MUST erst beginnen, wenn alle drei Lampen leuchten und ausgerichtet sind.

#### Scenario: Licht fertig
- **WHEN** die letzte Lampe eingeschaltet und ausgerichtet ist
- **THEN** beginnt die Behandlungsphase und die Sprechblase erscheint

#### Scenario: Zu dunkel
- **WHEN** vorher ein Werkzeug gewählt wird
- **THEN** bleibt es liegen und das Spiel weist auf die Lampen hin
