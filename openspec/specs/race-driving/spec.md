# race-driving Specification

## Purpose

Regelt das Fahren in „Ass Zero“: Lenken, Tempo, Zusammenstöße, Ziel und Wechsel zu zweit.

## Requirements

### Requirement: Lenken
Der Lichtpunkt MUST sich durch Ziehen an beliebiger Stelle des Tunnels und mit den Pfeiltasten nach links, rechts, oben und unten lenken lassen und ohne Lenken langsam zur Mitte zurücktreiben. Kurven SHALL ihn nach außen drücken.

#### Scenario: Loslassen
- **WHEN** der Lichtpunkt am Rand ist und auf gerader Strecke niemand lenkt
- **THEN** treibt er in die Mitte zurück

### Requirement: Gas und Bremse
Gas und Bremse MUST das Tempo in einem kleinen Bereich verändern. Die Fahrt MUST NOT stehen bleiben.

#### Scenario: Dauerbremsen
- **WHEN** ununterbrochen gebremst wird
- **THEN** geht es langsam, aber stetig weiter

### Requirement: Zusammenstoß
Bei einem Zusammenstoß mit Polyp oder Wand MUST der Lichtpunkt kurz blinken und langsam wieder anfahren. Solange er blinkt, MUST NOT ein weiterer Zusammenstoß zählen. Niemand scheidet aus.

#### Scenario: Polyp getroffen
- **WHEN** der Lichtpunkt einen Polypen trifft
- **THEN** blinkt er, wird langsam und fährt von selbst wieder an

### Requirement: Polypen abknipsen
Mit der Schlinge MUST sich ein Polyp abknipsen lassen, solange er kurz vor der Kamera ist. Das MUST Punkte geben und einen Zusammenstoß mit ihm verhindern. Bloßes Dauertippen MUST NOT zum Ziel führen. Ein Fehlversuch MUST NOT bremsen, die Schlinge SHALL danach kurz brauchen, bis sie wieder bereit ist.

#### Scenario: Rechtzeitig
- **WHEN** die Schlinge ausgelöst wird, während ein Polyp in Reichweite ist
- **THEN** ist der Polyp eingesammelt, und die Fahrt geht ungebremst weiter

#### Scenario: Zu früh
- **WHEN** die Schlinge ohne Polyp in Reichweite ausgelöst wird
- **THEN** schnappt sie ins Leere und ist kurz darauf wieder bereit

### Requirement: Rutschen und Kleben
Eine Rote-Bete-Pfütze MUST das Lenken kurz rutschig machen. Ein Kaka-Klümpchen MUST kurz an der Linse kleben und einen Teil der Sicht verdecken.

#### Scenario: Pfütze
- **WHEN** der Lichtpunkt durch eine Pfütze fährt
- **THEN** reagiert das Lenken kurz verzögert und danach wieder normal

### Requirement: Dauer und Ziel
Eine Fahrt mit mittlerem Tempo und wenigen Zusammenstößen SHALL etwa zwei Minuten dauern, bei „Sehr leicht“ etwa eine. Die Strecke MUST bei „Sehr leicht“ halb so lang sein wie bei „Leicht“. Im Ziel MUST es ein Fest mit Zeit, eingesammelten Polypen und ein bis drei Sternen geben. „Knifflig“ SHALL schneller sein und mehr Hindernisse haben.

#### Scenario: Ankommen
- **WHEN** der Lichtpunkt die Zähne erreicht
- **THEN** beginnt das Fest

#### Scenario: Viele Zusammenstöße
- **WHEN** jemand ständig anstößt
- **THEN** kommt er trotzdem ins Ziel und bekommt mindestens einen Stern

#### Scenario: Kurze Strecke
- **WHEN** bei „Sehr leicht“ eine Fahrt beginnt
- **THEN** ist die Strecke halb so lang wie bei „Leicht“ und führt durch alle vier Abschnitte

### Requirement: Zu zweit
Zu zweit MUST die Praxis gemeinsam und das Rennen nacheinander gespielt werden. Dabei MUST dieselbe Strecke gelten. Die Fahrt der ersten Person SHALL dabei als Geist zu sehen sein.

#### Scenario: Zweite Fahrt
- **WHEN** die zweite Person startet
- **THEN** sind Kurven und Hindernisse dieselben wie zuvor

### Requirement: Direktes Lenken bei „Sehr leicht“
Bei „Sehr leicht“ MUST der Lichtpunkt dem Weg des Fingers unmittelbar folgen und dort bleiben, solange der Finger ruht. Beim Auflegen MUST NOT er springen. Solange gelenkt wird, MUST NOT eine Kurve ihn wegdrücken, und die Wand MUST NOT einen Zusammenstoß auslösen. Auf den anderen Stufen bleibt das Lenken, wie es ist.

#### Scenario: Finger zieht
- **WHEN** bei „Sehr leicht“ der Finger zur Seite zieht und stehen bleibt
- **THEN** ist der Lichtpunkt nach höchstens einer Viertelsekunde an der passenden Stelle und bleibt dort

#### Scenario: Kurve mit ruhendem Finger
- **WHEN** bei „Sehr leicht“ der Finger in einer scharfen Kurve ruht
- **THEN** bleibt der Lichtpunkt, wo er ist

#### Scenario: Losgelassen
- **WHEN** bei „Sehr leicht“ der Finger auf gerader Strecke loslässt
- **THEN** treibt der Lichtpunkt in die Mitte zurück
