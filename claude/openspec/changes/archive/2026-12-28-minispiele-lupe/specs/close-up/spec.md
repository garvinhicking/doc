## ADDED Requirements

### Requirement: Minispiele unter der Lupe
Kommt das passende Gerät an den Zahn, MUST sich das Minispiel öffnen. Werkzeugleiste, Patientenanweisungen und Zahnzähler MUST so lange verschwinden, Fragezeichen und Optionen bleiben. Ein Knopf MUST jederzeit hinausführen, ohne dass Geleistetes verloren geht. Es MUST NOT Zeitdruck geben.

#### Scenario: Hinaus und zurück
- **WHEN** ein Minispiel mittendrin verlassen und das Gerät wieder angesetzt wird
- **THEN** geht es an derselben Stelle weiter

#### Scenario: Hilfe
- **WHEN** im Minispiel das Fragezeichen angetippt wird
- **THEN** ist einige Sekunden lang markiert, was als Nächstes wohin gehört

#### Scenario: Immer lösbar
- **WHEN** ein automatischer Spieler nur dem Hinweis folgt
- **THEN** löst er jedes Spiel in jeder Stufe ohne Patzer

### Requirement: Bewertung der Minispiele
Ohne Patzer MUST es drei Sterne geben, bei ein bis zwei Patzern zwei, sonst einen. Patzer MUST NOT Geleistetes zurücknehmen. Drehen, Loslassen im Leeren und Verlassen MUST NOT als Patzer zählen.

#### Scenario: Ein Patzer
- **WHEN** ein Teil einmal falsch eingesetzt und danach alles richtig gemacht wird
- **THEN** gibt es zwei Sterne

### Requirement: Gummis der Zahnspange
Bei der Zahnspange MUST jeder Gummi um genau die Häkchen gelegt werden, die seine Farbe zeigt: bei „Sehr leicht“ zwei Gummis um je zwei Häkchen, bei „Leicht“ drei mit einem Dreieck, bei „Knifflig“ vier mit einem Viereck, wobei die Formen nach kurzer Zeit verblassen. Mit jedem fertigen Gummi SHALL der schiefe Zahn gerader rücken.

#### Scenario: Falsches Häkchen
- **WHEN** ein Gummi auf ein Häkchen kommt, das nicht zu ihm gehört
- **THEN** flitscht er davon ab, und was schon hängt, bleibt hängen

#### Scenario: Unterwegs berührt
- **WHEN** ein Gummi langsam über ein fremdes Häkchen gezogen wird, ohne dort zu verweilen
- **THEN** zählt das nicht als Patzer

### Requirement: Brücke aus drehbaren Teilen
Bei der Zahnbrücke MUST Antippen ein Teil drehen und Ziehen es versetzen. Ein Teil MUST nur an seinem Platz und richtig gedreht einrasten. Bei „Knifflig“ SHALL ein Teil dabei sein, das nirgends passt.

#### Scenario: Falsch gedreht
- **WHEN** ein Teil falsch gedreht oder am falschen Platz losgelassen wird
- **THEN** federt es zurück auf die Ablage

#### Scenario: Fertig
- **WHEN** das dritte Teil einrastet
- **THEN** senkt sich die Brücke auf die Zähne, und der Schritt ist geschafft
