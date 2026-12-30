# Spec Delta

## ADDED Requirements

### Requirement: Link
Eine Adresse mit `?puzzle=` und der festen Kennung MUST dieses Puzzle ohne Umweg öffnen. Eine unbekannte Kennung MUST zum Startbild führen. „Hauptmenü“ MUST auch von dort zum Startbild führen.

#### Scenario: Ass Zero verlinkt
- **WHEN** die Adresse mit `?puzzle=race/race` geöffnet wird
- **THEN** beginnt „Ass Zero“, und die Leiste zeigt seinen Namen

#### Scenario: Unbekannte Kennung
- **WHEN** es die Kennung nicht gibt
- **THEN** erscheint das Startbild

#### Scenario: Weiterblättern nach einem Link
- **WHEN** nach dem Öffnen über einen Link weitergeblättert und neu geladen wird
- **THEN** erscheint das zuletzt gezeigte Puzzle, und die Adresse passt dazu
