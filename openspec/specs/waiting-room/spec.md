# waiting-room Specification

## Purpose

Zwischen zwei Besuchen suchen die Kinder selbst aus, wen sie als Nächstes behandeln.

## Requirements

### Requirement: Auswahl
Nach jedem Besuch MUST ein Wartezimmer mit drei verschiedenen Leuten erscheinen. Das Kind MUST durch Antippen wählen, wer drankommt. Der erste Besuch SHALL ohne Wartezimmer beginnen.

#### Scenario: Jemanden hereinholen
- **WHEN** jemand im Wartezimmer angetippt wird
- **THEN** beginnt der Besuch genau dieser Person mit genau diesen Beschwerden

#### Scenario: Zu zweit
- **WHEN** zwei Kinder abwechselnd spielen
- **THEN** wählt das Kind, das als Nächstes dran ist, und wird dabei mit Namen angesprochen

#### Scenario: Blaulicht
- **WHEN** beim Unfallchirurgen ein Eilfall gebracht wird
- **THEN** entfällt das Wartezimmer, und der Eilfall kommt sofort

### Requirement: Vorgeschmack
Jeder MUST sagen, was ihm fehlt, und SHALL aussehen wie später in der Behandlung. Hindernisse im Mund MUST schon zu sehen sein. Jeder der drei SHALL etwas anderes Albernes tun. Ist das Vorlesen an, MUST Frage und Beschwerden vorgelesen werden.

#### Scenario: Ente im Mund
- **WHEN** ein Gast eine Quietscheente im Mund hat
- **THEN** ist sie schon im Wartezimmer zu sehen, und er quietscht statt zu reden

### Requirement: Nicht gewählt
Wer nicht gewählt wird, MUST NOT verloren gehen, wenn es sich um eine Spaßfigur handelt: Sie SHALL später wiederkommen.

#### Scenario: Pirat bleibt sitzen
- **WHEN** ein Pirat im Wartezimmer sitzen bleibt
- **THEN** kann er bei einem späteren Besuch wieder erscheinen

### Requirement: Ruhe
Mit „Weniger wackeln“ SHALL im Wartezimmer nichts hüpfen. Hinter den Optionen MUST es anhalten.

#### Scenario: Weniger wackeln
- **WHEN** der Schalter an ist
- **THEN** bleiben alle auf ihren Stühlen sitzen
