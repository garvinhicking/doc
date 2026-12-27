# greetings Specification

## Purpose

Kein Patient beginnt wie der andere: Kleine Begrüßungen lockern die Vorbereitung auf und zeigen, dass gute Zahnärzte sich kümmern.

## Requirements

### Requirement: Wechselnde Vorbereitung
Der erste Patient MUST ohne Begrüßung und mit drei dunklen Lampen beginnen. Danach MUST die Vorbereitung aus drei bis sieben Handgriffen bestehen und sich von Patient zu Patient ändern.

#### Scenario: Erster Patient
- **WHEN** das Spiel beginnt
- **THEN** sind alle Lampen aus und es gibt keine Begrüßung

#### Scenario: Umfang
- **WHEN** viele Patienten erzeugt werden
- **THEN** braucht jeder ab dem zweiten drei bis sieben Handgriffe, darunter mindestens eine Lampe und das Lätzchen

#### Scenario: Keine Wiederholung
- **WHEN** ein Patient mit Begrüßung auf einen mit Begrüßung folgt
- **THEN** beginnt er mit einer anderen, und solange andere passen, kommt keine doppelt

### Requirement: Kopfbedeckung und Sonnenbrille
Wollmütze, Kochtopf oder Verkehrskegel und eine alberne Sonnenbrille MUST sich durch Ziehen oder mehrfaches Antippen abnehmen lassen. Verkleidete Figuren tragen keine zusätzliche Kopfbedeckung.

#### Scenario: Abziehen
- **WHEN** weit genug daran gezogen wird
- **THEN** fliegt das Teil davon

#### Scenario: Zu kurz gezogen
- **WHEN** vorher losgelassen wird
- **THEN** rutscht es zurück

### Requirement: Kopf tätscheln
Ein ängstlicher Patient MUST sich durch Streicheln über den Kopf beruhigen lassen. Danach SHALL er deutlich weniger Angst haben.

#### Scenario: Streicheln
- **WHEN** mehrmals über den Kopf gestrichen wird
- **THEN** sinkt die Angst und der Patient ist erleichtert

### Requirement: Abklatschen
Hält der Patient die Hand hoch, MUST Antippen der Hand als Abklatschen gelten.

#### Scenario: High Five
- **WHEN** die Hand angetippt wird
- **THEN** klatscht es und die Hand verschwindet

### Requirement: Hilfe zur Begrüßung
Die Hilfe MUST zuerst zur Begrüßung führen, dann zum Licht und zuletzt zum Lätzchen.

#### Scenario: Automatisch spielen
- **WHEN** ein automatischer Spieler nur den Hinweisen folgt
- **THEN** wird jede Vorbereitung abgeschlossen
