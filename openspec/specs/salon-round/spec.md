# salon-round Specification

## Purpose

Regelt den Ablauf im Frisörsalon: Wer kommt, was er sich wünscht, wie das Spiel hilft und wie ein Besuch endet.

## Requirements

### Requirement: Wünsche
Jeder Kopf MUST mit Wünschen kommen, die sich nicht widersprechen und nicht schon erfüllt sind. Bei „Leicht“ SHALL es zwei oder drei sein, bei „Knifflig“ vier oder fünf. Ein Wunsch gilt als erfüllt, solange der Kopf dazu passt. Bei Wünschen für den ganzen Kopf SHALL eine einzelne vergessene Stelle nicht stören, außer bei der Glatze. Gewaschene Haare SHALL gewaschen bleiben, auch wenn sie für Lockenwickler wieder nass werden. Bei Schmuck an Braue oder Ohr MUST jede Seite gelten.

#### Scenario: Wunsch erfüllt
- **WHEN** der Kopf zu einem Wunsch passt
- **THEN** ist der Wunsch abgehakt

#### Scenario: Immer lösbar
- **WHEN** Schritt für Schritt der Hilfe gefolgt wird
- **THEN** werden alle Wünsche erfüllt

### Requirement: Hilfe
Das Fragezeichen MUST den nächsten Schritt zeigen: Ansicht, Ablage, Werkzeug, Auswahl und Stelle am Kopf. Bei „Leicht“ SHALL die passende Ablage von selbst kommen und der Hinweis den nächsten Wunsch erklären.

#### Scenario: Stelle ist hinten
- **WHEN** der nächste Schritt nur von hinten möglich ist und die Hilfe angetippt wird
- **THEN** blinkt der Knopf für die Ansicht von hinten

### Requirement: Fertig, wann man will
Ein Besuch MUST jederzeit abschließbar sein. Sind Wünsche offen, SHALL das Spiel beim ersten Antippen von „Fertig“ daran erinnern und beim zweiten abschließen. Es MUST NOT eine schlechte Bewertung geben.

#### Scenario: Alles erfüllt
- **WHEN** alle Wünsche erfüllt sind und „Fertig“ angetippt wird
- **THEN** beginnt das Fest mit drei Sternen

#### Scenario: Eigene Idee
- **WHEN** bei offenen Wünschen zweimal „Fertig“ angetippt wird
- **THEN** beginnt das Fest mit mindestens einem Stern und einem fröhlichen Spruch

### Requirement: Vorher und nachher
Beim Fest MUST der Kopf von allen Seiten zu sehen sein und ein Bild von vorher neben einem von nachher hängen.

#### Scenario: Fest
- **WHEN** das Fest beginnt
- **THEN** dreht sich der Kopf durch alle vier Ansichten und beide Bilder erscheinen

### Requirement: Abwechselnd
Zu zweit MUST nach jedem Kopf die andere Person an der Reihe sein und vorher mit Namen aufgerufen werden.

#### Scenario: Wechsel
- **WHEN** zu zweit der nächste Kopf kommt
- **THEN** wird der andere Name aufgerufen
