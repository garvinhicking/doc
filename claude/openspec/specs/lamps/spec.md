# lamps Specification

## Purpose

Die Lampen eröffnen jede Behandlung: Erst wenn genug Licht auf den Mund fällt, kann es losgehen.

## Requirements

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

### Requirement: Sechs Lampenmodelle
Es MUST sechs Lampenmodelle geben, die sich in Form und Schalter unterscheiden: Kippschalter, Taster, Drehknopf, Dimmregler, Ziehleine und Knopf. Jeder Patient SHALL ein Modell für alle drei Lampen erhalten, nie dasselbe wie der Patient davor.

#### Scenario: Wechsel
- **WHEN** ein neuer Patient kommt
- **THEN** haben die Lampen ein anderes Modell als zuvor

#### Scenario: Alle kommen vor
- **WHEN** Patienten für viele Seeds erzeugt werden
- **THEN** kommt jedes der sechs Modelle vor

### Requirement: Bedienung passend zum Schalter
Kippschalter, Taster und Knopf MUST durch Antippen schalten. Drehknopf, Dimmregler und Ziehleine MUST auf eine kurze Ziehbewegung am Schalter reagieren. Antippen SHALL bei jedem Modell als einfache Alternative funktionieren.

#### Scenario: Ziehleine
- **WHEN** an der Leine nach unten gezogen und losgelassen wird
- **THEN** wechselt die Lampe zwischen an und aus

#### Scenario: Dimmregler
- **WHEN** der Regler verschoben wird
- **THEN** folgt die Helligkeit dem Regler, und ab der Hälfte gilt die Lampe als an

#### Scenario: Antippen genügt
- **WHEN** ein beliebiger Schalter nur angetippt wird
- **THEN** wechselt die Lampe zwischen an und aus

### Requirement: Schalten und Ausrichten bleiben getrennt
Eine Bewegung am Schalter MUST NOT die Lampe ausrichten, und Ziehen am Lampenkopf MUST NOT schalten.

#### Scenario: Ziehen am Schalter
- **WHEN** eine Ziehbewegung am Schalter beginnt
- **THEN** bleibt die Richtung des Lichts unverändert
