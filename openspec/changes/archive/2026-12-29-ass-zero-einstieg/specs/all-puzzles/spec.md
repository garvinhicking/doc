# Spec Delta

## ADDED Requirements

### Requirement: Ass Zero mit Vorbereitung
Neben dem reinen Rennen MUST es einen Eintrag geben, der ohne Bauchbeschwerden mit dem Auseinanderziehen der Backen beginnt. Danach MUST Gleitgel, Licht und das Rennen folgen. Als gelöst gilt er erst nach dem Rennen.

#### Scenario: Öffnen
- **WHEN** `?puzzle=race/prep` geöffnet wird
- **THEN** ist das Auseinanderziehen der Backen der erste Schritt

#### Scenario: Vorbereitet
- **WHEN** das Licht an ist
- **THEN** beginnt „Ass Zero“ mit demselben Patienten

### Requirement: Links zum Teilen
Am Ende der Liste MUST ein aufklappbarer Abschnitt die Adresse des Startbilds und jedes Puzzles zeigen, jeweils mit einem Knopf zum Teilen. Er MUST das Teilen-Menü des Geräts öffnen oder, wenn es keines gibt, den Link kopieren und das anzeigen. Die Adressen MUST NOT andere Zusätze der eigenen Adresse enthalten.

#### Scenario: Ohne Teilen-Menü
- **WHEN** „Teilen“ angetippt wird und das Gerät kein Teilen-Menü hat
- **THEN** ist der Link kopiert, und der Knopf sagt „Kopiert!“

#### Scenario: Abgebrochen
- **WHEN** das Teilen-Menü geschlossen wird, ohne zu teilen
- **THEN** wird nichts kopiert
