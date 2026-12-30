# Spec Delta

## ADDED Requirements

### Requirement: Wellenreiter
Die HNO-Praxis MUST die Aufgabe „Wellenreiter“ anbieten. Ein Finger MUST zugleich das Tempo (links langsamer, rechts schneller) und die Höhe (oben höher, unten tiefer) der Welle steuern. Die gesuchte Welle MUST zu sehen und zu hören sein.

#### Scenario: Ton getroffen
- **WHEN** Tempo und Höhe passen
- **THEN** läuft ein Ring, und nach fünf Sekunden ist der Ton gefunden

#### Scenario: Nur eines passt
- **WHEN** nur das Tempo oder nur die Höhe stimmt
- **THEN** läuft der Ring nicht, und der Zettel sagt, was noch fehlt

#### Scenario: Abgerutscht
- **WHEN** der Finger abrutscht oder loslässt
- **THEN** läuft der Ring langsam zurück, aber nicht auf einmal

#### Scenario: Ohne Ton
- **WHEN** der Ton aus ist
- **THEN** ist die Aufgabe allein mit den Augen zu lösen
