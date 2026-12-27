# salon-head Specification

## Purpose

Beschreibt den Kopf im Frisörsalon: ein einziger Kopf mit Haaren, Bart, Schminke und Schmuck, der sich von vier Seiten ansehen und bearbeiten lässt.

## Requirements

### Requirement: Vier Ansichten
Der Kopf MUST von vorne, links, rechts und hinten zu sehen sein. Alle Ansichten MUST denselben Zustand zeigen. Ein Wechsel SHALL jederzeit möglich sein und das Werkzeug in der Hand lassen.

#### Scenario: Seite geschnitten
- **WHEN** eine Strähne in der linken Ansicht gekürzt wird
- **THEN** ist sie auch von vorne und von hinten kürzer, soweit sie dort zu sehen ist

#### Scenario: Alles erreichbar
- **WHEN** alle vier Ansichten durchgesehen werden
- **THEN** ist jede Strähne, jedes Barthaar und jede Schmuckstelle in mindestens einer davon erreichbar

### Requirement: Strähnen
Jede Strähne MUST eine eigene Länge, Farbe, Nässe und Frisur haben. Glatt rasierte Stellen SHALL die Kopfhaut zeigen, sehr kurze Haare Stoppeln.

#### Scenario: Eine Strähne färben
- **WHEN** nur eine Strähne gefärbt wird
- **THEN** behalten alle anderen ihre Farbe

### Requirement: Schräge Kundschaft
Köpfe MUST im Stil des Spiels schief sein, mit ungleichen Augen. Zwei Köpfe nacheinander MUST sich in Art und Hintergrund unterscheiden.

#### Scenario: Nächster Kopf
- **WHEN** jemand Neues kommt
- **THEN** sieht er anders aus als der Kopf davor
