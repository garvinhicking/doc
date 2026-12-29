# blood-lab Specification

## Purpose

Beschreibt die fünf kurzen Laborspiele, mit denen ein Besuch beim Unfallchirurgen endet.

## Requirements

### Requirement: Ins Labor
Nach jedem Besuch beim Unfallchirurgen MUST eines von sieben Laborspielen folgen, außer wenn ein Notfall dabei war. Ein gerade gespieltes MUST erst wiederkommen, wenn die meisten anderen dran waren. Es MUST NOT Zeitdruck geben, und jedes Spiel MUST mindestens einen Stern bringen.

#### Scenario: Zwei Besuche
- **WHEN** zwei Besuche nacheinander enden
- **THEN** folgen zwei verschiedene Laborspiele

#### Scenario: Notfall
- **WHEN** jemand wiederbelebt wurde
- **THEN** geht es ohne Labor weiter

### Requirement: Zellen zählen
Unter vielen roten MUST jede weiße Zelle angetippt werden, danach jedes Blutplättchen. Die Anzeige MUST mitzählen. Eine falsche Zelle MUST nur kichern.

#### Scenario: Alle gefunden
- **WHEN** die letzte weiße Zelle angetippt ist
- **THEN** kommen die Blutplättchen dran

### Requirement: Farben mischen
Halten an einer Flasche MUST Farbe zugeben. Stimmt der Ton mit der Vorlage, MUST die Schale geschwenkt werden. Überlaufen MUST NOT möglich sein. Ist bei richtigem Ton zu wenig in der Schale, MUST das gesagt werden.

#### Scenario: Ton getroffen
- **WHEN** der Ton stimmt und der Finger abhebt
- **THEN** wird geschwenkt, und die Zellkerne werden sichtbar

### Requirement: Klumpen-Party
In zwei Schalen MUST geprüft werden, ob die Zellen am Mittel gegen A und gegen B zusammenhaken. Was eine Zelle auf dem Kopf trägt, MUST bis dahin verdeckt sein. Wer den passenden Hut hat, hakt sich ein, andere rutschen ab. Danach MUST die Blutgruppe gewählt werden.

#### Scenario: Gruppe A
- **WHEN** nur die Schale mit dem Mittel gegen A verklumpt
- **THEN** ist A die richtige Antwort

#### Scenario: Gruppe Null
- **WHEN** in keiner Schale etwas klumpt
- **THEN** ist 0 die richtige Antwort

### Requirement: Zellen-Safari
Besonders geformte rote Zellen MUST gesucht und mit ruhig gehaltenem Sucher fotografiert werden. Sie MUST NOT entfernt oder „kaputt“ genannt werden.

#### Scenario: Foto
- **WHEN** der Sucher kurz still auf einer gesuchten Form steht
- **THEN** klickt die Kamera, und die Form ist abgehakt

### Requirement: Flickennetz
Antippen von mindestens drei verbundenen Plättchen derselben Farbe MUST sie zu Netz machen, andere rücken nach. Gibt es keine solche Gruppe, MUST neu gemischt werden.

#### Scenario: Leck zu
- **WHEN** genug Netz geknüpft ist
- **THEN** ist das Leck im Schlauch zu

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
