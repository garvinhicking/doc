# optics-care Specification

## Purpose

Beschreibt Sehtest, Messgeräte, Augenpflege und Brillenbau in der Augen-Werkstatt samt fachlicher Regeln.

## Requirements

### Requirement: Anliegen
Es SHALL mindestens geben: Sehtest, Farbtest, Wimper im Auge, Augendruck, Augenhintergrund, farbige Kontaktlinsen, Augenpflaster, neue Brille bauen, Brille putzen, Brille richten und Sonnenbrille tönen.

#### Scenario: Neue Kundschaft
- **WHEN** jemand in die Werkstatt kommt
- **THEN** ist jedes Anliegen am Gesicht zu finden und lösbar

### Requirement: Sehtest
Beim Sehtest MUST die Tafel so unscharf sein, wie das Glas falsch eingestellt ist. Jedes Auge MUST einzeln eingestellt werden. Danach MUST die Kundschaft beschreiben, was sie auf der Tafel sieht, und das Kind wählt das passende Bild.

#### Scenario: Glas passt
- **WHEN** der Regler auf die richtige Stärke geschoben wird
- **THEN** ist das Bild auf der Tafel scharf

### Requirement: Brille bauen
Form und Farbe MUST wählbar sein. Danach SHALL geschliffen, eingesetzt und festgeschraubt werden. Die fertige Brille MUST bis zum Ende des Besuchs auf der Nase sitzen, starke Gläser SHALL die Augen größer oder kleiner zeigen.

#### Scenario: Fertige Brille
- **WHEN** die Brille fertig ist
- **THEN** trägt die Kundschaft sie in Übersicht und Fest mit gewählter Form und Farbe

### Requirement: Kontaktlinsen
Für erwachsene Kundschaft MUST es farbige Linsen geben. Katzenauge, Spirale, Regenbogen und Stern MUST zur Wahl stehen und danach im Gesicht zu sehen sein. Das Spiel MUST darauf hinweisen, dass farbige Linsen nur vom Fachgeschäft und mit sauberen Händen eingesetzt werden.

#### Scenario: Katzenauge
- **WHEN** das Katzenauge gewählt und eingesetzt wurde
- **THEN** hat die Kundschaft beim Fest Katzenaugen

### Requirement: Fachlich richtig
Ins Auge MUST NOT mit Werkzeug gegriffen werden, Fremdkörper SHALL herausgespült werden. Beim Augenpflaster MUST erklärt werden, dass das starke Auge abgeklebt wird, damit das andere übt. Beim Farbtest MUST jedes Ergebnis in Ordnung sein, und falsches Raten MUST NOT als Fehler der Kinder gelten.

#### Scenario: Farben anders sehen
- **WHEN** ein Kind im Punktebild ein anderes Bild antippt
- **THEN** sagt der Zettel freundlich, dass manche Menschen Farben anders sehen

### Requirement: Räumlich und am Rand sehen
Die Augen-Werkstatt MUST einen 3D-Sehtest und einen Gesichtsfeld-Test anbieten. Beide MUST ohne Flackern auskommen.

#### Scenario: 3D-Brille
- **WHEN** die rot-türkise Brille aufgesetzt ist
- **THEN** schwebt eines von vier Bildern vor der Tafel und kann gefunden werden

#### Scenario: Glühwürmchen
- **WHEN** ein Glühwürmchen am Rand auftaucht und angetippt wird
- **THEN** erscheint das nächste woanders, während der Stern in der Mitte bleibt
