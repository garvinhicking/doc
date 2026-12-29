# hospital Specification

## Purpose

Im Krankenhaus wechseln die Kinder von Besuch zu Besuch den Arztberuf, je nachdem, wen sie aus dem großen Wartezimmer hereinholen.

## Requirements

### Requirement: Großes Wartezimmer
Das Krankenhaus MUST mit einem Wartezimmer mit fünf Leuten beginnen, die zu fünf verschiedenen Leuten vom Fach wollen: Zahnarzt, Frisör, Bauchdoktor, Unfallchirurg, HNO, Hautarzt, Augen-Werkstatt, Schönheitschirurg oder Neurologe.

#### Scenario: Beginn
- **WHEN** „Krankenhaus“ gewählt und eine Spielerzahl angetippt wird
- **THEN** warten fünf Leute, und keine zwei wollen zum selben Arzt

#### Scenario: Hereinholen
- **WHEN** jemand angetippt wird
- **THEN** beginnt beim passenden Arzt der Besuch genau dieser Person mit genau diesen Beschwerden

#### Scenario: Zum Frisör
- **WHEN** jemand mit explodierter Frisur hereingeholt wird
- **THEN** beginnt der Besuch im Salon mit genau den Wünschen dieser Person, und danach geht es zurück ins große Wartezimmer

### Requirement: Arzt erkennen
Jeder Figur MUST anzusehen sein, zu welchem Arzt sie will. Unter ihr MUST das Symbol dieses Arztes stehen, dasselbe wie auf dem Startbild. Ist das Vorlesen an, MUST auch der Arzt genannt werden.

#### Scenario: HNO
- **WHEN** jemand zum HNO will
- **THEN** hat die Figur eine dicke rote Triefnase, und unter ihr steht das Nasensymbol

### Requirement: Zurück ins Wartezimmer
Nach jedem Besuch samt Schlussspiel MUST das große Wartezimmer wieder erscheinen. Wer nicht gewählt wurde, MUST auf demselben Platz sitzen. Auf den freien Platz MUST jemand für einen Arzt kommen, zu dem sonst niemand will und bei dem man nicht gerade war.

#### Scenario: Nächster Besuch
- **WHEN** ein Besuch zu Ende ist
- **THEN** sitzen die vier anderen noch da, und eine neue Person will zu einem anderen Arzt als die eben behandelte

#### Scenario: Zu zweit
- **WHEN** zwei Kinder spielen
- **THEN** wechseln sie sich nach jedem Besuch ab, auch wenn der Arzt wechselt

### Requirement: Plätze im Krankenhaus gespeichert
Die fünf Plätze MUST auf dem Gerät gespeichert sein, getrennt von denen der Fachärzte und ohne Namen der Kinder. Unlesbare Plätze MUST neu besetzt werden. „Alle raus!“ MUST alle fünf austauschen.

#### Scenario: Neu geladen
- **WHEN** die Seite neu geladen und das Krankenhaus wieder gewählt wird
- **THEN** warten dieselben Leute

#### Scenario: Alle raus
- **WHEN** „Alle raus!“ angetippt wird
- **THEN** kommen fünf andere, wieder für fünf verschiedene Ärzte
