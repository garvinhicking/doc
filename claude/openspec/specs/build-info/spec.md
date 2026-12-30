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

### Requirement: Alles neu laden
Die Änderungsliste MUST oben einen Knopf „Alles neu laden“ haben. Er MUST alle Dateien des Spiels frisch vom Server holen, dabei den Fortschritt zeigen und danach das Spiel neu starten. Sammelheft, Album und Optionen MUST erhalten bleiben. Ohne Netz MUST die gespeicherte Fassung erhalten bleiben und ein Hinweis erscheinen.

#### Scenario: Mit Netz
- **WHEN** „Alles neu laden“ angetippt wird
- **THEN** werden alle Dateien neu geladen, und das Startbild der neuesten Fassung erscheint

#### Scenario: Weitergespielt
- **WHEN** die Liste geschlossen wird, während noch geladen wird
- **THEN** startet das Spiel nicht neu, und die neuen Dateien gelten ab dem nächsten Start

#### Scenario: Ohne Netz
- **WHEN** der Knopf ohne Internet angetippt wird
- **THEN** erscheint ein Hinweis, und das Spiel startet weiterhin ohne Internet
