# Spec Delta

## ADDED Requirements

### Requirement: Änderungsliste
Antippen der Buildnummer MUST eine Liste öffnen, die grob in Stichpunkten sagt, ab welchem Build was neu ist, die neueste Fassung zuerst. Der Eintrag der laufenden Fassung MUST hervorgehoben sein. Ein Knopf MUST zurück zum Startbild führen. Die Buildnummer MUST gepunktet unterstrichen sein, damit sie als antippbar zu erkennen ist.

#### Scenario: Nachlesen
- **WHEN** die Buildnummer angetippt wird
- **THEN** erscheint die Liste, und der Eintrag dieser Fassung ist hervorgehoben

#### Scenario: Schließen
- **WHEN** „Zurück“ angetippt wird
- **THEN** ist das Startbild wieder zu sehen
