## MODIFIED Requirements

### Requirement: Lupe öffnen
Setzt ein Kind bei einem Schritt für die Lupe das richtige Werkzeug an Zahn, Zunge oder Lippen, MUST sie sich öffnen. Weglegen oder Tauschen des Werkzeugs MUST sie schließen, die geleistete Arbeit bleibt erhalten. Der Patient SHALL solange stillhalten. Hand und Ärmel MUST durchscheinen, damit die Fläche sichtbar bleibt. Nach getaner Arbeit MUST das Werkzeug ruhen, bis der Finger abgehoben hat.

#### Scenario: Öffnen
- **WHEN** der Bohrer an ein Loch gehalten wird
- **THEN** öffnet sich die Lupe für diesen Zahn

#### Scenario: Unterbrechen
- **WHEN** das Werkzeug mitten in der Arbeit weggelegt und später wieder angesetzt wird
- **THEN** geht es mit derselben Fläche weiter

#### Scenario: Finger bleibt liegen
- **WHEN** die Feinarbeit fertig ist und der Finger noch aufliegt
- **THEN** beschwert sich niemand, und erst nach dem Abheben geht es weiter

### Requirement: Punktgenaue Fläche
Die vergrößerte Fläche MUST aus kleinen Feldern bestehen. Nur Felder unter der Werkzeugspitze werden bearbeitet. Fertig ist der Schritt erst, wenn die ganze Fläche bearbeitet ist, außer bei „Knifflig“ mit etwas Nachsicht.

#### Scenario: Nur eine Stelle
- **WHEN** die Bürste kurz an einer Stelle reibt
- **THEN** ist diese Stelle sauber und der Rest noch belegt

#### Scenario: Reste
- **WHEN** nur noch wenig Belag übrig ist
- **THEN** machen die Reste auf sich aufmerksam

## ADDED Requirements

### Requirement: Schritte unter der Lupe
Unter der Lupe MUST stattfinden: bohren, füllen, abdichten, ein gebohrtes Loch ausspülen und trocknen, Zahncreme auftragen, bürsten, abkratzen, Zahnseide nach einem Essensrest, Kleber auf Zahn oder Zahnfach, röntgen, betäuben, Keime jagen, Zunge abschaben und abspülen, Lippen abbürsten und eincremen. Die Lupe MUST jeweils die passende Stelle zeigen.

#### Scenario: Zunge
- **WHEN** der Zungenreiniger an die herausgestreckte pelzige Zunge kommt
- **THEN** zeigt die Lupe die Zunge, und der Pelz geht dort ab, wo geschabt wird

#### Scenario: Zunge wieder drin
- **WHEN** die Zunge während der Arbeit hereingeholt wird
- **THEN** schließt sich die Lupe, und die geleistete Arbeit bleibt

#### Scenario: Lippen bei geschlossenem Mund
- **WHEN** Balsam bei geschlossenem Mund auf trockene Lippen kommt
- **THEN** zeigt die Lupe die Lippen

### Requirement: Bis an den Rand bedecken
Zahncreme, Balsam und Kleber MUST die ganze Fläche bis an die Ränder bedecken. Fehlende Stellen SHALL auf sich aufmerksam machen.

#### Scenario: Rand vergessen
- **WHEN** nur die Mitte des Zahns eingeschäumt ist
- **THEN** ist der Schritt nicht fertig, und die freien Stellen funkeln

### Requirement: Sichtbare Wirkung
Solange ein Werkzeug richtig arbeitet, MUST durchgehend zu sehen sein, dass etwas weniger oder mehr wird. Nichts SHALL auf einen Schlag verschwinden.

#### Scenario: Belag
- **WHEN** die Bürste an einer Stelle reibt
- **THEN** wird der Belag dort nach und nach kleiner und durchsichtiger, bis er weg ist
