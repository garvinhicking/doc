# Spec Delta

## Purpose

Kinder, die noch langsam lesen, hören die Hinweise und können ohne Hilfe von Erwachsenen spielen.

## ADDED Requirements

### Requirement: Hinweise hören
Gibt es eine deutsche Stimme auf dem Gerät, MUST das Spiel neue Hinweise vorlesen, sobald sie kurz stehen geblieben sind. Es SHALL einen Satz zu Ende sprechen, überholte Hinweise auslassen und denselben Hinweis nicht ständig wiederholen.

#### Scenario: Neuer Hinweis
- **WHEN** ein neuer Hinweis erscheint und stehen bleibt
- **THEN** wird er vorgelesen

#### Scenario: Schneller Wechsel
- **WHEN** mehrere Hinweise kurz hintereinander erscheinen
- **THEN** wird nur der letzte vorgelesen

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

#### Scenario: Nur Online-Stimme
- **WHEN** der Browser nur eine deutsche Online-Stimme anbietet
- **THEN** wird nichts vorgelesen

### Requirement: Verständlich
Während die Stimme spricht, SHALL die Musik leiser sein.

#### Scenario: Musik tritt zurück
- **WHEN** ein Hinweis vorgelesen wird
- **THEN** ist die Musik leiser und danach wieder normal
