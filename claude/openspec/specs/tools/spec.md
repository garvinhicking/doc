# tools Specification

## Purpose

Beschreibt das Tablett am unteren Rand und wie Werkzeuge mit der Hand aufgenommen, geführt und zurückgelegt werden.

## Requirements

### Requirement: Werkzeugtablett
Auf Tablets MUST am unteren Rand genau ein Tablett mit fünf bis sieben Werkzeugen liegen. Es gibt vier Tabletts nach Aufgabe: Bohren, Putzen, Ziehen und Schönmachen. Mehrfach gebrauchte Werkzeuge SHALL auf mehreren Tabletts liegen dürfen.

#### Scenario: Anzahl
- **WHEN** die Behandlung läuft
- **THEN** liegen alle Werkzeuge des sichtbaren Tabletts außer dem benutzten darauf

### Requirement: Aufnehmen und Zurücklegen
Antippen MUST ein Werkzeug aktivieren und einen leeren Platz hinterlassen. Antippen des leeren Platzes MUST es zurücklegen. Es ist höchstens ein Werkzeug aktiv.

#### Scenario: Wechseln
- **WHEN** ein anderes Werkzeug angetippt wird, während eines aktiv ist
- **THEN** wird das erste zurückgelegt und das zweite aktiv

#### Scenario: Direkt ziehen
- **WHEN** ein Werkzeug vom Tablett direkt zum Mund gezogen wird
- **THEN** ist es aktiv und arbeitet dort ohne weiteres Antippen

### Requirement: Hand führt das Werkzeug
Das aktive Werkzeug MUST an einer Hand der Berührung folgen und arbeiten, solange gedrückt wird. Die Werkzeugspitze SHALL bei Touch oberhalb des Fingers liegen, damit der Zahn sichtbar bleibt.

#### Scenario: Schnelles Ziehen
- **WHEN** zwischen zwei Bildern mehrere Berührungspunkte eintreffen
- **THEN** werden alle Punkte in ihrer Reihenfolge verarbeitet

#### Scenario: Zweiter Finger
- **WHEN** ein Finger ein Werkzeug führt und ein zweiter eine Anweisung antippt
- **THEN** wird die Anweisung ausgeführt

#### Scenario: Loslassen
- **WHEN** der Finger abhebt
- **THEN** hört das Werkzeug auf zu arbeiten und bleibt aktiv

### Requirement: Vollständiger Werkzeugsatz
Tabletts und Dauerwerkzeuge MUST zusammen 27 Werkzeuge enthalten. Jedes hat ein eigenes Bild und ein eigenes Geräusch, und jedes in der Hand geführte eine eigene Bewegung.

#### Scenario: Bohren
- **WHEN** das Tablett Bohren sichtbar ist
- **THEN** liegen dort Röntgengerät, Spritze, Bohrer, Füllung und Dichtung

#### Scenario: Putzen
- **WHEN** das Tablett Putzen sichtbar ist
- **THEN** liegen dort Zahncreme, Bürste, Zahnseide, Zieher, Kratzer und Zungenreiniger

#### Scenario: Ziehen
- **WHEN** das Tablett Ziehen sichtbar ist
- **THEN** liegen dort Spritze, Weitungszange, Zahnzange, Ersatzzahn, Spülwasser und Bleaching-Lampe

#### Scenario: Schön machen
- **WHEN** das Tablett Schön machen sichtbar ist
- **THEN** liegen dort Kleber, Krone, Brücke, Zahnspange, Mundcreme und Rasierer

### Requirement: Tablettwechsel
Pfeile an beiden Enden des Tabletts MUST zum vorigen und nächsten Tablett blättern, nach dem letzten folgt das erste. Der Name des Tabletts SHALL während der Behandlung sichtbar sein. Ein aktives Werkzeug MUST beim Blättern in der Hand bleiben.

#### Scenario: Weiterblättern
- **WHEN** viermal vorwärts geblättert wird
- **THEN** liegt wieder das erste Tablett da und das aktive Werkzeug ist unverändert

#### Scenario: Fremdes Werkzeug ablegen
- **WHEN** das aktive Werkzeug nicht auf dem sichtbaren Tablett liegt
- **THEN** wird das Namensschild zur Ablage, und kurzes Antippen legt das Werkzeug zurück

#### Scenario: Finger liegt auf dem Schild
- **WHEN** der Finger beim Arbeiten an Zunge oder Lippen auf dem Schild liegt
- **THEN** bleibt das Werkzeug in der Hand

#### Scenario: Neuer Patient
- **WHEN** ein neuer Patient kommt
- **THEN** liegt das erste Tablett bereit

### Requirement: Hilfe findet das Tablett
Liegt das nötige Werkzeug auf einem anderen Tablett, MUST die Hilfe zuerst auf den kürzeren Weg dorthin zeigen und nach dem Blättern von selbst auf das Werkzeug.

#### Scenario: Werkzeug nicht sichtbar
- **WHEN** Hilfe angefordert wird und das nötige Werkzeug nicht auf dem sichtbaren Tablett liegt
- **THEN** zeigt sie auf einen Pfeil und nach dem Blättern auf Zahn und Werkzeug

