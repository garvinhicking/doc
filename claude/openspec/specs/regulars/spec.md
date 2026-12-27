# regulars Specification

## Purpose

Sorgt in langen Runden für Steigerung und für Wiedersehen mit bekannten Gesichtern.

## Requirements

### Requirement: Härtefälle
Ab dem fünften Patienten SHALL gelegentlich ein Härtefall mit sechs oder sieben verschiedenen Problemen kommen, höchstens jeder vierte Patient. Das Spiel MUST ihn ankündigen und am Ende loben.

#### Scenario: Ankündigung
- **WHEN** ein Härtefall eintritt
- **THEN** nennt das Spiel die Zahl der Baustellen

#### Scenario: Abstand
- **WHEN** gerade ein Härtefall behandelt wurde
- **THEN** sind die nächsten drei Patienten keine Härtefälle

### Requirement: Stammpatienten
Geheilte Menschen SHALL später in derselben Runde wiederkommen können, frühestens nach drei anderen Patienten. Aussehen und Name MUST gleich bleiben, die Zahnprobleme MUST andere sein als beim letzten Besuch.

#### Scenario: Wiedersehen
- **WHEN** ein Stammpatient eintritt
- **THEN** begrüßt das Spiel ihn mit seinem Namen

#### Scenario: Eigener Name
- **WHEN** ein neuer Mensch kommt
- **THEN** trägt er keinen Namen, den in dieser Runde schon jemand hat
