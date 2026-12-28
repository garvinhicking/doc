# professions Specification

## Purpose

Lässt Kinder auf dem Startbild wählen, in welchem Beruf sie spielen, ohne dass sich die Bedienung dadurch ändert.

## Requirements

### Requirement: Beruf wählen
Das Startbild MUST die Wahl zwischen Zahnarzt, Frisör, Bauchdoktor, Unfallchirurg, HNO, Hautarzt, Augen-Werkstatt und Schönheitschirurg bieten. Titel und Untertitel SHALL zum gewählten Beruf passen. Ohne Auswahl gilt Zahnarzt.

#### Scenario: Frisör wählen
- **WHEN** „Frisör“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt das Spiel im Frisörsalon

#### Scenario: Bauchdoktor wählen
- **WHEN** „Bauchdoktor“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt der erste Besuch in der Bauchpraxis

#### Scenario: Unfallchirurg wählen
- **WHEN** „Unfallchirurg“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt der erste Besuch in der Notaufnahme

#### Scenario: HNO wählen
- **WHEN** „HNO“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt der erste Besuch in der HNO-Praxis

#### Scenario: Hautarzt wählen
- **WHEN** „Hautarzt“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt der erste Besuch in der Hautarztpraxis

#### Scenario: Augen-Werkstatt wählen
- **WHEN** „Augen-Werkstatt“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt der erste Besuch in der Augen-Werkstatt

#### Scenario: Schönheitschirurg wählen
- **WHEN** „Schönheitschirurg“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt der erste Besuch bei Dr. Knautsch

#### Scenario: Nichts gewählt
- **WHEN** ohne Berufswahl gestartet wird
- **THEN** beginnt das Spiel in der Zahnarztpraxis

### Requirement: Einheitliche Bedienung
Schwierigkeitsgrad, Spielerzahl, Namen und Optionen MUST für jeden Beruf gelten. Hinweiszettel, Hilfe und Optionen SHALL in jedem Beruf gleich aussehen und an derselben Seite liegen, ebenso die Werkzeugleiste, wo es Werkzeuge gibt.

#### Scenario: Optionen im Salon
- **WHEN** die Optionen im Salon geöffnet werden
- **THEN** hält das Spiel an, und Ton, Vorlesen und Handversatz wirken wie in der Zahnarztpraxis

#### Scenario: Optionen im Rennen
- **WHEN** die Optionen während der Fahrt geöffnet und geschlossen werden
- **THEN** geht die Fahrt nach kurzem Einzählen an derselben Stelle weiter
