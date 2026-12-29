# ent-care Specification

## Purpose

Beschreibt Beschwerden, Untersuchungen und Werkzeuge des HNO-Arztes samt fachlicher Leitplanken.

## Requirements

### Requirement: Beschwerden
Es SHALL Beschwerden für Nase, Ohr, Hals und Hörtest-Ohr geben, mindestens: Schnodder, Gegenstand in der Nase, Nasenbluten, krumme Nasenscheidewand, Ohrenschmalz, Loch im Trommelfell, Paukenröhrchen, Käfer im Ohr, Wasser im Ohr, Mandeln, Fischgräte, Heiserkeit, Schnarchen, Hörtest, Schwindeltest und Riechtest. Antippen von Nase, Ohr oder Mund MUST in die Höhle hineinführen.

#### Scenario: In die Nase
- **WHEN** eine Nase mit Beschwerde angetippt wird
- **THEN** ist die Nasenhöhle groß zu sehen

### Requirement: Operieren ohne Schrecken
Vor jeder Operation MUST Schlafgas oder eine Betäubung kommen. Es MUST NOT Blut aus Wunden zu sehen sein. Nasenbluten SHALL als Himbeersoße gezeichnet werden.

#### Scenario: Mandel-OP
- **WHEN** die Mandeln herausgelöst werden
- **THEN** schlafen beide vorher ein, und danach gibt es Eis

### Requirement: Fachlich richtig
Bei Nasenbluten MUST der Kopf nach vorn, die Nasenflügel MUST zugedrückt und der Nacken SHALL gekühlt werden. Nach dem Ohrenspülen MUST der Hinweis kommen, dass nichts in die Ohren gesteckt werden darf. Nach der Mandel-OP SHALL es Eis geben.

#### Scenario: Nasenbluten
- **WHEN** die Nase blutet
- **THEN** ist der erste Schritt, den Kopf nach vorn zu neigen

### Requirement: Hör- und Riechtest
Beim Hörtest MUST eine Tierstimme erklingen und zusätzlich ohne Ton lösbar sein. Falsches Raten MUST NOT schaden und SHALL den Hinweis wiederholen.

#### Scenario: Ton ist aus
- **WHEN** der Hörtest mit ausgeschaltetem Ton gespielt wird
- **THEN** steht das Geräusch als Wort auf dem Zettel

### Requirement: Weitere Tests
Die HNO-Praxis MUST Fiebermessen im Ohr, Piep-Test, Trommelfell-Test, Geschmackstest und Rachenabstrich anbieten. Töne MUST man auch sehen können.

#### Scenario: Fieber
- **WHEN** das Ohrthermometer piept
- **THEN** zeigt es ein Bild, das wiedererkannt wird, und die Stirn wird gekühlt

#### Scenario: Piep-Test
- **WHEN** der Tonring den Knopf erreicht und gedrückt wird
- **THEN** zählt der Ton; zu früh oder zu spät MUST NOT schaden

#### Scenario: Trommelfell
- **WHEN** der Regler den Gipfel der Kurve trifft
- **THEN** schwingt das Trommelfell am besten

#### Scenario: Geschmack
- **WHEN** ein Tropfen auf der Zunge liegt
- **THEN** verrät das Gesicht, ob er sauer, süß, salzig oder bitter ist

#### Scenario: Abstrich
- **WHEN** beide Mandeln abgetupft sind
- **THEN** kommt das Stäbchen in ein Röhrchen
