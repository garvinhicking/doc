## MODIFIED Requirements

### Requirement: Immer lösbar
Jede Behandlung MUST jederzeit zu Ende geführt werden können. Es gibt kein Verlieren.

#### Scenario: Automatisch spielen
- **WHEN** ein automatischer Spieler nur dem Hilfe-Hinweis folgt
- **THEN** heilt er den Patienten bei jedem getesteten Seed in höchstens sieben Minuten Spielzeit

## ADDED Requirements

### Requirement: Zeit für jeden Schritt
Jeder Schritt MUST lange genug dauern, um seine Wirkung zu erleben: Bohren, Füllen, Kratzen und Bürsten etwa eine Viertelminute, alles Übrige etwa fünf bis zehn Sekunden. Die Dauer MUST in allen Stufen gleich sein.

#### Scenario: Sehr leicht
- **WHEN** derselbe Schritt bei „Sehr leicht“ und bei „Leicht“ gleich gut ausgeführt wird
- **THEN** dauert er gleich lang

### Requirement: Spröde Lippen sehen aus wie Haut
Spröde und trockene Stellen MUST genau auf den Lippen liegen, bei offenem und geschlossenem Mund und jeder Stimmung, und wie blasse, lose Haut aussehen.

#### Scenario: Mund geht auf
- **WHEN** der Mund mit spröden Lippen auf- oder zugeht
- **THEN** wandern die Hautfetzen mit den Lippen mit
