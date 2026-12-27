## ADDED Requirements

### Requirement: Schaltergesten
Die Lampen MÜSSEN (SHALL) Taster, Wippe, Drehknopf, Kippschalter, Dimmer und Ziehleine bieten.

#### Scenario: Schaltergesten im Spiel
- **WHEN** das Kind die ausgeschaltete Lampe passend drückt, wischt, dreht, kippt, schiebt oder herunterzieht
- **THEN** schaltet das Licht mit modellspezifischer Rückmeldung ein, ohne bereits auf den Mund zu zielen

### Requirement: Helligkeit
Der Dimmer MUSS (SHALL) die Schiebedistanz in Helligkeit übersetzen.

#### Scenario: Helligkeit im Spiel
- **WHEN** die Lampe danach ausgerichtet wird
- **THEN** bleibt die Helligkeit bis zum Ausschalten erhalten

### Requirement: Einfache Alternative
Alle Modelle MÜSSEN (SHALL) weiter per Tipp bedienbar sein.

#### Scenario: Einfache Alternative im Spiel
- **WHEN** eine Geste scheitert
- **THEN** zeigt die Hilfe die passende Bewegung und die Tippalternative

