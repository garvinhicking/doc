# bib Specification

## Purpose

Das Lätzchen gehört zur Vorbereitung wie in einer echten Praxis und bringt bei jedem Patienten ein neues, albernes Modell ins Spiel.

## Requirements

### Requirement: Sieben Lätzchen
Auf dem Tablett MUST zu Beginn jedes Patienten ein Lätzchen liegen: weiß, bunt, kariert, gestreift, mit Knöpfen, mit Zange oder mit Gummi. Es SHALL sich vom vorherigen unterscheiden.

#### Scenario: Alle kommen vor
- **WHEN** Patienten für viele Seeds erzeugt werden
- **THEN** kommt jedes Lätzchen vor und nie zweimal hintereinander dasselbe

### Requirement: Umlegen
Das Lätzchen MUST durch Antippen oder Ziehen zum Hals umgelegt werden können. Es wird mit einer zum Modell passenden Animation befestigt.

#### Scenario: Ziehen
- **WHEN** das Lätzchen bis zum Hals gezogen und losgelassen wird
- **THEN** wird es dort befestigt

#### Scenario: Daneben
- **WHEN** es woanders losgelassen wird
- **THEN** rutscht es zurück auf das Tablett

### Requirement: Teil der Vorbereitung
Die Behandlung MUST erst beginnen, wenn das Licht stimmt und das Lätzchen umgelegt ist. Die Reihenfolge ist frei, die Hilfe SHALL zuerst zum Licht führen.

#### Scenario: Lätzchen fehlt
- **WHEN** alle Lampen ausgerichtet sind, das Lätzchen aber noch liegt
- **THEN** blinkt bei Hilfe das Lätzchen und die Behandlung beginnt noch nicht

#### Scenario: Automatisch spielen
- **WHEN** ein automatischer Spieler nur dem Hilfe-Hinweis folgt
- **THEN** wird die Vorbereitung bei jedem getesteten Seed abgeschlossen
