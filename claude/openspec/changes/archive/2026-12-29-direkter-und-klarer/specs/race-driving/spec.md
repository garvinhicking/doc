## ADDED Requirements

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

## MODIFIED Requirements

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
