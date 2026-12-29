# close-up Specification

## Purpose

Heikle Handgriffe werden groß und punktgenau gespielt und üben Gründlichkeit, Feingefühl und Geduld.

## Requirements

### Requirement: Lupe öffnen
Setzt ein Kind bei einem Schritt für die Lupe das richtige Werkzeug an Zahn, Zunge oder Lippen, MUST sie sich öffnen. Weglegen oder Tauschen des Werkzeugs MUST sie schließen, die geleistete Arbeit bleibt erhalten. Der Patient SHALL solange stillhalten. Hand und Ärmel MUST durchscheinen, damit die Fläche sichtbar bleibt. Nach getaner Arbeit MUST das Werkzeug ruhen, bis der Finger abgehoben hat.

#### Scenario: Öffnen
- **WHEN** der Bohrer an ein Loch gehalten wird
- **THEN** öffnet sich die Lupe für diesen Zahn

#### Scenario: Unterbrechen
- **WHEN** das Werkzeug mitten in der Arbeit weggelegt und später wieder angesetzt wird
- **THEN** geht es mit derselben Fläche weiter

#### Scenario: Finger bleibt liegen
- **WHEN** die Feinarbeit fertig ist und der Finger noch aufliegt
- **THEN** beschwert sich niemand, und erst nach dem Abheben geht es weiter

### Requirement: Punktgenaue Fläche
Die vergrößerte Fläche MUST aus kleinen Feldern bestehen. Nur Felder unter der Werkzeugspitze werden bearbeitet. Fertig ist der Schritt erst, wenn die ganze Fläche bearbeitet ist, außer bei „Knifflig“ mit etwas Nachsicht.

#### Scenario: Nur eine Stelle
- **WHEN** die Bürste kurz an einer Stelle reibt
- **THEN** ist diese Stelle sauber und der Rest noch belegt

#### Scenario: Reste
- **WHEN** nur noch wenig Belag übrig ist
- **THEN** machen die Reste auf sich aufmerksam

### Requirement: Feingefühl beim Bohren
Der Bohrer MUST bei Dauerbetrieb heiß werden und dann pausieren, bis er abgekühlt ist. Keime im Loch SHALL vor der Spitze fliehen. Bohren im gesunden Zahn gilt als Patzer, sobald die Spitze einmal am Loch war.

#### Scenario: Zu lange gebohrt
- **WHEN** der Bohrer ohne Pause läuft
- **THEN** wird er heiß, ruht und arbeitet nach dem Abkühlen weiter

### Requirement: Füllen ohne Kleckern
Die Füllung MUST in jedes Feld des Lochs. Wer an einer vollen Stelle bleibt oder daneben spritzt, kleckert, und das gilt je Stelle einmal als Patzer.

#### Scenario: Zu lange an einer Stelle
- **WHEN** die Füllung lange an derselben vollen Stelle bleibt
- **THEN** kleckert es

### Requirement: Keimjagd
Mit der Keimlupe MUST jeder schädliche Keim so lange angeleuchtet werden, bis er verschwindet. Hastige Bewegungen SHALL Keime aufscheuchen, losgelassene Keime erholen sich. Nützliche Bakterien mit Herz dürfen nicht länger angeleuchtet werden.

#### Scenario: Geduldig leuchten
- **WHEN** der Lichtpunkt ruhig auf einem Keim bleibt
- **THEN** schrumpft er und verschwindet

#### Scenario: Nützliche Bakterie
- **WHEN** eine nützliche Bakterie länger angeleuchtet wird
- **THEN** beschwert sie sich und bleibt da

### Requirement: Röntgenstelle suchen
Beim Röntgen MUST drei entzündete Stellen, bei „Knifflig“ vier, nacheinander durch Bewegen gefunden und kurz ruhig gehalten werden. Ein Signal SHALL schneller werden, je näher die Spitze ist.

#### Scenario: Gefunden
- **WHEN** die Spitze ruhig auf der letzten entzündeten Stelle bleibt
- **THEN** ist die Aufnahme fertig

### Requirement: Ruhige Spritze
Beim Betäuben MUST die Spitze in einem langsam wandernden Kreis bleiben.

#### Scenario: Aus dem Kreis
- **WHEN** die Spitze den Kreis verlässt
- **THEN** ruht der Fortschritt, bis sie wieder im Kreis ist

