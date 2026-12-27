# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Licht als Voraussetzung
Die Behandlung MUST erst beginnen, wenn alle drei Lampen leuchten und ausgerichtet sind und das Lätzchen umgelegt ist.

#### Scenario: Licht fertig
- **WHEN** die letzte Lampe eingeschaltet und ausgerichtet ist und das Lätzchen bereits sitzt
- **THEN** beginnt die Behandlungsphase und die Sprechblase erscheint

#### Scenario: Lampe während der Behandlung aus
- **WHEN** eine Lampe während der Behandlung ausgeschaltet wird
- **THEN** weisen Anleitung und Hilfe auf diese Lampe hin

#### Scenario: Zu dunkel
- **WHEN** vorher ein Werkzeug gewählt wird
- **THEN** bleibt es liegen und das Spiel weist auf die Lampen hin
