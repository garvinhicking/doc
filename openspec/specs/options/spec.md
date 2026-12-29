# options Specification

## Purpose

Lässt Kinder das Spiel an ihre Hände anpassen, damit sie beim Arbeiten alles sehen.

## Requirements

### Requirement: Optionen öffnen
Startbild und Spiel MUST einen Knopf für die Optionen haben. Solange sie im Spiel offen sind, SHALL das Spiel anhalten. Die Auswahl MUST nach einem Neuladen erhalten bleiben; ohne Speicher gilt sie bis dahin.

#### Scenario: Mitten im Spiel
- **WHEN** die Optionen während der Behandlung geöffnet und geschlossen werden
- **THEN** geht es an derselben Stelle weiter, und die Auswahl gilt sofort

### Requirement: Handversatz
Die Optionen MUST die Wahl zwischen Automatisch, Links, Rechts, Oben und Unten bieten. Bei einer Richtung MUST die Spitze des Instruments bei Berührung etwa einen Finger und eine halbe Tippfläche breit in dieser Richtung neben dem Finger arbeiten, auch unter der Lupe. Bei „Automatisch“ SHALL sie um eine halbe Tippfläche höher über dem Finger arbeiten als dicht darüber. Alle Zähne MUST erreichbar bleiben, dafür SHALL der Abstand nahe am Rand schrumpfen.

#### Scenario: Links
- **WHEN** „Links“ gewählt ist und ein Finger rechts neben einem Zahn aufliegt
- **THEN** arbeitet das Instrument an diesem Zahn und nichts davon liegt unter dem Finger

#### Scenario: Finger landet auf einem Knopf
- **WHEN** die Spitze genau auf einer Stelle liegt, die das Werkzeug in der Hand braucht, der Finger dabei aber auf einem Knopf, Werkzeug oder Helfer aufsetzt
- **THEN** wird gearbeitet, sobald der Finger liegen bleibt oder sich bewegt, und nur ein kurzes Tippen bedient den Knopf

#### Scenario: Automatisch
- **WHEN** nichts gewählt wurde
- **THEN** arbeitet die Spitze über dem Finger und ist dabei zu sehen

#### Scenario: Maus
- **WHEN** mit der Maus gespielt wird
- **THEN** bleibt die Spitze am Mauszeiger

### Requirement: Weniger wackeln
Die Optionen MUST einen Schalter „Weniger wackeln“ haben. Ist er an, MUST das Bild im Rennen ruhiger bleiben: kein Rütteln, kein Drehen, sanftere Schwenks. Strecke und Schwierigkeit MUST gleich bleiben. Wünscht das Gerät weniger Bewegung, SHALL er von Anfang an eingeschaltet sein.

#### Scenario: Eingeschaltet
- **WHEN** „Weniger wackeln“ an ist und der Lichtpunkt anstößt
- **THEN** rüttelt das Bild nicht, und der Zusammenstoß ist trotzdem zu erkennen

### Requirement: Zurück ins Hauptmenü
Während des Spiels MUST in den Optionen ein Knopf ins Hauptmenü führen. Weil der Besuch dabei endet, MUST er erst nach einer Rückfrage wirken. Im Hauptmenü SHALL der zuletzt gespielte Beruf und die Schwierigkeit vorausgewählt sein, beides MUST sich dort ändern lassen. Fotos auf dem Weg ins Album MUST vorher ankommen. Gehen Fotos verloren, MUST die Rückfrage das sagen. Ein Doppeltipp MUST NOT als Antwort gelten.

#### Scenario: Schwierigkeit umstellen
- **WHEN** im Spiel „Hauptmenü“ gewählt und bestätigt wird
- **THEN** erscheint das Startbild mit demselben Beruf, und die Schwierigkeit lässt sich neu wählen

#### Scenario: Aus Versehen getippt
- **WHEN** „Hauptmenü“ nur einmal angetippt und danach „Fertig“ gewählt wird
- **THEN** geht das Spiel an derselben Stelle weiter

#### Scenario: Auf dem Startbild
- **WHEN** die Optionen vom Startbild aus geöffnet werden
- **THEN** ist der Knopf nicht zu sehen

