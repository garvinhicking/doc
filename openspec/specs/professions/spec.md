# professions Specification

## Purpose

Lässt Kinder auf dem Startbild wählen, in welchem Beruf sie spielen, ohne dass sich die Bedienung dadurch ändert.

## Requirements

### Requirement: Beruf wählen
Das Startbild MUST die Wahl zwischen Zahnarzt und Frisör bieten. Titel und Untertitel SHALL zum gewählten Beruf passen. Ohne Auswahl gilt Zahnarzt.

#### Scenario: Frisör wählen
- **WHEN** „Frisör“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt das Spiel im Frisörsalon

#### Scenario: Nichts gewählt
- **WHEN** ohne Berufswahl gestartet wird
- **THEN** beginnt das Spiel in der Zahnarztpraxis

### Requirement: Einheitliche Bedienung
Schwierigkeitsgrad, Spielerzahl, Namen und Optionen MUST für jeden Beruf gelten. Werkzeugleiste, Hinweiszettel, Hilfe und Optionen SHALL in jedem Beruf gleich aussehen und an derselben Seite liegen.

#### Scenario: Optionen im Salon
- **WHEN** die Optionen im Salon geöffnet werden
- **THEN** hält das Spiel an, und Ton, Vorlesen und Handversatz wirken wie in der Zahnarztpraxis
