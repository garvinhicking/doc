## MODIFIED Requirements

### Requirement: Handversatz
Die Optionen MUST die Wahl zwischen Automatisch, Links, Rechts, Oben und Unten bieten. Bei einer Richtung MUST die Spitze des Instruments bei Berührung etwa einen Finger und eine halbe Tippfläche breit in dieser Richtung neben dem Finger arbeiten, auch unter der Lupe. Bei „Automatisch“ SHALL sie um eine halbe Tippfläche höher über dem Finger arbeiten als dicht darüber. Alle Zähne MUST erreichbar bleiben, dafür SHALL der Abstand nahe am Rand schrumpfen.

#### Scenario: Links
- **WHEN** „Links“ gewählt ist und ein Finger rechts neben einem Zahn aufliegt
- **THEN** arbeitet das Instrument an diesem Zahn und nichts davon liegt unter dem Finger

#### Scenario: Finger landet auf einem Knopf
- **WHEN** die Spitze genau auf einer Stelle liegt, die das Werkzeug in der Hand braucht, der Finger dabei aber auf einem Knopf, Werkzeug oder Helfer aufsetzt
- **THEN** wird gearbeitet, sobald der Finger liegen bleibt oder sich bewegt, und nur ein kurzes Tippen bedient den Knopf

#### Scenario: Automatisch
- **WHEN** nichts gewählt wurde
- **THEN** arbeitet die Spitze über dem Finger und ist dabei zu sehen

#### Scenario: Maus
- **WHEN** mit der Maus gespielt wird
- **THEN** bleibt die Spitze am Mauszeiger

## ADDED Requirements

### Requirement: Finger und Spitze treffen
Wo ein Werkzeug eine bestimmte Stelle treffen muss, MUST sowohl die Spitze als auch der Finger als Treffer zählen, in jeder Einstellung des Handversatzes und auch unter der Lupe. Trifft die Spitze, MUST sie Vorrang haben. Der Finger MUST nur an Stellen zählen, die das Werkzeug gerade braucht. Was gegriffen wurde, MUST bis zum Loslassen demselben Punkt folgen.

#### Scenario: Spitze daneben, Finger trifft
- **WHEN** die Spitze neben der gesuchten Stelle liegt und der Finger darauf
- **THEN** zählt es als Treffer

#### Scenario: Beide treffen Verschiedenes
- **WHEN** Spitze und Finger auf zwei möglichen Stellen liegen
- **THEN** gilt die Stelle unter der Spitze, und nur sie

### Requirement: Der Finger schadet nie
Der Finger MUST NOT Fehler, Beschwerden, Absagen oder Quatsch auslösen. Nach einem Treffer mit dem Finger MUST NOT die daneben ruhende Spitze Beschwerden auslösen, solange die Hand dort bleibt.

#### Scenario: Finger auf etwas Falschem
- **WHEN** nur der Finger auf einem Zahn liegt, der dieses Werkzeug nicht braucht
- **THEN** geschieht durch den Finger nichts

#### Scenario: Spitze ruht auf einem gesunden Zahn
- **WHEN** der Finger einen Schritt fertig gemacht hat und die Spitze dabei auf einem anderen Zahn liegt
- **THEN** beschwert sich niemand

### Requirement: Großflächiges nur mit der Spitze
Beim Frisör SHALL allein die Spitze arbeiten, wo etwas großflächig wirkt oder sich etwas entfernen lässt: Waschen, Föhnen, Haarwasser, Schneiden, Rasieren, Färben, Kämmen und Abschminken.

#### Scenario: Haare schneiden
- **WHEN** die Schere neben den Haaren ist und der Finger auf einer Strähne liegt
- **THEN** bleibt die Strähne, wie sie ist
