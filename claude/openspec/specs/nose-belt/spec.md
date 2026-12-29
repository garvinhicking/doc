# nose-belt Specification

## Purpose

Beschreibt das Minispiel Nasen-Fließband, bei dem vorbeifahrende Köpfe schnell die passende Nase bekommen.

## Requirements

### Requirement: Passende Nase
Jeder Kopf MUST zeigen, welche Nase er bestellt hat. Aufsetzen MUST durch Ziehen und durch Antippen von Nase und Kopf gehen. Die richtige Nase MUST Punkte geben, mehrere richtige hintereinander SHALL Bonus geben.

#### Scenario: Richtig
- **WHEN** ein Kopf die bestellte Nase bekommt
- **THEN** jubelt er und fährt mit Punkten weiter

#### Scenario: Falsch
- **WHEN** ein Kopf eine andere Nase bekommt
- **THEN** behält er sie, wundert sich komisch, und es kostet keine Punkte

### Requirement: Tempo
Das Band MUST mit der Zeit schneller werden, bei „Leicht“ langsamer als bei „Knifflig“. Zu jeder Zeit MUST jeder Kopf mit einem Finger erreichbar sein, und die bestellte Nase MUST bereitliegen, solange er auf dem Band ist.

#### Scenario: Immer machbar
- **WHEN** ein Testspieler jede Nase in ruhigem Tempo aufsetzt
- **THEN** erreicht er bei jedem Zufallswert drei Sterne

### Requirement: Ohne Nase
Fährt ein Kopf ohne Nase durch, MUST er eine Karotte bekommen und fröhlich weiterfahren. Die Serie SHALL dann neu beginnen.

#### Scenario: Verpasst
- **WHEN** ein Kopf das Ende des Bandes ohne Nase erreicht
- **THEN** ploppt eine Karotte an, und es kostet keine Punkte

### Requirement: Ende
Das Spiel SHALL etwa 50 Sekunden dauern und MUST immer mit mindestens einem Stern enden.

#### Scenario: Nichts getan
- **WHEN** niemand eine Nase aufsetzt
- **THEN** endet das Spiel mit einem Stern und lauter Karottennasen
