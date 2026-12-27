# race-track Specification

## Purpose

Beschreibt die Rennstrecke durch den Darm: wie sie entsteht, welche Abschnitte sie hat und was im Weg liegt.

## Requirements

### Requirement: Zufällige Strecke
Jede Strecke MUST zufällig entstehen, am Po-Rand beginnen und bei den Zähnen enden. Sie MUST sich in alle vier Richtungen winden. Gleicher Seed MUST die gleiche Strecke ergeben.

#### Scenario: Neue Fahrt
- **WHEN** zwei Fahrten mit verschiedenen Seeds beginnen
- **THEN** unterscheiden sich Kurven und Hindernisse

### Requirement: Abschnitte
Die Strecke SHALL nacheinander durch Dickdarm, Dünndarm, Magen und Speiseröhre führen. Jeder Abschnitt MUST anders aussehen.

#### Scenario: Reihenfolge
- **WHEN** eine Fahrt vom Start bis ins Ziel verfolgt wird
- **THEN** kommen alle vier Abschnitte genau einmal in dieser Reihenfolge

### Requirement: Hindernisse
Auf der Strecke MUST es Polypen am Rand, Rote-Bete-Pfützen und Kaka-Klümpchen geben, dazu Pupswolken als Turbo. An jeder Stelle MUST ein Weg frei bleiben, der ohne Zusammenstoß zu fahren ist.

#### Scenario: Immer ein Ausweg
- **WHEN** viele zufällige Strecken geprüft werden
- **THEN** ist jede ohne Zusammenstoß zu schaffen