### Requirement: Hilfe einschalten
Die Optionen MUST einen Schalter „Hilfe“ haben, der ab Werk aus ist. Ist er an, SHALL in jedem Beruf ständig zu sehen sein, was das Fragezeichen zeigt. Bei Rätseln und freier Auswahl MUST NOT die Lösung verraten werden, sie kommt nur auf „?“. Ist er aus, MUST Hilfe nur nach dem Antippen von „?“ erscheinen, nie nach Ablauf einer Zeit. In Rennen und Minispielen gilt weiter nur das Fragezeichen. Das leuchtende Zahnfleisch bei „Sehr leicht“ MUST unabhängig vom Schalter zu sehen sein.

#### Scenario: Ausgeschaltet
- **WHEN** der Schalter aus ist und lange nichts geschieht
- **THEN** erscheint keine Hilfe

#### Scenario: Eingeschaltet
- **WHEN** der Schalter an ist
- **THEN** sind nächstes Werkzeug und nächste Stelle ohne Antippen markiert, auch nach jedem Schritt

#### Scenario: Wieder ausgeschaltet
- **WHEN** der Schalter mitten im Besuch ausgeschaltet wird
- **THEN** verschwindet die Hilfe sofort

#### Scenario: Sehr leicht ohne Hilfe
- **WHEN** der Schalter aus ist und bei „Sehr leicht“ ein Zahn dran ist
- **THEN** leuchtet dessen Zahnfleisch, ohne dass „?“ angetippt wurde

### Requirement: Finger und Spitze treffen
Wo ein Werkzeug eine bestimmte Stelle treffen muss, MUST sowohl die Spitze als auch der Finger als Treffer zählen (Ausnahmen: Suchen mit dem Stethoskop, Großflächiges beim Frisör), in jeder Einstellung des Handversatzes und auch unter der Lupe. Trifft die Spitze, MUST sie Vorrang haben. Der Finger MUST nur an Stellen zählen, die das Werkzeug gerade braucht. Was gegriffen wurde, MUST bis zum Loslassen demselben Punkt folgen.

#### Scenario: Spitze daneben, Finger trifft
- **WHEN** die Spitze neben der gesuchten Stelle liegt und der Finger darauf
- **THEN** zählt es als Treffer

#### Scenario: Beide treffen Verschiedenes
- **WHEN** Spitze und Finger auf zwei möglichen Stellen liegen
- **THEN** gilt die Stelle unter der Spitze, und nur sie

### Requirement: Der Finger schadet nie
Der Finger MUST NOT Fehler, Beschwerden, Absagen oder Quatsch auslösen. Nach einem Treffer mit dem Finger MUST NOT die daneben ruhende Spitze Beschwerden auslösen, solange die Hand dort bleibt.

#### Scenario: Finger auf etwas Falschem
- **WHEN** nur der Finger auf einem Zahn liegt, der dieses Werkzeug nicht braucht
- **THEN** geschieht durch den Finger nichts

#### Scenario: Spitze ruht auf einem gesunden Zahn
- **WHEN** der Finger einen Schritt fertig gemacht hat und die Spitze dabei auf einem anderen Zahn liegt
- **THEN** beschwert sich niemand

### Requirement: Großflächiges nur mit der Spitze
Beim Frisör SHALL allein die Spitze arbeiten, wo etwas großflächig wirkt oder sich etwas entfernen lässt: Waschen, Föhnen, Haarwasser, Schneiden, Rasieren, Färben, Kämmen und Abschminken.

#### Scenario: Haare schneiden
- **WHEN** die Schere neben den Haaren ist und der Finger auf einer Strähne liegt
- **THEN** bleibt die Strähne, wie sie ist

### Requirement: Suchen mit dem Stethoskop
Beim Abhören MUST NOT der Finger eine Beschwerde finden, auf der das Stethoskop noch nicht war. War es dort und ist der Fortschritt noch nicht verloren, MUST auch der Finger auf der Stelle zählen.

#### Scenario: Finger zufällig auf der Stelle
- **WHEN** der Finger auf einer noch nicht gehörten Stelle ruht und das Stethoskop daneben
- **THEN** geschieht nichts

#### Scenario: Nachgefasst
- **WHEN** das Stethoskop die Stelle schon gehört hat und gleich danach der Finger auf ihr liegt
- **THEN** geht das Abhören weiter

