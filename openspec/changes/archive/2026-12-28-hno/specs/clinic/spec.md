# clinic

## ADDED Requirements

### Requirement: Erraten
Ein Schritt MAY verlangen, unter mehreren Bildern das richtige zu erraten, über eine oder mehrere Runden. Ein falsches Bild MUST NOT schaden, und der Hinweis SHALL wiederholt werden. Die Hilfe MUST das richtige Bild zeigen.

#### Scenario: Falsch geraten
- **WHEN** ein falsches Bild angetippt wird
- **THEN** bleibt die Runde offen, und der Hinweis kommt noch einmal
