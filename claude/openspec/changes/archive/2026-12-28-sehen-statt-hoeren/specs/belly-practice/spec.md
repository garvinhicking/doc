## MODIFIED Requirements

### Requirement: Untersuchen
Das Stethoskop MUST je nach Stelle am Bauch andere Geräusche hören lassen und zeigen, wie nah das Problem ist. Das Röntgenbild MUST Verschlucktes sichtbar machen. Beide MUST beim Untersuchen einen Ring zeigen, der sich füllt.

#### Scenario: Spielfigur verschluckt
- **WHEN** der Bauch mit verschlucktem Gegenstand geröntgt wird
- **THEN** ist der Gegenstand im Magen zu erkennen

## ADDED Requirements

### Requirement: Abhören ohne Ton
Das Abhören MUST ohne Ton lösbar sein: Wellen um das Stethoskop SHALL schneller und kräftiger werden, je näher es der Stelle ist, und das Geräusch SHALL als Wort erscheinen, das mit der Nähe wächst. Die Darstellung MUST NOT die Stelle selbst oder die Richtung dorthin verraten.

#### Scenario: Näher kommen
- **WHEN** das Stethoskop sich einer noch nicht gefundenen Beschwerde nähert
- **THEN** steigt die gezeigte Nähe stetig an

#### Scenario: Weit weg
- **WHEN** das Stethoskop weit von jeder Beschwerde aufliegt
- **THEN** erscheint kein Geräuschwort

#### Scenario: Eine Beschwerde ist schon gefunden
- **WHEN** eine gefundene und eine noch nicht gefundene Beschwerde in Hörweite sind
- **THEN** gilt die gezeigte Nähe der noch nicht gefundenen

#### Scenario: Verschlucktes gehört
- **WHEN** etwas zu hören ist, das sich nur mit einem anderen Werkzeug finden lässt
- **THEN** sehen Wellen und Wort blasser aus, und kein Ring füllt sich

### Requirement: Genau hinhören
Gefunden MUST eine Beschwerde erst sein, wenn das Stethoskop etwa zwei Sekunden genau auf der Stelle bleibt. Die Stelle SHALL deutlich kleiner sein als bei den übrigen Werkzeugen und bei „Knifflig“ kleiner als bei „Leicht“. Verlässt das Stethoskop die Stelle, SHALL der Fortschritt nach und nach verloren gehen.

#### Scenario: Knapp daneben
- **WHEN** das Stethoskop nahe bei der Stelle, aber nicht auf ihr liegen bleibt
- **THEN** wird nichts gefunden, egal wie lange es dauert

#### Scenario: Kurz abgerutscht
- **WHEN** das Stethoskop nach einer Sekunde auf der Stelle für einen Augenblick abrutscht
- **THEN** ist ein Teil des Fortschritts noch da, und der Ring läuft sichtbar leer

#### Scenario: Weggegangen
- **WHEN** das Stethoskop länger als zwei Sekunden weg ist
- **THEN** beginnt das Dranbleiben von vorn
