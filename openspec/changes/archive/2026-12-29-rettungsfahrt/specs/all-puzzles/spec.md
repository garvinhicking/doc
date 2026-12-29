# Spec Delta

## MODIFIED Requirements

### Requirement: Alle Aufgaben
Kein Minispiel und keine Aktion mit eigenem Ziel MUST in dieser Übersicht fehlen: Zahnprobleme, jedes Minispiel unter der Lupe, Hindernisse im Mund, Lampen, Lätzchen, Zahnspiegel, Begrüßungen, Überraschungen, Frisörwünsche, Bauchbeschwerden, alle Fälle der übrigen Berufe, das Rennen, die Rettungsfahrten und die Schlussspiele. Jedes Puzzle MUST für sich allein lösbar sein und nur diese Aufgabe stellen.

#### Scenario: Neue Aufgabe
- **WHEN** ein Beruf eine Aufgabe dazubekommt
- **THEN** erscheint sie auch hier, sonst schlägt ein Test fehl

#### Scenario: Minispiel öffnen
- **WHEN** ein Minispiel in der Liste angetippt wird
- **THEN** öffnet es sich sofort unter der Lupe, ohne die Schritte davor

#### Scenario: Überraschung endet von allein
- **WHEN** die Keime in der Übung entkommen
- **THEN** kommen sie wieder, bis sie gefangen sind

#### Scenario: Rettungsfahrt missglückt
- **WHEN** der Patient in der Übung zum Engel wird
- **THEN** gilt das Puzzle nicht als gelöst, und die Fahrt kann neu beginnen
