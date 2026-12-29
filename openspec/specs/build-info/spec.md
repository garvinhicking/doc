# build-info Specification

## Purpose

Macht auf einen Blick erkennbar, welche Fassung des Spiels auf einem Gerät läuft.

## Requirements

### Requirement: Buildnummer und Datum
Das Startbild MUST unten rechts Buildnummer und Zeitpunkt des Builds in deutscher Schreibweise zeigen. Die Nummer SHALL die Zahl der Commits sein, mit einem Plus, wenn beim Bauen noch Änderungen offen waren. Ohne Git MUST der Zeitpunkt allein stehen.

#### Scenario: Startbild
- **WHEN** das Startbild erscheint
- **THEN** stehen Nummer und Datum klein unten rechts und verdecken keinen Knopf

### Requirement: Änderungsliste
Antippen der Buildnummer MUST eine Liste öffnen, die grob in Stichpunkten sagt, ab welchem Build was neu ist, die neueste Fassung zuerst. Der Eintrag der laufenden Fassung MUST hervorgehoben sein. Ein Knopf MUST zurück zum Startbild führen. Die Buildnummer MUST gepunktet unterstrichen sein, damit sie als antippbar zu erkennen ist.

#### Scenario: Nachlesen
- **WHEN** die Buildnummer angetippt wird
- **THEN** erscheint die Liste, und der Eintrag dieser Fassung ist hervorgehoben

#### Scenario: Schließen
- **WHEN** „Zurück“ angetippt wird
- **THEN** ist das Startbild wieder zu sehen