### Requirement: Sterne statt Strafe
Nach jeder Feinarbeit MUST es ein bis drei Sterne geben, je nach Zahl der Patzer. Wer das Werkzeug fast nur dranhält, bekommt höchstens zwei. Die Karteikarte am Foto SHALL den Durchschnitt zeigen. Patzer MUST NOT den Fortschritt verringern oder Angst machen.

#### Scenario: Ohne Patzer
- **WHEN** eine Feinarbeit ohne Patzer endet
- **THEN** gibt es drei Sterne

### Requirement: Unsichtbare Keime
Unsichtbare Keime MUST mit Keimlupe und Spülwasser geheilt werden.

#### Scenario: Keime besiegen
- **WHEN** alle Keime verschwunden sind und gespült wurde
- **THEN** ist der Zahn geheilt

### Requirement: Schritte unter der Lupe
Unter der Lupe MUST stattfinden: bohren, füllen, abdichten, ein gebohrtes Loch ausspülen, Zahn oder Zahnstumpf trocken pusten, mit Spülwasser gurgeln, Zahncreme auftragen, bürsten, abkratzen, Zahnseide nach einem Essensrest, Kleber auf Zahn oder Zahnfach, röntgen, betäuben, Keime jagen, Zunge abschaben und abspülen, Lippen abbürsten und eincremen. Die Lupe MUST jeweils die passende Stelle zeigen.

#### Scenario: Zunge
- **WHEN** der Zungenreiniger an die herausgestreckte pelzige Zunge kommt
- **THEN** zeigt die Lupe die Zunge, und der Pelz geht dort ab, wo geschabt wird

#### Scenario: Zunge wieder drin
- **WHEN** die Zunge während der Arbeit hereingeholt wird
- **THEN** schließt sich die Lupe, und die geleistete Arbeit bleibt

#### Scenario: Lippen bei geschlossenem Mund
- **WHEN** Balsam bei geschlossenem Mund auf trockene Lippen kommt
- **THEN** zeigt die Lupe die Lippen

### Requirement: Bis an den Rand bedecken
Zahncreme, Balsam und Kleber MUST die ganze Fläche bis an die Ränder bedecken. Fehlende Stellen SHALL auf sich aufmerksam machen.

#### Scenario: Rand vergessen
- **WHEN** nur die Mitte des Zahns eingeschäumt ist
- **THEN** ist der Schritt nicht fertig, und die freien Stellen funkeln

### Requirement: Sichtbare Wirkung
Solange ein Werkzeug richtig arbeitet, MUST durchgehend zu sehen sein, dass etwas weniger oder mehr wird. Nichts SHALL auf einen Schlag verschwinden.

#### Scenario: Belag
- **WHEN** die Bürste an einer Stelle reibt
- **THEN** wird der Belag dort nach und nach kleiner und durchsichtiger, bis er weg ist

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

### Requirement: Herausziehen
Essensreste MUST an ihrem gebogenen Weg entlang herausgezogen werden. Eine Möhre MUST erst durch Hin- und Herruckeln gelockert, eine Gräte erst ein Stück hineingeschoben werden. Er kommt nur mit, wo der Finger dem Weg folgt. Wer zu früh zieht oder den Weg länger verlässt, rutscht ab.

#### Scenario: Widerhaken
- **WHEN** an der Gräte gezogen wird, ohne sie vorher hineinzuschieben
- **THEN** rutscht die Hand ab, und die Gräte bleibt, wo sie ist

### Requirement: Zahn ziehen
Beim Ziehen MUST abwechselndes Wackeln nach links und rechts die Fasern lösen. Erst danach MUST der Zahn sich nach unten herausziehen lassen.

#### Scenario: Nur eine Seite
- **WHEN** der Zahn nur nach rechts gelehnt wird
- **THEN** löst sich nur eine Faser, bis er einmal links war

### Requirement: Wackelzahn-Schlinge
Der Faden MUST Punkt für Punkt um den Zahn gelegt werden, in beliebiger Richtung und mit Pausen. Danach MUST dreimal gezupft werden, solange Zahn und Faden grün sind. Es zählt der Beginn des Zupfens. Der grüne Moment SHALL immer wiederkommen.

#### Scenario: Zu früh gezupft
- **WHEN** gezupft wird, während nichts grün ist
- **THEN** zählt der Zug nicht und gilt als Patzer

### Requirement: Passende Krone
Aus zwei, drei oder vier Kronen je nach Stufe MUST die mit der Farbe der Nachbarzähne gewählt und mit drei Tippern befestigt werden.

