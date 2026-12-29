# Spec Delta

## ADDED Requirements

### Requirement: Alle raus
Im Wartezimmer MUST ein kleiner Knopf „Alle raus!“ alle drei durch neue Leute ersetzen. Er MUST NOT jemanden drannehmen. Hinausgeschickte Spaßfiguren SHALL später wiederkommen.

#### Scenario: Durchtauschen
- **WHEN** „Alle raus!“ angetippt wird
- **THEN** gehen alle drei, und drei andere setzen sich

#### Scenario: Schon gewählt
- **WHEN** gerade jemand gewählt wurde
- **THEN** bewirkt der Knopf nichts mehr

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

## MODIFIED Requirements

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
