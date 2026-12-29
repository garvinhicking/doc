# Spec Delta

## ADDED Requirements

### Requirement: Weitere Tests
Die HNO-Praxis MUST Fiebermessen im Ohr, Piep-Test, Trommelfell-Test, Geschmackstest und Rachenabstrich anbieten. Töne MUST man auch sehen können.

#### Scenario: Fieber
- **WHEN** das Ohrthermometer piept
- **THEN** zeigt es ein Bild, das wiedererkannt wird, und die Stirn wird gekühlt

#### Scenario: Piep-Test
- **WHEN** der Tonring den Knopf erreicht und gedrückt wird
- **THEN** zählt der Ton; zu früh oder zu spät MUST NOT schaden

#### Scenario: Trommelfell
- **WHEN** der Regler den Gipfel der Kurve trifft
- **THEN** schwingt das Trommelfell am besten

#### Scenario: Geschmack
- **WHEN** ein Tropfen auf der Zunge liegt
- **THEN** verrät das Gesicht, ob er sauer, süß, salzig oder bitter ist

#### Scenario: Abstrich
- **WHEN** beide Mandeln abgetupft sind
- **THEN** kommt das Stäbchen in ein Röhrchen
