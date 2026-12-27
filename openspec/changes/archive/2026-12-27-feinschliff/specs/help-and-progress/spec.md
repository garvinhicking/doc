# Spec Delta

## ADDED Requirements

### Requirement: Hilfe hat Vorrang
Wird Hilfe angefordert, MUST der Text sofort den nächsten Schritt nennen, auch wenn gerade ein Zahnfakt zu lesen ist.

#### Scenario: Fakt steht noch da
- **WHEN** direkt nach einer Heilung das Fragezeichen angetippt wird
- **THEN** ersetzt die Anleitung den Zahnfakt
