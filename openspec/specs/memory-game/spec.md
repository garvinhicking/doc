# memory-game Specification

## Purpose

Beschreibt das Schlussspiel des Neurologen, in dem Erinnerungen und Töne im Gehirn paarweise wiedergefunden werden.

## Requirements

### Requirement: Ablauf
Nach jedem Besuch beim Neurologen MUST der Gedankenblitz folgen. Zuerst MUST der Schädeldeckel aufgeschraubt werden, dann werden Hirnwindungen gedrückt. Am Ende MUST der Deckel wieder zu sein. Es MUST NOT Zeitdruck geben.

#### Scenario: Deckel
- **WHEN** alle Schrauben gelöst sind
- **THEN** klappt der Deckel auf, und das Gehirn ist zu sehen

### Requirement: Paare finden
Jede gedrückte Stelle MUST ein Bild zeigen oder einen Ton spielen. Zwei gleiche MUST offen bleiben. Zwei verschiedene MUST sich nach kurzer Zeit wieder schließen, ein Druck auf eine dritte Stelle schließt sie sofort. Bei „Knifflig“ sind es sechs Paare, sonst vier.

#### Scenario: Gefunden
- **WHEN** zwei Stellen mit derselben Erinnerung gedrückt werden
- **THEN** bleiben sie offen, und die Erinnerung wird genannt

#### Scenario: Verschieden
- **WHEN** zwei Stellen verschieden sind
- **THEN** schließen sie sich, und dieselben Dinge liegen weiter an denselben Stellen

#### Scenario: Alle Paare
- **WHEN** das letzte Paar gefunden ist
- **THEN** endet das Spiel mit mindestens einem Stern

### Requirement: Vorrat
Es MUST 30 verschiedene Erinnerungsbilder und 10 verschiedene Töne geben, alle schön oder witzig. In jeder Runde MUST mindestens ein Tonpaar sein. Sie SHALL sich erst wiederholen, wenn der Vorrat durch ist. Jeder Ton MUST auch am Bild zu erkennen sein.

#### Scenario: Mehrere Besuche
- **WHEN** zwei Runden nacheinander gespielt werden
- **THEN** kommt keine Erinnerung zweimal vor

### Requirement: Sterne
Ein Fehlversuch MUST nur zählen, wenn die passende Stelle schon einmal offen war. Raten am Anfang MUST NOT Sterne kosten.

#### Scenario: Erster Versuch
- **WHEN** zwei noch nie gesehene Stellen nicht zusammenpassen
- **THEN** zählt das nicht als Fehler

### Requirement: Hilfe
Das Fragezeichen MUST die passende zweite Stelle zeigen, wenn eine offen ist und die andere schon zu sehen war, sonst eine noch nie geöffnete.

#### Scenario: Eine offen
- **WHEN** eine Stelle offen ist, die passende schon zu sehen war und die Hilfe angetippt wird
- **THEN** blinkt die passende
