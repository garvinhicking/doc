## ADDED Requirements

### Requirement: Symbol auf dem Zettel
Steht in einem Besuch ein nächster Schritt an, MUST der Zettel neben dem Text immer ein Bild davon zeigen: das Gerät, die Anweisung, die Blickrichtung, die Lampe, das Lätzchen oder einen Finger. Nennt der Zettel bei „Knifflig“ die Lösung nicht, MUST dort ein Fragezeichen stehen, bis Hilfe angetippt wird. In Rennen und Minispielen gibt es kein Symbol.

#### Scenario: Gerät
- **WHEN** als Nächstes gebohrt werden muss
- **THEN** zeigt der Zettel den Bohrer, auch während dort gerade etwas anderes zu lesen ist

#### Scenario: Anweisung
- **WHEN** der Mund zuerst aufgehen muss
- **THEN** zeigt der Zettel das Bild des Knopfs „Aaah machen“

#### Scenario: Knifflig
- **WHEN** bei „Knifflig“ noch nicht verraten ist, was hilft
- **THEN** zeigt der Zettel ein Fragezeichen
