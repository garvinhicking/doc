# professions Specification

## Purpose

Lässt Kinder auf dem Startbild wählen, in welchem Beruf sie spielen, ohne dass sich die Bedienung dadurch ändert.

## Requirements

### Requirement: Beruf wählen
Unter „Facharzt“ MUST das Startbild die Wahl zwischen Zahnarzt, Frisör, Bauchdoktor, Unfallchirurg, HNO, Hautarzt, Augen-Werkstatt, Schönheitschirurg und Neurologe bieten. Der Untertitel SHALL Name und Spruch der gewählten Praxis nennen. Ohne Auswahl in der Leiste gilt Zahnarzt.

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
- **WHEN** „Facharzt“ aufgeklappt und ohne weitere Wahl gestartet wird
- **THEN** beginnt das Spiel in der Zahnarztpraxis

#### Scenario: Neurologe wählen
- **WHEN** „Neurologe“ gewählt und eine Spielerzahl angetippt wird
- **THEN** beginnt der erste Besuch bei Dr. Grübel

### Requirement: Einheitliche Bedienung
Schwierigkeitsgrad, Spielerzahl, Namen und Optionen MUST für jeden Beruf gelten. Hinweiszettel, Hilfe und Optionen SHALL in jedem Beruf gleich aussehen und an derselben Seite liegen, ebenso die Werkzeugleiste, wo es Werkzeuge gibt.

#### Scenario: Optionen im Salon
- **WHEN** die Optionen im Salon geöffnet werden
- **THEN** hält das Spiel an, und Ton, Vorlesen und Handversatz wirken wie in der Zahnarztpraxis

#### Scenario: Optionen im Rennen
- **WHEN** die Optionen während der Fahrt geöffnet und geschlossen werden
- **THEN** geht die Fahrt nach kurzem Einzählen an derselben Stelle weiter

### Requirement: Krankenhaus oder Facharzt
Das Startbild MUST zuerst genau zwei Möglichkeiten bieten: „Krankenhaus“ und „Facharzt“. Vorgewählt ist „Krankenhaus“. Die Leiste der Berufe MUST nur zu sehen und zu bedienen sein, solange „Facharzt“ gewählt ist. Zurück aus einem Besuch SHALL dieselbe Möglichkeit gewählt sein wie zuvor.

#### Scenario: Aufklappen
- **WHEN** „Facharzt“ angetippt wird
- **THEN** klappt die Leiste der Berufe auf

#### Scenario: Einklappen
- **WHEN** danach „Krankenhaus“ angetippt wird
- **THEN** klappt die Leiste ein, und ihre Knöpfe sind nicht mehr erreichbar

#### Scenario: Wieder aufklappen
- **WHEN** erneut „Facharzt“ angetippt wird
- **THEN** ist der zuletzt gewählte Beruf noch gewählt
