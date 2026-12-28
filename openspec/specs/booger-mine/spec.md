# booger-mine Specification

## Purpose

Beschreibt das Minispiel Popel-Bergwerk, mit dem jeder Besuch beim HNO-Arzt endet.

## Requirements

### Requirement: Höhepunkt jedes Besuchs
Sind alle Beschwerden gelöst, MUST das Popel-Bergwerk folgen. Es SHALL etwa eine Minute dauern und MUST immer mit einem Mega-Nieser und mindestens einem Stern enden.

#### Scenario: Nichts getan
- **WHEN** die Figur die ganze Zeit stehen bleibt
- **THEN** endet das Bergwerk trotzdem mit einem Stern

### Requirement: Graben und Sammeln
Die Figur MUST zu der angetippten Stelle laufen und sich dabei durch Schnodder und Krusten graben. Sie SHALL höchstens vier Popel tragen und sie an der Lore abladen. Jeder Popel MUST erreichbar sein.

#### Scenario: Antippen
- **WHEN** eine Stelle im Bergwerk angetippt wird
- **THEN** gräbt sich die Figur auf kürzestem Weg dorthin

#### Scenario: Volle Taschen
- **WHEN** die Figur vier Popel trägt und einen fünften erreicht
- **THEN** bleibt er liegen, und der Zettel schickt sie zur Lore

### Requirement: Nieser
Ein Nieser MUST sich mindestens zweieinhalb Sekunden vorher ankündigen. Wer sich an einem Nasenhaar festhält oder in der Lore sitzt, MUST geschützt sein. Wer erwischt wird, SHALL zur Lore gepustet werden und einen großen Teil seiner Popel verlieren. Festhalten am Haar MUST sich mehr lohnen als Weitersammeln.

#### Scenario: Festgehalten
- **WHEN** der Nieser kommt und die Figur an einem Nasenhaar ist
- **THEN** behält sie alles und bekommt Bonus-Punkte

### Requirement: Zufall
Jedes Bergwerk MUST aus einem Zufallswert entstehen und mit demselben Wert gleich sein.

#### Scenario: Gleicher Wert
- **WHEN** zwei Bergwerke mit gleichem Wert und gleichen Eingaben laufen
- **THEN** sind sie zu jedem Zeitpunkt gleich
