# Spec Delta

## MODIFIED Requirements

### Requirement: Licht als Voraussetzung
Die Behandlung MUST erst beginnen, wenn alle drei Lampen leuchten und ausgerichtet sind, das Lätzchen umgelegt und die Begrüßung erledigt ist. Danach MUST die Lampen samt Schaltern aus dem Bild fahren und ihren Platz freigeben. Geht eine Lampe aus, MUST sie zurückkommen.

#### Scenario: Licht fertig
- **WHEN** die letzte Lampe eingeschaltet und ausgerichtet ist und Lätzchen und Begrüßung erledigt sind
- **THEN** beginnt die Behandlungsphase und die Sprechblase erscheint

#### Scenario: Lampe während der Behandlung aus
- **WHEN** eine Lampe während der Behandlung ausgeht
- **THEN** fahren die Lampen wieder herein, und Anleitung und Hilfe weisen auf diese Lampe hin

#### Scenario: Zu dunkel
- **WHEN** vorher ein Werkzeug gewählt wird
- **THEN** bleibt es liegen und das Spiel weist auf die Lampen hin
