# panels Specification

## Purpose

Lässt Kinder die Bedienfelder dorthin schieben, wo sie für ihre Hände und ihr Gerät am besten liegen.

## Requirements

### Requirement: Panels verschieben
Werkzeuge, Patientenanweisungen, Hinweiszettel und die Dauerwerkzeuge als Gruppe MUST oben links je einen kleinen Griff haben, an dem sie sich verschieben lassen. Ein Panel MUST dabei auf dem Bildschirm bleiben und an der neuen Stelle genauso funktionieren.

#### Scenario: Gruppe verschieben
- **WHEN** der Griff der Dauerwerkzeuge gezogen wird
- **THEN** bewegen sich alle vier gemeinsam und lassen sich an der neuen Stelle nehmen

#### Scenario: Über den Rand
- **WHEN** ein Panel über den Bildschirmrand gezogen wird
- **THEN** bleibt es am Rand stehen

#### Scenario: Ecke mit Zähler und Hilfe
- **WHEN** ein Panel in die Ecke mit Zähler und Hilfe gezogen wird
- **THEN** weicht es aus oder wird kürzer, und alle Knöpfe bleiben erreichbar

#### Scenario: Vorbereitung und Stromausfall
- **WHEN** Lampen zu sehen sind
- **THEN** stehen alle Panels am ursprünglichen Platz, damit Schalter und Lätzchen frei bleiben

#### Scenario: Abbruch
- **WHEN** das System die Berührung beim Ziehen abbricht
- **THEN** bleibt das Panel, wo es vorher war

#### Scenario: Regal auf der anderen Seite
- **WHEN** das Werkzeugregal links vom Gesicht steht
- **THEN** werden Werkzeuge nach rechts herausgezogen

### Requirement: Anordnung merken
Die Anordnung MUST nach einem Neuladen erhalten bleiben, getrennt für Handy- und Tabletansicht. Zweimaliges Tippen auf einen Griff SHALL das Panel zurückstellen. Ohne Speicher MUST das Verschieben bis zum Neuladen funktionieren.

#### Scenario: Neu laden
- **WHEN** ein Panel verschoben und das Spiel neu geladen wird
- **THEN** steht es wieder an der gewählten Stelle

#### Scenario: Zurückstellen
- **WHEN** zweimal schnell auf den Griff getippt wird
- **THEN** steht das Panel wieder am ursprünglichen Platz
