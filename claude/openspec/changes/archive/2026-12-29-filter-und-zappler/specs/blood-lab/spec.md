# Spec Delta

## ADDED Requirements

### Requirement: Filter-Station
Aus drei Filtern MUST der gewählt werden, der den Müll durchlässt und die Blutkörperchen behält. Danach MUST durch Drehen gepumpt werden. Klumpen vor dem Filter MUST sich durch Antippen lösen.

#### Scenario: Falscher Filter
- **WHEN** die Löcher zu klein oder zu groß sind
- **THEN** zeigt das Bild, was schiefgeht, und es darf neu gewählt werden

#### Scenario: Klumpen
- **WHEN** beim Pumpen ein Klumpen festsitzt
- **THEN** geht es erst weiter, wenn er weggetippt ist

### Requirement: Zappel-Angeln
In einer Schale MUST bunte Zappler schwimmen. Zwölf davon MUST in drei Becher sortiert werden: gesunde in der gesuchten Farbe, reglose, und solche mit mehr als zwei Augen oder mehr als einem Antrieb. Das Spiel MUST NOT sagen, um welche echte Untersuchung es geht.

#### Scenario: Richtig sortiert
- **WHEN** ein Zappler im passenden Becher losgelassen wird
- **THEN** zählt er, und der Becher zeigt es an

#### Scenario: Falscher Becher
- **WHEN** ein Zappler im falschen Becher landet
- **THEN** hüpft er zurück in die Schale, und ein Satz sagt, warum

#### Scenario: Fertig
- **WHEN** alle zwölf sortiert sind
- **THEN** endet das Spiel, und die übrigen durften in der Schale bleiben

## MODIFIED Requirements

### Requirement: Ins Labor
Nach jedem Besuch beim Unfallchirurgen MUST eines von sieben Laborspielen folgen, außer wenn ein Notfall dabei war. Keines MUST sich wiederholen, bevor alle dran waren. Es MUST NOT Zeitdruck geben, und jedes Spiel MUST mindestens einen Stern bringen.

#### Scenario: Zwei Besuche
- **WHEN** zwei Besuche nacheinander enden
- **THEN** folgen zwei verschiedene Laborspiele

#### Scenario: Notfall
- **WHEN** jemand wiederbelebt wurde
- **THEN** geht es ohne Labor weiter