### Requirement: Erst zielen, dann auslösen
Die Optionen MUST einen Schalter „Zielknopf“ haben, der ab Werk aus ist und gemerkt wird. Ist er aus, MUST das Werkzeug wie bisher bei Berührung arbeiten. Ist er an, MUST ein Finger das Werkzeug nur führen, und es MUST genau so lange arbeiten, wie der Zielknopf gedrückt ist. Dann zählt allein die Stelle unter der Spitze, sie SHALL mit einem Fadenkreuz markiert sein. Maus, bloßer Finger, Rennen und Minispiele MUST NOT den Knopf brauchen.

#### Scenario: Ring platzieren
- **WHEN** mit Zielknopf ein Ring über Nase und Ohr geführt wird
- **THEN** wird nichts gestochen, bis der Knopf gedrückt wird, und dann genau an der Spitze

#### Scenario: Zwei Finger
- **WHEN** ein Finger zielt und ein zweiter den Knopf hält, während der erste sich bewegt
- **THEN** arbeitet das Werkzeug die ganze Zeit an der Spitze, bis der Knopf losgelassen wird

#### Scenario: Nacheinander mit einer Hand
- **WHEN** der zielende Finger abhebt und danach den Knopf drückt
- **THEN** ist das Werkzeug liegen geblieben und arbeitet dort

#### Scenario: Ausgeschaltet
- **WHEN** der Schalter aus ist
- **THEN** ist kein Zielknopf zu sehen, und das Werkzeug arbeitet beim Berühren

### Requirement: Platz des Zielknopfs
Der Zielknopf SHALL nur zu sehen sein, solange ein Werkzeug in der Hand ist und gebraucht werden kann. Er MUST sich an einem Griff an jede Stelle des Bildschirms schieben lassen und dort auch nach einem Neuladen liegen. Er MUST NOT die Knöpfe in der Ecke verdecken oder den Bildschirm verlassen. Zweimaliges Antippen des Griffs SHALL ihn zurücklegen. Verschieben MUST NOT das Werkzeug auslösen.

#### Scenario: Nach rechts geschoben
- **WHEN** der Knopf am Griff auf die rechte Seite gezogen und die Seite neu geladen wird
- **THEN** liegt er wieder rechts

### Requirement: Handgriff beim Auslösen
Beim Druck auf den Zielknopf MUST jedes Werkzeug sichtbar die Bewegung machen, die zu seiner echten Bedienung passt, auch wenn es nichts trifft. Der Knopf SHALL diesen Handgriff benennen.

#### Scenario: Ohne Treffer
- **WHEN** der Zielknopf mit einem Werkzeug über einer leeren Stelle gedrückt wird
- **THEN** bewegt es sich trotzdem wie beim Arbeiten

### Requirement: Arm je Bildschirmhälfte
Arbeitet das Werkzeug in der linken Bildschirmhälfte, MUST der linke Arm von links kommen, in der rechten der rechte von rechts, bei jedem Handversatz und in jeder Bedienungsart. Um die Mitte herum SHALL er nicht hin und her springen.

#### Scenario: Von links nach rechts
- **WHEN** das Werkzeug bei einem beliebigen Handversatz aus der linken in die rechte Bildschirmhälfte wandert
- **THEN** wechselt der Arm vom linken zum rechten

#### Scenario: Zittern in der Mitte
- **WHEN** das Werkzeug sich in der Mitte nur wenig hin und her bewegt
- **THEN** bleibt der Arm auf seiner Seite

### Requirement: Schwierigkeit in den Optionen
Die Optionen MUST „Sehr leicht“, „Leicht“ und „Knifflig“ anbieten. Die Wahl MUST sofort gelten, auch mitten im Besuch, ohne dass etwas Geleistetes verloren geht, und nach einem Neuladen erhalten bleiben. Startbild und Optionen MUST dieselbe Wahl zeigen. Wie viele Beschwerden oder Wünsche jemand hat, SHALL sich erst beim nächsten Besuch ändern.

#### Scenario: Mitten im Besuch umstellen
- **WHEN** während einer Behandlung in den Optionen eine andere Stufe gewählt wird
- **THEN** geht es an derselben Stelle in der neuen Stufe weiter

#### Scenario: Neu laden
- **WHEN** eine Stufe gewählt und die Seite neu geladen wird
- **THEN** ist sie auf dem Startbild und in den Optionen ausgewählt
