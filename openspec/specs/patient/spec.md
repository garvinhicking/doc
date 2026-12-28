# patient Specification

## Purpose

Beschreibt die Figur auf dem Behandlungsstuhl: wie sie aussieht, was sie fühlt und wie sie das zeigt.

## Requirements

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

### Requirement: Gefühle
Der Patient MUST immer genau ein vorherrschendes Gefühl haben: ruhig, ängstlich, erleichtert, traurig, wütend, gekitzelt oder jubelnd. Das Gefühl folgt aus Angstwert und letzten Ereignissen.

#### Scenario: Angst steigt
- **WHEN** ein Werkzeug falsch angewendet wird
- **THEN** steigt der Angstwert und der Patient zeigt Angst, Trauer oder Wut

#### Scenario: Erleichterung
- **WHEN** ein Zahn fertig behandelt ist
- **THEN** sinkt der Angstwert und der Patient zeigt für kurze Zeit Erleichterung

#### Scenario: Beruhigen
- **WHEN** die Anweisung "Alles ist gut" gegeben wird
- **THEN** sinkt der Angstwert

#### Scenario: Augen zu beim Bohren
- **WHEN** gebohrt wird und der Patient die Augen auf Anweisung geschlossen hat
- **THEN** steigt die Angst nicht, bei offenen Augen dagegen spürbar

### Requirement: Lebendige Figur
Der Patient SHALL auch ohne Eingabe leben: Er blinzelt, bewegt den Kopf leicht und folgt dem Werkzeug mit den Augen. Bei Angst erscheinen Schweißperlen und aufgerissene Augen.

#### Scenario: Blinzeln
- **WHEN** zehn Sekunden Spielzeit ohne Eingabe vergehen
- **THEN** hat der Patient mindestens einmal geblinzelt

### Requirement: Sabber
Bei offenem Mund SHALL sich Speichel sammeln. Ab einem Schwellwert MUST er sichtbar fließen, bis er abgesaugt oder geschluckt wird.

#### Scenario: Schlucken
- **WHEN** der Speichel fließt und "Schlucken" angewiesen wird
- **THEN** sinkt der Speichel deutlich und fließt nicht mehr

#### Scenario: Absaugen
- **WHEN** der Schlürfi im offenen Mund benutzt wird
- **THEN** sinkt der Speichel stetig

### Requirement: Passende Merkmale
Bärte MUST nur bei Männern vorkommen, Piercings nur bei Erwachsenen. Geschminkt sind nur Frauen, Kinder SHALL stattdessen Pflaster, Haarspange oder Kinderschminke tragen können.

#### Scenario: Kinder
- **WHEN** ein Kind erzeugt wird
- **THEN** hat es weder Bart, Piercing noch weißes Haar

### Requirement: Schräge Köpfe
Kein Kopf SHALL symmetrisch sein: Jeder ist geneigt und hat ungleich große Augen auf verschiedener Höhe. Es MUST mindestens fünf deutlich verschiedene Umrisse geben. Kinder MUST an größeren Augen und kürzerem, runderem Kopf erkennbar sein.

#### Scenario: Schief, aber spielbar
- **WHEN** Köpfe für viele Seeds erzeugt werden
- **THEN** sind alle geneigt, und jedes Auge reagiert genau dort, wo es gezeichnet ist

#### Scenario: Kind und Erwachsener
- **WHEN** ein Kind mit einem Erwachsenen verglichen wird
- **THEN** hat das Kind die größeren Augen und den kürzeren Oberkopf

### Requirement: Eigener Zahnschmelz
Zähne MUST rund wirken und vom Zahnfleisch zur Kante einen weichen Farbverlauf und feine Strukturen haben. Stärke und Ton MUST je Patient verschieden sein und bei demselben Patienten gleich bleiben. Bei Kindern SHALL beides im Schnitt schwächer sein als bei Erwachsenen. Geheilte Zähne SHALL heller sein.

#### Scenario: Verschiedene Patienten
- **WHEN** viele Patienten verglichen werden
- **THEN** unterscheiden sich Stärke und Ton ihrer Zähne

#### Scenario: Unter der Lupe
- **WHEN** ein Zahn unter der Lupe liegt
- **THEN** sind Wachstumslinien, Poren und Furchen in seinem Ton zu sehen
