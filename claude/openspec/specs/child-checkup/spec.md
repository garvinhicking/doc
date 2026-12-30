# child-checkup Specification

## Purpose

Beschreibt den großen Kinder-Check, einen Rundgang mit kurzen Stationen in der Klinik.

## Requirements

### Requirement: Rundgang
In der Klinik MUST manchmal ein Kind auf den Kinderarzt warten. Ein Besuch MUST vier Stationen haben, bei „Knifflig“ fünf. Wer schon wartet, MUST seine Stationen behalten, auch wenn die Stufe wechselt. Zu diesem Arzt MUST NOT Erwachsene kommen.

#### Scenario: Kind kommt dran
- **WHEN** ein Kind mit dem Zeichen des Kinderarztes gewählt wird
- **THEN** beginnt der Check mit vier Stationen an verschiedenen Stellen

#### Scenario: Stempel
- **WHEN** eine Station geschafft ist
- **THEN** erscheint ein Stempel im Heft an der Wand

### Requirement: Stationen
Es MUST acht Stationen geben: Messen, Sehtest, Zähne zählen, Abhören, Impfung, Haus malen, Kniereflex, Hüpfen. Gewicht MUST NOT vorkommen, und die Größe MUST NOT als Zahl oder Vergleich erscheinen.

#### Scenario: Messen
- **WHEN** der Balken genau auf dem Kopf sitzt
- **THEN** ist die Station geschafft

#### Scenario: Impfung
- **WHEN** sauber gemacht und gepiekst ist
- **THEN** darf ein Pflaster gewählt werden
