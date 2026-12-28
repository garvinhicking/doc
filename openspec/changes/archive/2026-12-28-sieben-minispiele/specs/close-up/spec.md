## ADDED Requirements

### Requirement: Herausziehen
Essensreste MUST an ihrem gebogenen Weg entlang herausgezogen werden. Eine Möhre MUST erst durch Hin- und Herruckeln gelockert, eine Gräte erst ein Stück hineingeschoben werden. Er kommt nur mit, wo der Finger dem Weg folgt. Wer zu früh zieht oder den Weg länger verlässt, rutscht ab.

#### Scenario: Widerhaken
- **WHEN** an der Gräte gezogen wird, ohne sie vorher hineinzuschieben
- **THEN** rutscht die Hand ab, und die Gräte bleibt, wo sie ist

### Requirement: Zahn ziehen
Beim Ziehen MUST abwechselndes Wackeln nach links und rechts die Fasern lösen. Erst danach MUST der Zahn sich nach unten herausziehen lassen.

#### Scenario: Nur eine Seite
- **WHEN** der Zahn nur nach rechts gelehnt wird
- **THEN** löst sich nur eine Faser, bis er einmal links war

### Requirement: Wackelzahn-Schlinge
Der Faden MUST Punkt für Punkt um den Zahn gelegt werden, in beliebiger Richtung und mit Pausen. Danach MUST dreimal gezupft werden, solange Zahn und Faden grün sind. Es zählt der Beginn des Zupfens. Der grüne Moment SHALL immer wiederkommen.

#### Scenario: Zu früh gezupft
- **WHEN** gezupft wird, während nichts grün ist
- **THEN** zählt der Zug nicht und gilt als Patzer

### Requirement: Passende Krone
Aus zwei, drei oder vier Kronen je nach Stufe MUST die mit der Farbe der Nachbarzähne gewählt und mit drei Tippern befestigt werden.

#### Scenario: Falsche Farbe
- **WHEN** eine andere Krone aufgesetzt wird
- **THEN** springt sie zurück auf die Ablage

### Requirement: Ersatzzahn eindrehen
Der Ersatzzahn MUST mit kreisendem Finger rechtsherum eingedreht werden, bis der Ring grün ist, und dann durch Loslassen sitzen. Linksherum MUST NOT schaden.

#### Scenario: Weitergedreht
- **WHEN** nach Grün noch lange weitergedreht wird
- **THEN** gilt das einmal als Patzer, und der Zahn sitzt trotzdem

### Requirement: Weitungszange
Halten MUST die Zange öffnen. Dreimal MUST im grünen Bereich losgelassen werden. Zu frühes Loslassen MUST NOT als Patzer zählen.

#### Scenario: Zu weit
- **WHEN** der Zeiger über den grünen Bereich hinausläuft
- **THEN** schnappt die Zange zu, und die Runde beginnt neu

### Requirement: Eiszapfen auftauen
Der Eiszapfen MUST nur an seiner Spitze tauen und dabei von unten nach oben kürzer werden. Langes Föhnen weiter oben gilt außer bei „Sehr leicht“ als Patzer.

#### Scenario: Der Spitze folgen
- **WHEN** warme Luft an der Spitze bleibt
- **THEN** wird der Eiszapfen kürzer, bis er weg ist
