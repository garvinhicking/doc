# diagnosis Specification

## Purpose

Lässt Kinder bei „Knifflig“ selbst herausfinden, was dem Patienten fehlt und welches Werkzeug hilft.

## Requirements

### Requirement: Zahn untersuchen
Ohne Werkzeug in der Hand MUST ein Tippen auf einen kranken Zahn, die Zunge oder die Lippen zeigen, was der Patient dort spürt. Hilfe und Anleitung SHALL sich danach auf diese Stelle beziehen.

#### Scenario: Kranker Zahn
- **WHEN** ein kranker Zahn bei offenem Mund ohne Werkzeug angetippt wird
- **THEN** beschreibt der Patient seine Beschwerde und die Hilfe zeigt diesen Zahn

#### Scenario: Gesunder Zahn
- **WHEN** ein gesunder Zahn angetippt wird
- **THEN** heißt es, dass dieser Zahn gesund ist

### Requirement: Rätsel bei Knifflig
Bei „Knifflig“ MUST die Anleitung Problem und Werkzeug verschweigen, bis das Kind Hilfe holt, das richtige Werkzeug am Zahn ansetzt oder am selben Schritt zweimal das falsche probiert hat. Stattdessen SHALL sie Beschwerde oder Spur nennen.

#### Scenario: Nächster Schritt
- **WHEN** bei „Knifflig“ ein Schritt an einem kranken Zahn ansteht
- **THEN** nennt die Anleitung weder Problem noch Werkzeug

#### Scenario: Durchprobieren
- **WHEN** das richtige Werkzeug nur in der Hand liegt
- **THEN** verrät die Anleitung das nicht

#### Scenario: Zweimal falsch
- **WHEN** am selben Schritt zum zweiten Mal ein falsches Werkzeug probiert wird
- **THEN** nennt die Anleitung das richtige

### Requirement: Lob für die Diagnose
Beginnt ein Kind bei „Knifflig“ die Behandlung eines Zahns ohne Hilfe und ohne Fehlversuch mit dem richtigen Werkzeug, SHALL das Spiel die Diagnose loben und das Problem nennen.

#### Scenario: Selbst erkannt
- **WHEN** das erste Werkzeug an einem Zahn ohne Hilfe stimmt
- **THEN** erscheint ein Lob mit dem Namen des Problems
