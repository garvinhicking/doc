# assistant Specification

## Purpose

Im Spiel zu zweit haben immer beide Kinder etwas zu tun: Eines behandelt, das andere assistiert.

## Requirements

### Requirement: Sachen der Assistenz
Zu zweit MUST während der Behandlung neben dem Patienten ein Teddy und ein Sauger bereitliegen, in der Farbe der assistierenden Person. Allein gibt es sie nicht. Losgelassen kehren sie an ihren Platz zurück.

#### Scenario: Allein
- **WHEN** eine Person allein spielt
- **THEN** gibt es weder Teddy noch Assistenz-Sauger

#### Scenario: Loslassen
- **WHEN** der Teddy losgelassen wird
- **THEN** kehrt er an seinen Platz zurück

### Requirement: Gleichzeitig greifen
Die Assistenz MUST ihre Sachen führen können, während die behandelnde Person arbeitet, egal wer zuerst berührt. Beide Finger MUST NOT einander stören, auch wenn knapp neben Teddy oder Sauger gegriffen wird.

#### Scenario: Assistenz zuerst
- **WHEN** die Assistenz den Teddy hält und danach ein Werkzeug an den Zahn geführt wird
- **THEN** arbeitet das Werkzeug und der Teddy bleibt am Patienten

### Requirement: Wirkung
Der Teddy am Gesicht MUST die Angst senken und den Patienten ruhig halten. Der Sauger im offenen Mund MUST den Speichel entfernen. Beide wirken nur, solange sie bewegt werden, und der Teddy nicht vor den Zähnen. Hund und Faultier SHALL ihre Eigenarten behalten.

#### Scenario: Teddy
- **WHEN** der Teddy am Gesicht hin und her bewegt wird
- **THEN** sinkt die Angst, und der Mund klappt nicht von selbst zu

#### Scenario: Sauger
- **WHEN** der Sauger im offenen Mund bewegt wird
- **THEN** sinkt der Speichel

#### Scenario: Geparkt
- **WHEN** ein Helfer länger nur still gehalten wird
- **THEN** wirkt er nicht mehr, und ein Schild fordert zum Bewegen auf

### Requirement: Assistenz rufen
Hat der Patient Angst oder viel Speichel, MUST das Spiel die assistierende Person beim Namen zu Teddy oder Sauger rufen.

#### Scenario: Ruf
- **WHEN** der Speichel steigt und der Sauger liegt
- **THEN** hüpft er, quietscht und zeigt den Namen

### Requirement: Teamwork
Hilft die Assistenz, während behandelt wird, MUST der Schritt schneller vorangehen, und das Spiel SHALL es einmal je Patient loben. Ohne Hilfe bleibt das Tempo wie allein.

#### Scenario: Schneller
- **WHEN** Teddy oder Sauger wirkt und zugleich behandelt wird
- **THEN** wächst der Fortschritt um etwa ein Drittel schneller

### Requirement: Rollen ansagen
Die Ansage vor jedem Patienten MUST nennen, wer behandelt und wer hilft.

#### Scenario: Wechsel
- **WHEN** der nächste Patient kommt
- **THEN** sind die Rollen getauscht und beide Namen stehen in der Ansage
