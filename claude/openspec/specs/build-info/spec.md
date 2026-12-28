# build-info Specification

## Purpose

Macht auf einen Blick erkennbar, welche Fassung des Spiels auf einem Gerät läuft.

## Requirements

### Requirement: Buildnummer und Datum
Das Startbild MUST unten rechts Buildnummer und Zeitpunkt des Builds in deutscher Schreibweise zeigen. Die Nummer SHALL die Zahl der Commits sein, mit einem Plus, wenn beim Bauen noch Änderungen offen waren. Ohne Git MUST der Zeitpunkt allein stehen.

#### Scenario: Startbild
- **WHEN** das Startbild erscheint
- **THEN** stehen Nummer und Datum klein unten rechts und verdecken keinen Knopf
