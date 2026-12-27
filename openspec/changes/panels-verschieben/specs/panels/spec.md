# Spec Delta

## Purpose

Lässt Kinder die Bedienfelder dorthin schieben, wo sie für ihre Hände und ihr Gerät am besten liegen.

## ADDED Requirements

### Requirement: Panels verschieben
Werkzeuge, Patientenanweisungen, Hinweiszettel und die Dauerwerkzeuge als Gruppe MUST oben links je einen kleinen Griff haben, an dem sie sich verschieben lassen. Ein Panel MUST dabei auf dem Bildschirm bleiben und an der neuen Stelle genauso funktionieren.

#### Scenario: Gruppe verschieben
- **WHEN** der Griff der Dauerwerkzeuge gezogen wird
- **THEN** bewegen sich alle vier gemeinsam und lassen sich an der neuen Stelle nehmen

#### Scenario: Über den Rand
- **WHEN** ein Panel über den Bildschirmrand gezogen wird
- **THEN** bleibt es am Rand stehen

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