### Requirement: Dauerwerkzeuge
Zahnspiegel, Keimlupe, Schlürfi, Spülbrause und Trockner MUST während der Behandlung neben dem Gesicht immer greifbar sein, unabhängig vom sichtbaren Tablett. Alle außer dem Zahnspiegel lassen sich wie Tablettwerkzeuge aufnehmen und zurücklegen.

#### Scenario: Blättern
- **WHEN** ein anderes Tablett erscheint
- **THEN** bleiben die Dauerwerkzeuge an ihrem Platz und lassen sich nehmen, ohne dass das Tablett wechselt

#### Scenario: Stromausfall
- **WHEN** während der Behandlung eine Lampe ausgeht
- **THEN** bleiben die Dauerwerkzeuge greifbar, nur der Zahnspiegel fehlt, bis es wieder hell ist

### Requirement: Werkzeugregal auf Handys
Auf Handys im Querformat MUST statt des Tabletts am unteren Rand rechts direkt neben dem Gesicht ein Regal stehen, das alle vier Tabletts untereinander zeigt und senkrecht scrollt. Antippen oder seitliches Herausziehen SHALL ein Werkzeug nehmen, senkrechtes Wischen MUST NOT eines nehmen.

#### Scenario: Scrollen
- **WHEN** ein Finger auf einem Werkzeug senkrecht wischt
- **THEN** bewegt sich das Regal und kein Werkzeug wird genommen

#### Scenario: Herausziehen
- **WHEN** ein Finger ein Werkzeug zur Seite aus dem Regal zieht
- **THEN** liegt es in der Hand und kann in derselben Bewegung benutzt werden

#### Scenario: Zweiter Finger
- **WHEN** ein zweiter Finger das Regal wischt, während der erste arbeitet
- **THEN** scrollt es und das Werkzeug in der Hand bleibt

#### Scenario: Ablegen
- **WHEN** der Platz des benutzten Werkzeugs aus dem Bild gescrollt ist
- **THEN** erscheint unten im Regal ein Feld, das es zurücklegt

#### Scenario: Kurzer Weg
- **WHEN** die Behandlung läuft
- **THEN** liegt das Regal zwischen Gesicht und Anweisungen, die ganz außen stehen

### Requirement: Regal führt zum Werkzeug
Bei „Leicht“ MUST das Regal selbst fahren, bis das nächste Werkzeug zu sehen ist, aber nie gegen einen aufliegenden Finger. Ist das gesuchte Werkzeug nicht im Bild, SHALL die Hilfe sagen und zeigen, ob es weiter oben oder unten steht.

#### Scenario: Neuer Schritt bei Leicht
- **WHEN** der nächste Schritt ein Werkzeug braucht, das nicht im Bild ist
- **THEN** fährt das Regal, bis es ganz zu sehen ist

#### Scenario: Hilfe bei Knifflig
- **WHEN** die Hilfe ein Werkzeug außerhalb des Bildes meint
- **THEN** zeigt ein Schild am Rand des Regals die Richtung

### Requirement: Freier unterer Rand auf Handys
Auf Handys MUST NOT etwas vom unteren Bildschirmrand gezogen werden müssen, auch nicht das Lätzchen.

#### Scenario: Lätzchen
- **WHEN** auf einem Handy die Vorbereitung läuft
- **THEN** liegt das Lätzchen links neben dem Patienten

### Requirement: Schlürfi einhängen
Solange Schlürfi in der Hand und der Mund offen ist, MUST an beiden Mundwinkeln ein kleiner Kreis zeigen, wo er hängen kann. Wird er dort losgelassen, MUST er hängen bleiben, dauerhaft Speichel absaugen und die Hand für ein anderes Gerät frei machen. Das gilt in jeder Stufe.

#### Scenario: Eingehängt
- **WHEN** Schlürfi am Mundwinkel losgelassen und danach ein anderes Gerät genommen wird
- **THEN** sinkt der Speichel weiter, während das andere Gerät arbeitet

#### Scenario: Daneben losgelassen
- **WHEN** Schlürfi fern von beiden Kreisen losgelassen wird
- **THEN** bleibt er in der Hand wie jedes andere Gerät

### Requirement: Schlürfi fällt heraus
Geht der Mund zu, gewollt oder von selbst, MUST Schlürfi herausfallen und wieder an seinem Platz liegen.

#### Scenario: Schlucken
- **WHEN** Schlürfi hängt und „Schlucken“ gesagt wird
- **THEN** fällt er heraus

### Requirement: Schlürfi zurückholen
Solange Schlürfi hängt, MUST sein Platz bei den Geräten leer sein. Antippen des leeren Platzes MUST ihn dorthin zurückholen, ohne das Gerät in der Hand zu ändern.

#### Scenario: Leeren Platz antippen
- **WHEN** Schlürfi hängt, der Bohrer in der Hand ist und der leere Platz angetippt wird
- **THEN** liegt Schlürfi wieder dort, und der Bohrer bleibt in der Hand
