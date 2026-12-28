# glasses-hunt Specification

## Purpose

Beschreibt das Minispiel Brillen-Alarm, mit dem jeder Besuch in der Augen-Werkstatt endet.

## Requirements

### Requirement: Höhepunkt jedes Besuchs
Nach dem letzten Anliegen MUST der Brillen-Alarm folgen. Er SHALL etwa 45 Sekunden dauern und MUST immer mit mindestens einem Stern enden.

#### Scenario: Nichts getan
- **WHEN** niemand sucht
- **THEN** endet das Spiel trotzdem mit einem Stern

### Requirement: Suchen mit der Lupe
Das Zimmer MUST unscharf sein, nur rund um die Lupe SHALL es scharf werden. Wer die Lupe kurz auf einer Brille ruhen lässt, MUST sie finden. Bloßes Darüberwischen MUST NOT reichen.

#### Scenario: Gefunden
- **WHEN** die Lupe auf einer versteckten Brille ruht
- **THEN** ist die Brille gefunden

#### Scenario: Gewischt
- **WHEN** die Lupe schnell über eine Brille gezogen wird
- **THEN** ist sie noch nicht gefunden

### Requirement: Neue Zimmer
Jedes Zimmer MUST drei Brillen verstecken. Sind alle gefunden, MUST ein neues Zimmer kommen. Die Kundschaft SHALL derweil halb blind durchs Zimmer laufen und gegen Dinge stoßen, ohne sich wehzutun.

#### Scenario: Zimmer geschafft
- **WHEN** die dritte Brille gefunden ist
- **THEN** erscheint ein neu eingerichtetes Zimmer

### Requirement: Finger auf der Brille
Bei Berührung MUST eine Brille, die schon in der Lupe zu sehen war, auch dann gefunden werden, wenn der Finger kurz auf ihr ruht. Brillen, die noch nicht zu sehen waren, MUST NOT durch den Finger gefunden werden.

#### Scenario: Gesehen und angefasst
- **WHEN** eine Brille in der Lupe war und danach der Finger auf ihr ruht
- **THEN** ist sie gefunden

#### Scenario: Noch nie gesehen
- **WHEN** der Finger zufällig auf einer unentdeckten Brille ruht
- **THEN** geschieht nichts
