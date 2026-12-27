# Spec Delta

## MODIFIED Requirements

### Requirement: Werkzeugregal auf Handys
Auf Handys im Querformat MUST statt des Tabletts am unteren Rand rechts direkt neben dem Gesicht ein Regal stehen, das alle vier Tabletts untereinander zeigt und senkrecht scrollt. Antippen oder seitliches Herausziehen SHALL ein Werkzeug nehmen, senkrechtes Wischen MUST NOT eines nehmen.

#### Scenario: Scrollen
- **WHEN** ein Finger auf einem Werkzeug senkrecht wischt
- **THEN** bewegt sich das Regal und kein Werkzeug wird genommen

#### Scenario: Herausziehen
- **WHEN** ein Finger ein Werkzeug zur Seite aus dem Regal zieht
- **THEN** liegt es in der Hand und kann in derselben Bewegung benutzt werden

#### Scenario: Zweiter Finger
- **WHEN** ein zweiter Finger das Regal wischt, während der erste arbeitet
- **THEN** scrollt es und das Werkzeug in der Hand bleibt

#### Scenario: Ablegen
- **WHEN** der Platz des benutzten Werkzeugs aus dem Bild gescrollt ist
- **THEN** erscheint unten im Regal ein Feld, das es zurücklegt

#### Scenario: Kurzer Weg
- **WHEN** die Behandlung läuft
- **THEN** liegt das Regal zwischen Gesicht und Anweisungen, die ganz außen stehen
