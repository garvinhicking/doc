# celebration Specification

## Purpose

Belohnt jede abgeschlossene Behandlung mit einem übertriebenen Fest und führt zum nächsten Patienten.

## Requirements

### Requirement: Freude nach jedem Zahn
Nach jedem geheilten Zahn SHALL der Patient sich kurz freuen und der Zahn funkeln.

#### Scenario: Zahn geheilt
- **WHEN** der letzte Schritt an einem Zahn endet
- **THEN** funkelt der Zahn und der Patient wirkt erleichtert

### Requirement: Gewinnanimation
Sind alle Probleme behandelt, MUST das Fest beginnen: Konfetti fällt, eine Discokugel erscheint, die Zähne strahlen, der Patient grinst und reißt die Arme hoch.

#### Scenario: Letzter Zahn
- **WHEN** der letzte Zahn geheilt ist
- **THEN** beginnt das Fest innerhalb von zwei Sekunden und Werkzeuge sind gesperrt

### Requirement: Nächster Patient
Nach mindestens drei Sekunden Fest SHALL ein Knopf zum nächsten Patienten erscheinen.

#### Scenario: Weiter
- **WHEN** der Knopf angetippt wird
- **THEN** verabschiedet sich der alte Patient sichtbar und es kommt ein neuer Patient mit ausgeschalteten Lampen und neuen Problemen

### Requirement: Stimme zum Schluss
Beginnt beim Zahnarzt das Fest, MUST nach dem Tusch eine zufällige Aufnahme aus `src/audio/Ende` erklingen, auch im Krankenhaus und bei einzelnen Puzzles.

#### Scenario: Alles geheilt
- **WHEN** der letzte Zahn geheilt ist und das Fest beginnt
- **THEN** erklingt genau eine Aufnahme
