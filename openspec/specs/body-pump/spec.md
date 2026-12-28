# body-pump Specification

## Purpose

Beschreibt das Minispiel Körperpumpe, in dem Körperteile einzeln aufgepumpt oder bis zum Skelett geleert werden.

## Requirements

### Requirement: Körperteile einzeln
Der Schlauch MUST an beide Arme, beide Beine, Bauch, Po und Kopf passen. Pumpen MUST nur den Teil mit Schlauch praller machen, Ablassen nur diesen Teil leerer. Alle anderen Teile MUST NOT sich ändern.

#### Scenario: Ein Arm
- **WHEN** der Schlauch am linken Arm steckt und gepumpt wird
- **THEN** wird nur der linke Arm praller

#### Scenario: Umstecken
- **WHEN** der Schlauch an einen anderen Teil gesteckt wird
- **THEN** behält der vorige Teil seine Form

### Requirement: Grenzen
Kein Körperteil MUST platzen. Ist er ganz prall, SHALL er nur noch quietschen. Ist er ganz leer, MUST er als Knochen zu sehen sein.

#### Scenario: Ganz leer
- **WHEN** ein Teil bis zum Ende geleert wird
- **THEN** sind dort nur noch Knochen zu sehen

#### Scenario: Weiterpumpen
- **WHEN** ein ganz praller Teil weiter gepumpt wird
- **THEN** quietscht er und bleibt, wie er ist

### Requirement: Schweben und Klappern
Sind alle Teile prall, MUST der Patient an die Decke schweben. Sind alle leer, MUST er als vollständiges Skelett klappern und tanzen. Beides SHALL ihm Spaß machen.

#### Scenario: Skelett
- **WHEN** der letzte Teil leer ist
- **THEN** tanzt ein vollständiges Skelett in den Kleidern des Patienten

### Requirement: Bestellungen
Es SHALL drei Bestellungen geben, die für einige Körperteile prall, normal oder leer verlangen. Eine erfüllte Bestellung MUST zählen und die nächste bringen. Freies Ausprobieren MUST NOT Punkte kosten.

#### Scenario: Bestellung erfüllt
- **WHEN** alle verlangten Teile zur Bestellung passen
- **THEN** klingelt es, und die nächste Bestellung erscheint

### Requirement: Schlauch ab
Das Spiel MUST jederzeit mit „Schlauch ab“ enden können, solange Bestellungen offen sind erst beim zweiten Antippen, und SHALL nach etwa 75 Sekunden von selbst enden. Danach MUST jeder Körperteil wieder genau so sein wie vorher. Es MUST immer mindestens einen Stern geben.

#### Scenario: Alles wieder normal
- **WHEN** der Schlauch abgenommen wird
- **THEN** saust der Patient durchs Zimmer und hat danach seinen ursprünglichen Körper

#### Scenario: Nichts getan
- **WHEN** niemand pumpt
- **THEN** endet das Spiel trotzdem mit einem Stern

### Requirement: Keine Wertung
Kein Text MUST prall, normal oder leer als besser, schlechter, gesünder oder schöner bezeichnen. Wörter zu Gewicht, Diät und Abnehmen MUST NOT vorkommen. Zum Schluss MUST der Zettel sagen, dass echte Luftpumpen nur für Reifen und Bälle sind.

#### Scenario: Schluss
- **WHEN** das Spiel endet
- **THEN** steht auf dem Zettel, dass Luftpumpen nur für Reifen und Bälle sind
