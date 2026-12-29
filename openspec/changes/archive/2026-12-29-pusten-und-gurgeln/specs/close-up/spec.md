# Spec Delta

## ADDED Requirements

### Requirement: Tropfenjagd
Beim Trocknen MUST der Luftstrom Tropfen vor sich herschieben. Angepustete Tropfen MUST durch die Wärme kleiner werden, bis sie verschwinden, und über den Zahnrand gepustet fallen sie hinunter. Berühren sich zwei, SHALL einer daraus werden, ohne dass Wasser dazukommt. Langes Föhnen auf trockene Stellen gilt außer bei „Sehr leicht“ als Patzer.

#### Scenario: Wegrollen
- **WHEN** neben einen Tropfen gepustet wird
- **THEN** rollt er vom Luftstrom weg und wird kleiner

#### Scenario: Zusammenfließen
- **WHEN** zwei Tropfen sich berühren
- **THEN** wird daraus ein größerer, und der Fortschritt sinkt nicht

#### Scenario: Trocken
- **WHEN** kein Tropfen mehr da ist
- **THEN** ist der Schritt geschafft

### Requirement: Keim-Strudel
Beim Spülen mit Spülwasser MUST Kreisen mit dem Finger, gleich in welche Richtung, einen Strudel machen, der die Keime schwindlig dreht. Sind alle schwindlig, MUST ein Wisch nach unten sie ausspucken. Langes, sehr wildes Kreisen gilt außer bei „Sehr leicht“ als Patzer.

#### Scenario: Kreisen
- **WHEN** der Finger im Wasser kreist
- **THEN** wird ein Keim nach dem anderen schwindlig

#### Scenario: Pause
- **WHEN** der Finger abhebt
- **THEN** beruhigt sich das Wasser, und schwindlige Keime bleiben schwindlig

#### Scenario: Ausspucken
- **WHEN** alle Keime schwindlig sind und nach unten gewischt wird
- **THEN** landen sie im Becken, und der Schritt ist geschafft

## MODIFIED Requirements

### Requirement: Schritte unter der Lupe
Unter der Lupe MUST stattfinden: bohren, füllen, abdichten, ein gebohrtes Loch ausspülen, Zahn oder Zahnstumpf trocken pusten, mit Spülwasser gurgeln, Zahncreme auftragen, bürsten, abkratzen, Zahnseide nach einem Essensrest, Kleber auf Zahn oder Zahnfach, röntgen, betäuben, Keime jagen, Zunge abschaben und abspülen, Lippen abbürsten und eincremen. Die Lupe MUST jeweils die passende Stelle zeigen.

#### Scenario: Zunge
- **WHEN** der Zungenreiniger an die herausgestreckte pelzige Zunge kommt
- **THEN** zeigt die Lupe die Zunge, und der Pelz geht dort ab, wo geschabt wird

#### Scenario: Zunge wieder drin
- **WHEN** die Zunge während der Arbeit hereingeholt wird
- **THEN** schließt sich die Lupe, und die geleistete Arbeit bleibt

#### Scenario: Lippen bei geschlossenem Mund
- **WHEN** Balsam bei geschlossenem Mund auf trockene Lippen kommt
- **THEN** zeigt die Lupe die Lippen
