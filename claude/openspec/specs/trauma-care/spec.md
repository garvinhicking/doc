# trauma-care Specification

## Purpose

Beschreibt Unfälle, Verletzungen, Werkzeuge und den Notfall des Unfallchirurgen samt fachlicher Leitplanken.

## Requirements

### Requirement: Unfälle
Jeder Patient MUST einen lustigen Unfallhergang nennen. Es SHALL mindestens diese Verletzungen geben: Knochenbruch, Schnittwunde, Kaktusstacheln, Verbrennung, Muskelriss, Beule, ausgekugelte Schulter, Finger in der Flasche. Dazu SHALL es Blutabnehmen, Reflexprüfung, Blutdruck, Ultraschall, EKG, Sauerstoffmessung und CT geben, am Labortisch Fett-Taxis, Blutsenkung, Blutzucker und Teststreifen. Darstellungen MUST NOT Blut oder offene Wunden zeigen.

#### Scenario: Neuer Patient
- **WHEN** ein Patient hereinkommt
- **THEN** erzählt er, was passiert ist, und die verletzten Stellen sind zu sehen

### Requirement: Knochenbruch
Ein Bruch MUST geröntgt, wie ein Puzzle eingerichtet, eingegipst, bemalt und am Ende aufgesägt werden.

#### Scenario: Bruchstück einpassen
- **WHEN** ein Bruchstück in die Nähe seines Platzes gezogen wird
- **THEN** rastet es ein

### Requirement: Fachlich richtig
Verbrennungen MUST mit Wasser gekühlt und sauber abgedeckt werden, nie mit Eis oder Salbe. Scherben MUST vor dem Säubern gezogen werden. Muskelverletzungen SHALL gekühlt, gestützt und hochgelagert werden. Bei der Wiederbelebung MUST zuerst angesprochen und die Atmung geprüft, dann die 112 gerufen, dann 30 Mal gedrückt und 2 Mal beatmet werden. Der Zieltakt SHALL zwischen 100 und 120 pro Minute liegen.

#### Scenario: Eis auf die Verbrennung
- **WHEN** Eis auf eine Verbrennung gelegt wird
- **THEN** hilft es nicht, und der Zettel erklärt, warum Wasser besser ist

### Requirement: Notfall
Der Notfall MUST in zwei Formen vorkommen: als Einlieferung mit Blaulicht und selten als theatralisches Umkippen mitten in der Behandlung. Die Wiederbelebung MUST immer gelingen, auch im falschen Takt. Danach SHALL der Patient aufspringen und tanzen. In der Behandlung MUST NOT jemand sterben oder Schmerzen zeigen. Der alberne Engel am Ende einer missglückten Rettungsfahrt ist davon ausgenommen.

#### Scenario: Falscher Takt
- **WHEN** 30 Mal ohne jeden Takt gedrückt und danach beatmet wird
- **THEN** wacht der Patient trotzdem auf

#### Scenario: Richtiger Takt
- **WHEN** im Takt der Musik gedrückt wird
- **THEN** leuchtet das Herz bei jedem Druck

### Requirement: Blut abnehmen
Beim Blutabnehmen MUST zuerst gestaut, die Ader ertastet und die Stelle gesäubert werden. Danach MUST die Nadel genau die Ader treffen und der Kolben langsam aufgezogen werden. Das Stauband MUST gelöst sein, bevor die Nadel herauskommt, dann SHALL ein Tupfer drücken. Danebenzielen MUST NOT wehtun oder etwas zurücknehmen.

#### Scenario: Ader ertasten
- **WHEN** der Finger der Ader näher kommt
- **THEN** wölbt sie sich stärker vor, bis sie nach kurzem Verweilen sichtbar bleibt

#### Scenario: Daneben
- **WHEN** die Nadel eine Weile neben der Ader ist
- **THEN** kichert der Patient, und es geht weiter wie zuvor

#### Scenario: Zu hastig gezogen
- **WHEN** der Kolben sehr schnell gezogen wird
- **THEN** folgt er nur langsam

#### Scenario: Losgelassen
- **WHEN** der Kolben mittendrin losgelassen wird
- **THEN** bleibt er stehen, und es geht dort weiter

