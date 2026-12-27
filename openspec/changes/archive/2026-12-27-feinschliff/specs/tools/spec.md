# Spec Delta

## MODIFIED Requirements

### Requirement: Tablettwechsel
Pfeile an beiden Enden des Tabletts MUST zum vorigen und nächsten Tablett blättern, nach dem letzten folgt das erste. Der Name des Tabletts SHALL während der Behandlung sichtbar sein. Ein aktives Werkzeug MUST beim Blättern in der Hand bleiben.

#### Scenario: Weiterblättern
- **WHEN** viermal vorwärts geblättert wird
- **THEN** liegt wieder das erste Tablett da und das aktive Werkzeug ist unverändert

#### Scenario: Fremdes Werkzeug ablegen
- **WHEN** das aktive Werkzeug nicht auf dem sichtbaren Tablett liegt
- **THEN** wird das Namensschild zur Ablage, und kurzes Antippen legt das Werkzeug zurück

#### Scenario: Finger liegt auf dem Schild
- **WHEN** der Finger beim Arbeiten an Zunge oder Lippen auf dem Schild liegt
- **THEN** bleibt das Werkzeug in der Hand

#### Scenario: Neuer Patient
- **WHEN** ein neuer Patient kommt
- **THEN** liegt das erste Tablett bereit
