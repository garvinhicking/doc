# read-aloud Specification

## Purpose

Kinder, die noch langsam lesen, hören die Hinweise und können ohne Hilfe von Erwachsenen spielen.

## Requirements

### Requirement: Hinweise hören
Gibt es eine deutsche Stimme auf dem Gerät, MUST das Spiel neue Hinweise vorlesen, sobald sie kurz stehen geblieben sind. Es SHALL einen Satz zu Ende sprechen, überholte Hinweise auslassen und denselben Hinweis oder Problemnamen nicht ständig wiederholen. Dringende Hinweise MUST laufende Sätze unterbrechen.

#### Scenario: Neuer Hinweis
- **WHEN** ein neuer Hinweis erscheint und stehen bleibt
- **THEN** wird er vorgelesen

#### Scenario: Schneller Wechsel
- **WHEN** mehrere Hinweise kurz hintereinander erscheinen
- **THEN** wird nur der letzte vorgelesen

#### Scenario: Dringend
- **WHEN** das falsche Werkzeug benutzt wird, während ein Zahnfakt vorgelesen wird
- **THEN** bricht der Fakt ab und die Korrektur wird vorgelesen

#### Scenario: Gleiches Problem
- **WHEN** am selben Problem das nächste Werkzeug dran ist
- **THEN** wird nur der neue Teil vorgelesen

#### Scenario: Laute des Patienten
- **WHEN** der Zettel nur einen Laut des Patienten zeigt
- **THEN** bleibt die Stimme still

### Requirement: Noch einmal hören
Antippen des Hinweiszettels MUST den aktuellen Hinweis sofort vorlesen, auch in der Stufe ohne Vorlesen, aber nicht bei ausgeschaltetem Ton.

#### Scenario: Zettel antippen
- **WHEN** der Zettel angetippt wird
- **THEN** wird er vorgelesen und das Werkzeug bleibt, wo es ist

### Requirement: Nur Stimmen auf dem Gerät
Das Spiel MUST NOT Stimmen benutzen, die Text an einen Server schicken. Ohne passende Stimme MUST es ohne Vorlesen und ohne die zusätzliche Tonstufe laufen.

#### Scenario: Stimme kommt spät
- **WHEN** das Gerät seine Stimmen erst nach dem Start liefert
- **THEN** beginnt das Vorlesen nach der nächsten Berührung

#### Scenario: Nur Online-Stimme
- **WHEN** der Browser nur eine deutsche Online-Stimme anbietet
- **THEN** wird nichts vorgelesen

### Requirement: Verständlich
Während die Stimme spricht, SHALL die Musik leiser sein.

#### Scenario: Musik tritt zurück
- **WHEN** ein Hinweis vorgelesen wird
- **THEN** ist die Musik leiser und danach wieder normal