#### Scenario: Falsche Farbe
- **WHEN** eine andere Krone aufgesetzt wird
- **THEN** springt sie zurück auf die Ablage

### Requirement: Ersatzzahn eindrehen
Der Ersatzzahn MUST mit kreisendem Finger rechtsherum eingedreht werden, bis der Ring grün ist, und dann durch Loslassen sitzen. Linksherum MUST NOT schaden.

#### Scenario: Weitergedreht
- **WHEN** nach Grün noch lange weitergedreht wird
- **THEN** gilt das einmal als Patzer, und der Zahn sitzt trotzdem

### Requirement: Weitungszange
Halten MUST die Zange öffnen. Dreimal MUST im grünen Bereich losgelassen werden. Zu frühes Loslassen MUST NOT als Patzer zählen.

#### Scenario: Zu weit
- **WHEN** der Zeiger über den grünen Bereich hinausläuft
- **THEN** schnappt die Zange zu, und die Runde beginnt neu

### Requirement: Eiszapfen auftauen
Der Eiszapfen MUST nur an seiner Spitze tauen und dabei von unten nach oben kürzer werden. Langes Föhnen weiter oben gilt außer bei „Sehr leicht“ als Patzer.

#### Scenario: Der Spitze folgen
- **WHEN** warme Luft an der Spitze bleibt
- **THEN** wird der Eiszapfen kürzer, bis er weg ist

### Requirement: Ganzer Mund unter der Lupe
Beim Abschluss MUST die Lupe die obere und untere Zahnreihe zeigen. Jeder Zahn MUST einzeln sauber werden, dort, wo gearbeitet wird. Reiben SHALL schneller putzen als Stillhalten. Beim Bleaching MUST erst Gel auf alle Zähne, dann wirkt das Licht.

#### Scenario: Ein Zahn vergessen
- **WHEN** alle Zähne bis auf einen sauber sind
- **THEN** ist der Schritt nicht fertig

#### Scenario: Schon sauber
- **WHEN** außer bei „Sehr leicht“ lange auf einem sauberen Zahn weitergearbeitet wird
- **THEN** kitzelt es, und das gilt als Patzer

### Requirement: Tropfenjagd
Beim Trocknen MUST der Luftstrom Tropfen vor sich herschieben. Angepustete Tropfen MUST durch die Wärme kleiner werden, bis sie verschwinden, und über den Zahnrand gepustet fallen sie hinunter. Berühren sich zwei, SHALL einer daraus werden, ohne dass Wasser dazukommt. Langes Föhnen auf trockene Stellen gilt außer bei „Sehr leicht“ als Patzer.

#### Scenario: Wegrollen
- **WHEN** neben einen Tropfen gepustet wird
- **THEN** rollt er vom Luftstrom weg und wird kleiner

#### Scenario: Zusammenfließen
- **WHEN** zwei Tropfen sich berühren
- **THEN** wird daraus ein größerer, und der Fortschritt sinkt nicht

#### Scenario: Trocken
- **WHEN** kein Tropfen mehr da ist
- **THEN** ist der Schritt geschafft

### Requirement: Keim-Strudel
Beim Spülen mit Spülwasser MUST Kreisen mit dem Finger, gleich in welche Richtung, einen Strudel machen, der die Keime schwindlig dreht. Sind alle schwindlig, MUST ein Wisch nach unten sie ausspucken. Langes, sehr wildes Kreisen gilt außer bei „Sehr leicht“ als Patzer.

#### Scenario: Kreisen
- **WHEN** der Finger im Wasser kreist
- **THEN** wird ein Keim nach dem anderen schwindlig

#### Scenario: Pause
- **WHEN** der Finger abhebt
- **THEN** beruhigt sich das Wasser, und schwindlige Keime bleiben schwindlig

#### Scenario: Ausspucken
- **WHEN** alle Keime schwindlig sind und nach unten gewischt wird
- **THEN** landen sie im Becken, und der Schritt ist geschafft

### Requirement: Bissprobe
Bei der Bissprobe MUST dreimal auf buntes Papier gebissen werden. Danach MUST jeder bunte Punkt auf dem Zahn wegpoliert werden.

#### Scenario: Zubeißen
- **WHEN** dreimal getippt wurde
- **THEN** sind bunte Punkte auf dem Zahn zu sehen

#### Scenario: Polieren
- **WHEN** der letzte Punkt weg ist
- **THEN** passt der Biss, und die Lupe schließt sich
