# mischief Specification

## Purpose

Werkzeuge am falschen Ort haben harmlose, komische und sichtbare Folgen.

## Requirements

### Requirement: Nasse Haare
Wasser auf Gesicht oder Haaren MUST die Haare nass machen. Nasse Haare hängen und tropfen. Sie SHALL langsam von selbst trocknen.

#### Scenario: Nass spritzen
- **WHEN** die Spülbrause eine Weile auf Gesicht oder Haare gehalten wird
- **THEN** sind die Haare nass und tropfen auch nach dem Absetzen weiter

#### Scenario: Föhnen
- **WHEN** der Trockner auf nasse Haare gehalten wird
- **THEN** werden sie schnell trocken und stehen danach bauschig ab

### Requirement: Schminke verläuft
Wasser im Gesicht MUST Schminke und Kinderschminke nach und nach abtragen. Pflaster und Haarspange bleiben.

#### Scenario: Abschminken
- **WHEN** ein geschminktes Gesicht lange genug nass gespritzt wird
- **THEN** ist die Schminke vollständig ab und das Spiel meldet es einmal

### Requirement: Rasieren
Der Rasierer MUST Bärte und jede Augenbraue einzeln entfernen können. Rasieren macht keine Angst.

#### Scenario: Bart ab
- **WHEN** der Rasierer lange genug über einen Bart gehalten wird
- **THEN** ist der Bart weg und der Patient kichert

#### Scenario: Augenbraue ab
- **WHEN** der Rasierer über eine Augenbraue gehalten wird
- **THEN** verschwindet nur diese Augenbraue und der Patient ist empört

### Requirement: Schmuck abclipsen
Die Zahnzange MUST Ohrringe, Kette und Piercing einzeln abclipsen, statt dort eine Abwehrreaktion auszulösen.

#### Scenario: Ohrring
- **WHEN** die Zahnzange kurz an einen Ohrring gehalten wird
- **THEN** fällt nur dieser Ohrring ab

#### Scenario: Weiterhalten
- **WHEN** das Werkzeug nach dem Abclipsen oder Rasieren an derselben Stelle bleibt
- **THEN** folgt keine Abwehrreaktion

### Requirement: Schaumbart
Zahncreme im Gesicht SHALL zu einem Schaumbart wachsen, den Wasser wieder abspült.

#### Scenario: Einschäumen und abspülen
- **WHEN** Zahncreme und danach Wasser auf das Gesicht kommt
- **THEN** wächst der Schaumbart und verschwindet wieder

### Requirement: Folgen ohne Nachteil
Eine Folge MUST NOT die Behandlung verhindern oder den Fortschritt verringern. Der nächste Patient SHALL unberührt kommen.

#### Scenario: Neuer Patient
- **WHEN** nach viel Unfug ein neuer Patient kommt
- **THEN** ist er trocken, ungeschoren und trägt seinen Schmuck
