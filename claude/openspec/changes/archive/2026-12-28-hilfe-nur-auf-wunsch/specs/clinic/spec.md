## MODIFIED Requirements

### Requirement: Schwierigkeit
Bei „Leicht“ SHALL die Leiste nur Werkzeuge zeigen, die für die Stelle gebraucht werden, und der Zettel den nächsten Schritt nennen. Bei „Knifflig“ SHALL die Leiste zusätzliche Werkzeuge enthalten und der Zettel das passende Werkzeug nur auf Wunsch verraten. Ist das richtige Werkzeug in der Hand, MUST auch bei „Knifflig“ zu sehen sein, was damit zu tun ist.

#### Scenario: Knifflige Leiste
- **WHEN** eine Stelle bei „Knifflig“ geöffnet wird
- **THEN** liegen auch Werkzeuge bereit, die hier nicht helfen

#### Scenario: Richtiges Werkzeug bei „Knifflig“
- **WHEN** bei „Knifflig“ das richtige Werkzeug genommen wird
- **THEN** nennt der Zettel den Schritt, und die Stellen sind markiert

## REMOVED Requirements

### Requirement: Nicht steckenbleiben
**Reason**: Hilfe soll nur kommen, wenn sie gewünscht ist.
**Migration**: „?“ antippen oder die Hilfe in den Optionen einschalten.
