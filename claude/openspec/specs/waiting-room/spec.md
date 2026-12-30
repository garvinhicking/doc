# waiting-room Specification

## Purpose

Zwischen zwei Besuchen suchen die Kinder selbst aus, wen sie als Nächstes behandeln.

## Requirements

### Requirement: Auswahl
Beim Facharzt MUST nach jedem Besuch ein Wartezimmer mit drei verschiedenen Leuten erscheinen. Das Kind MUST durch Antippen wählen, wer drankommt. Der erste Besuch SHALL dort ohne Wartezimmer beginnen.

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
Wer nicht gewählt wird, MUST beim nächsten Mal mit demselben Aussehen und denselben Beschwerden auf demselben Platz sitzen. Nur auf den frei gewordenen Platz MUST jemand Neues kommen.

#### Scenario: Zwei bleiben
- **WHEN** jemand gewählt wurde und das Wartezimmer nach dem Besuch wieder erscheint
- **THEN** sitzen die beiden anderen auf ihren Plätzen, und genau eine Person ist neu

#### Scenario: Pirat bleibt sitzen
- **WHEN** ein Pirat im Wartezimmer sitzen bleibt
- **THEN** sitzt er beim nächsten Mal wieder da, und kein zweiter Pirat kommt dazu

#### Scenario: Blaulicht dazwischen
- **WHEN** ein Eilfall ohne Wartezimmer behandelt wurde
- **THEN** warten danach noch dieselben Leute

### Requirement: Ruhe
Mit „Weniger wackeln“ SHALL im Wartezimmer nichts hüpfen. Hinter den Optionen MUST es anhalten.

#### Scenario: Weniger wackeln
- **WHEN** der Schalter an ist
- **THEN** bleiben alle auf ihren Stühlen sitzen

### Requirement: Alle raus
Im Wartezimmer MUST ein kleiner Knopf „Alle raus!“ alle drei durch neue Leute ersetzen. Er MUST NOT jemanden drannehmen. Die Abgänge SHALL verschieden sein: davonhüpfen, nach oben aus dem Bild schießen, umfallen und wegkriechen oder mit Flügeln aufsteigen. Dabei MUST NOT das Bild flackern. Hinausgeschickte Spaßfiguren SHALL später wiederkommen.

#### Scenario: Durchtauschen
- **WHEN** „Alle raus!“ angetippt wird
- **THEN** gehen alle drei, und drei andere setzen sich

#### Scenario: Schon gewählt
- **WHEN** gerade jemand gewählt wurde
- **THEN** bewirkt der Knopf nichts mehr

#### Scenario: Kein Flackern
- **WHEN** alle draußen sind und neue Leute kommen
- **THEN** sind die Stühle durchgehend zu sehen, und niemand erscheint kurz unfertig auf seinem Platz

#### Scenario: Weniger wackeln
- **WHEN** „Weniger wackeln“ an ist
- **THEN** wechseln die Leute ohne Abgang

### Requirement: Plätze bleiben gespeichert
Wer wartet, MUST je Beruf auf dem Gerät gespeichert sein, ohne Namen der Kinder. Unlesbare oder veraltete Daten MUST NOT stören, dann kommen neue Leute. Ohne Speicher SHALL es bis zum Neuladen gelten. Übungen in „Alle Puzzles“ MUST NOT die Plätze ändern.

#### Scenario: Neu geladen
- **WHEN** die Seite neu geladen und ein Besuch im selben Beruf beendet wird
- **THEN** sitzen die Gespeicherten wieder auf ihren Plätzen

#### Scenario: Anderer Beruf
- **WHEN** ein anderer Beruf gespielt wird
- **THEN** warten dort eigene Leute

#### Scenario: Kaputte Daten
- **WHEN** der gespeicherte Stand unlesbar ist
- **THEN** erscheinen drei neue Leute
