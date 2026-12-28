# close-up Specification

## Purpose

Heikle Handgriffe werden groß und punktgenau gespielt und üben Gründlichkeit, Feingefühl und Geduld.

## Requirements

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

### Requirement: Feingefühl beim Bohren
Der Bohrer MUST bei Dauerbetrieb heiß werden und dann pausieren, bis er abgekühlt ist. Keime im Loch SHALL vor der Spitze fliehen. Bohren im gesunden Zahn gilt als Patzer, sobald die Spitze einmal am Loch war.

#### Scenario: Zu lange gebohrt
- **WHEN** der Bohrer ohne Pause läuft
- **THEN** wird er heiß, ruht und arbeitet nach dem Abkühlen weiter

### Requirement: Füllen ohne Kleckern
Die Füllung MUST in jedes Feld des Lochs. Wer an einer vollen Stelle bleibt oder daneben spritzt, kleckert, und das gilt je Stelle einmal als Patzer.

#### Scenario: Zu lange an einer Stelle
- **WHEN** die Füllung lange an derselben vollen Stelle bleibt
- **THEN** kleckert es

### Requirement: Keimjagd
Mit der Keimlupe MUST jeder schädliche Keim so lange angeleuchtet werden, bis er verschwindet. Hastige Bewegungen SHALL Keime aufscheuchen, losgelassene Keime erholen sich. Nützliche Bakterien mit Herz dürfen nicht länger angeleuchtet werden.

#### Scenario: Geduldig leuchten
- **WHEN** der Lichtpunkt ruhig auf einem Keim bleibt
- **THEN** schrumpft er und verschwindet

#### Scenario: Nützliche Bakterie
- **WHEN** eine nützliche Bakterie länger angeleuchtet wird
- **THEN** beschwert sie sich und bleibt da

### Requirement: Röntgenstelle suchen
Beim Röntgen MUST drei entzündete Stellen, bei „Knifflig“ vier, nacheinander durch Bewegen gefunden und kurz ruhig gehalten werden. Ein Signal SHALL schneller werden, je näher die Spitze ist.

#### Scenario: Gefunden
- **WHEN** die Spitze ruhig auf der letzten entzündeten Stelle bleibt
- **THEN** ist die Aufnahme fertig

### Requirement: Ruhige Spritze
Beim Betäuben MUST die Spitze in einem langsam wandernden Kreis bleiben.

#### Scenario: Aus dem Kreis
- **WHEN** die Spitze den Kreis verlässt
- **THEN** ruht der Fortschritt, bis sie wieder im Kreis ist

### Requirement: Sterne statt Strafe
Nach jeder Feinarbeit MUST es ein bis drei Sterne geben, je nach Zahl der Patzer. Wer das Werkzeug fast nur dranhält, bekommt höchstens zwei. Die Karteikarte am Foto SHALL den Durchschnitt zeigen. Patzer MUST NOT den Fortschritt verringern oder Angst machen.

#### Scenario: Ohne Patzer
- **WHEN** eine Feinarbeit ohne Patzer endet
- **THEN** gibt es drei Sterne

### Requirement: Unsichtbare Keime
Unsichtbare Keime MUST mit Keimlupe und Spülwasser geheilt werden.

#### Scenario: Keime besiegen
- **WHEN** alle Keime verschwunden sind und gespült wurde
- **THEN** ist der Zahn geheilt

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
