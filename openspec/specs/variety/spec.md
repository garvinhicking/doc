# variety Specification

## Purpose

Sorgt dafür, dass sich das Spiel lange nicht wiederholt.

## Requirements

### Requirement: Zuletzt Gespieltes später
Beschwerden, Wünsche, Zahnprobleme, Ärzte im Krankenhaus und Schlussspiele MUST so ausgewählt werden, dass noch nie Gespieltes zuerst kommt und danach das, was am längsten her ist. Wer neu ins Wartezimmer kommt, SHALL möglichst nichts mitbringen, was der aktuelle Patient oder die anderen Wartenden haben. Wer schon wartet, MUST seine Beschwerden behalten. Die Reihenfolge MUST NOT vorhersehbar sein.

#### Scenario: Noch nie gespielt
- **WHEN** es in einer Praxis noch nie Gespieltes gibt
- **THEN** kommt es vor allem, was schon dran war

#### Scenario: Gerade gespielt
- **WHEN** eine Aufgabe geschafft ist
- **THEN** kommt sie erst wieder, wenn die meisten anderen dran waren

#### Scenario: Auch einzeln
- **WHEN** eine Aufgabe in „Alle Puzzles“ geschafft wird
- **THEN** zählt sie als gerade gespielt

#### Scenario: Wartezimmer
- **WHEN** jemand neu ins Wartezimmer kommt und noch genug andere Aufgaben übrig sind
- **THEN** bringt er andere mit als die Wartenden und der aktuelle Patient

### Requirement: Merken
Das Gedächtnis MUST auf dem Gerät bleiben, auch nach dem Neuladen, und für Krankenhaus und Facharzt gemeinsam gelten. Ohne Speicher MUST das Spiel trotzdem funktionieren.

#### Scenario: Neu geladen
- **WHEN** das Spiel neu geöffnet wird
- **THEN** ist zuletzt Gespieltes noch bekannt

#### Scenario: Krankenhaus
- **WHEN** etwas beim Facharzt gespielt wurde
- **THEN** kommt es bei neu Ankommenden im Krankenhaus auch erst später wieder
