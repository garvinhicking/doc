# pop-parade Specification

## Purpose

Beschreibt das Minispiel Plopp-Parade, mit dem jeder Besuch beim Hautarzt endet.

## Requirements

### Requirement: Höhepunkt jedes Besuchs
Nach der letzten Behandlung MUST die Plopp-Parade folgen. Sie SHALL etwa 40 Sekunden dauern und MUST immer mit mindestens einem Stern enden. Es SHALL klar sein, dass hier Knallblasen auf einer Spielmatte platzen und keine echte Haut.

#### Scenario: Nichts getan
- **WHEN** niemand tippt
- **THEN** endet die Parade trotzdem mit einem Stern

### Requirement: Reife Blasen
Blasen MUST sichtbar wachsen. Reife Blasen SHALL Punkte geben, goldene mehr. Unreife MUST NOT schaden und SHALL nur quietschen. Mehrere reife hintereinander SHALL eine Serie mit Bonus ergeben.

#### Scenario: Reif getroffen
- **WHEN** eine reife Blase angetippt wird
- **THEN** platzt sie mit „Plopp“ und gibt einen Punkt

#### Scenario: Zu früh
- **WHEN** eine kleine Blase angetippt wird
- **THEN** quietscht sie, bleibt und die Serie beginnt neu

### Requirement: Mehrere Finger
Mehrere Finger gleichzeitig MUST zählen, damit zwei Kinder zusammen spielen können.

#### Scenario: Zwei Finger
- **WHEN** zwei reife Blasen zur selben Zeit berührt werden
- **THEN** platzen beide

### Requirement: Freundlicher Käfer
Ab und zu SHALL ein Marienkäfer auf einer Blase sitzen. Antippen MUST NOT Punkte kosten, er fliegt nur davon.

#### Scenario: Käfer angetippt
- **WHEN** der Käfer angetippt wird
- **THEN** fliegt er weg, und der Punktestand bleibt gleich
