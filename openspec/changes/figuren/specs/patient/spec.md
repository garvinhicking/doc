# Spec Delta

## MODIFIED Requirements

### Requirement: Zufälliges Aussehen
Jeder Patient MUST aus dem Seed ein Aussehen erhalten: Typ (Junge, Mädchen, Mann, Frau), Hautfarbe, Frisur, Haarfarbe, Augenfarbe, Augenform, Brauenform, Brauenfarbe, Schminke, Ohrringe, Bart, Kette, Piercing, Zahnform, Kopfform und Hintergrundfarbe.

#### Scenario: Vielfalt
- **WHEN** Patienten für viele Seeds erzeugt werden
- **THEN** kommt jeder Typ und jeder Wert jedes Merkmals vor

#### Scenario: Nächster Patient
- **WHEN** ein Patientenwechsel stattfindet
- **THEN** unterscheidet sich der neue Patient sichtbar vom vorherigen

#### Scenario: Haare und Hintergrund
- **WHEN** ein Patient erzeugt wird
- **THEN** hebt sich die Haarfarbe deutlich von der Hintergrundfarbe ab

## ADDED Requirements

### Requirement: Passende Merkmale
Bärte MUST nur bei Männern vorkommen, Piercings nur bei Erwachsenen. Schminke MUST bei Jungen und Männern NOT vorkommen.

#### Scenario: Kinder
- **WHEN** ein Kind erzeugt wird
- **THEN** hat es weder Bart noch Piercing

### Requirement: Schräge Köpfe
Kein Kopf SHALL symmetrisch sein: Jeder ist geneigt und hat ungleich große Augen. Kinder MUST an größeren Augen und kürzerem, runderem Kopf erkennbar sein.

#### Scenario: Schief, aber spielbar
- **WHEN** Köpfe für viele Seeds erzeugt werden
- **THEN** sind alle geneigt, und die gezeichneten Augen liegen im Trefferbereich der Augen

#### Scenario: Kind und Erwachsener
- **WHEN** ein Kind mit einem Erwachsenen verglichen wird
- **THEN** hat das Kind die größeren Augen und den kürzeren Oberkopf