### Requirement: Blutdruck messen
Die Manschette MUST umgelegt und aufgepumpt werden. Beim Ablassen MUST zweimal im richtigen Moment losgelassen werden: wenn das Klopfen beginnt und wenn es aufhört. Das Klopfen MUST auch ohne Ton zu sehen sein.

#### Scenario: Klopfen beginnt
- **WHEN** im grünen Bereich losgelassen wird
- **THEN** ist der erste Wert gemessen

### Requirement: Ultraschall
Nach dem Gel MUST der Schallkopf eine verborgene Stelle finden. Das Bild SHALL klarer werden, je näher er ist. Danach MUST erkannt werden, was zu sehen war.

#### Scenario: Gefunden
- **WHEN** der Schallkopf kurz auf der richtigen Stelle bleibt
- **THEN** ist auf dem Bildschirm deutlich zu sehen, was im Bauch ist

### Requirement: EKG
Vier farbige Klebepunkte MUST an ihre Plätze, dann MUST der Herzlinie gefolgt werden. Am Ende MUST die Punkte wieder ab.

#### Scenario: Punkte sitzen
- **WHEN** der vierte Punkt klebt
- **THEN** erscheint die Herzlinie

### Requirement: Sauerstoff messen
Der Clip MUST an den Finger, dann MUST zweimal tief durchgeatmet werden. Der Finger SHALL dabei rot leuchten.

#### Scenario: Durchgeatmet
- **WHEN** zweimal im grünen Bereich ausgeatmet wurde
- **THEN** steigt die Anzeige auf 99

### Requirement: CT
Vor dem CT MUST alles aus Metall abgelegt werden. Dann MUST der Patient in den Ring fahren und still halten. Zuletzt MUST das Bild scharf gestellt werden.

#### Scenario: Scharf gestellt
- **WHEN** der Regler an der richtigen Stelle losgelassen wird
- **THEN** ist zu sehen, was im Kopf los ist

### Requirement: Labortisch
Am Tisch neben dem Patienten MUST es vier Aufgaben geben: Fett-Taxis (schleudern, dann nach Größe einparken), Blutsenkung (Uhr vordrehen, dann ablesen, wie weit die Zellen gesunken sind), Blutzucker (Hände waschen, Streifen einstecken, Tropfen auftupfen, warten) und Teststreifen (eintauchen, warten, Farben vergleichen). Sie MUST NOT Werte als gut oder schlecht bewerten.

#### Scenario: Blutzucker
- **WHEN** der Finger noch klebrig von Marmelade ist
- **THEN** muss er zuerst gewaschen werden

#### Scenario: Blutsenkung
- **WHEN** die Uhr vorgedreht wird
- **THEN** sinken die Zellen langsam nach unten

### Requirement: Lunge und Füße
Der Unfallchirurg MUST die Lunge abhören und abklopfen, einen Lungentest mit Kerzen und einen Fußabdruck anbieten. Was in der Lunge zu hören ist, MUST auch zu sehen und zu lesen sein. Kein Fußabdruck MUST als falsch gelten.

#### Scenario: Lunge abhören
- **WHEN** das Stethoskop auf eine Stelle gehalten wird
- **THEN** erscheint das Geräusch als Bild, und am Ende wird es wiedererkannt

#### Scenario: Kerzen
- **WHEN** im grünen Feld losgelassen wird
- **THEN** geht eine Kerze aus

#### Scenario: Fußabdruck
- **WHEN** die Sohle bunt ist und auf das Papier gedrückt wird
- **THEN** entsteht ein Abdruck, zu dem das passende Bild gesucht wird

### Requirement: Gefäß-Ultraschall
Beim Gefäß-Ultraschall MUST nach dem Gel der Schallkopf an der Ader entlanggeführt und dann der Stau gesucht werden. Der Blutfluss MUST auf dem Bildschirm zu sehen sein.

#### Scenario: Stau gefunden
- **WHEN** der Schallkopf kurz über der Engstelle bleibt
- **THEN** sieht man die Blutkörperchen im Stau, und es heißt, dass der Ultraschall nur zeigt und nicht heilt
