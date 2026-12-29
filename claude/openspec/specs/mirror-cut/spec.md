# mirror-cut Specification

## Purpose

Beschreibt das Minispiel Spiegel-Schnitt, bei dem eine Gurkenmaske spiegelgleich ausgeschnitten wird.

## Requirements

### Requirement: Gespiegelte Schere
Allein MUST jede Bewegung auf einer Seite gleichzeitig spiegelverkehrt auf der anderen schneiden. Geschnitten MUST eine Gurkenmaske werden, die auf dem Tisch liegt, nie ein Gesicht.

#### Scenario: Links gezogen
- **WHEN** ein Finger auf der linken Hälfte schneidet
- **THEN** schneidet rechts eine zweite Schere spiegelgleich mit

### Requirement: Zu zweit
Berühren zwei Finger beide Hälften, MUST jeder seine eigene Seite schneiden, bis diese Maske fertig ist, auch wenn ein Finger zwischendurch abhebt. Beide Seiten SHALL am Ende verglichen werden.

#### Scenario: Zwei Kinder
- **WHEN** je ein Finger links und rechts schneidet
- **THEN** folgt jede Schere nur ihrem Finger

### Requirement: Linie und Hindernisse
Die Linie MUST auf beiden Seiten gleich verlaufen, Hindernisse wie Oliven SHALL nur auf einer Seite liegen, damit beide Seiten Aufmerksamkeit brauchen. Danebenschneiden MUST NOT aufhalten und SHALL nur einen schiefen Rand ergeben.

#### Scenario: Olive auf der anderen Seite
- **WHEN** die gespiegelte Schere eine Olive trifft
- **THEN** kullert sie davon, ein Bonus entfällt, und es geht weiter

### Requirement: Ende
Drei Masken MUST das Spiel beenden, spätestens nach etwa 60 Sekunden. Es MUST immer mindestens einen Stern geben, und der Patient SHALL auch die schiefste Maske stolz tragen.

#### Scenario: Schiefe Maske
- **WHEN** eine Maske weit neben der Linie ausgeschnitten wurde
- **THEN** trägt der Patient genau diese Maske
