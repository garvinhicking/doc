# salon-tools Specification

## Purpose

Legt fest, was die Werkzeuge im Frisörsalon tun, wo sie wirken und welche Auswahl sie bieten.

## Requirements

### Requirement: Vier Ablagen
Die Werkzeuge MUST auf vier Ablagen liegen: Schneiden, Frisur, Bart und Schmuck, Schminken. Werkzeuge mit Farben, Längen oder Formen SHALL diese Auswahl neben dem Kopf zeigen, solange sie in der Hand sind.

#### Scenario: Farbe wählen
- **WHEN** die Haarfarbe in der Hand ist
- **THEN** stehen acht Farben zur Wahl, und die gewählte ist markiert

### Requirement: Waschen und Föhnen
Die Brause MUST Haare nass machen, der Föhn MUST sie trocknen. Shampoo MUST nur in nassem Haar schäumen. Schmutz MUST erst mit Shampoo beim Ausspülen verschwinden.

#### Scenario: Nass und wieder trocken
- **WHEN** eine Strähne nass gemacht, schamponiert, ausgespült und geföhnt wird
- **THEN** ist sie sauber und trocken

### Requirement: Kürzen und Nachwachsen
Die Schere MUST eine Strähne dort kürzen, wo sie schneidet. Der Haarschneider MUST auf glatt, 6, 12 oder 25 Millimeter kürzen, anfangs auf 25, und MUST NOT Haare verlängern. Das Haarwuchsmittel MUST Haare und Bart nachwachsen lassen, damit sich jeder Schnitt rückgängig machen lässt.

#### Scenario: Schnittstelle
- **WHEN** die Schere eine lange Strähne auf halber Höhe trifft
- **THEN** ist sie danach etwa halb so lang

#### Scenario: Schon kürzer
- **WHEN** der Haarschneider mit 25 Millimetern über kürzere Haare fährt
- **THEN** bleiben sie, wie sie sind

#### Scenario: Zu viel abgeschnitten
- **WHEN** das Haarwuchsmittel auf eine glatte Stelle kommt
- **THEN** wächst dort wieder Haar

### Requirement: Frisuren
Flechten, Dreadlocks und Knoten MUST je Strähne gelten und eine Mindestlänge brauchen. Lockenwickler MUST nasses Haar brauchen und beim Föhnen eine Locke ergeben, der Lockenstab MUST trockenes Haar brauchen. Der Kamm MUST jede Frisur und jeden Haarpin wieder lösen und loses Haar zum Glänzen bringen. Passt etwas nicht, SHALL der Hinweis sagen, was zuerst nötig ist.

#### Scenario: Lockenwickler
- **WHEN** eine nasse Strähne aufgedreht und trocken geföhnt wird
- **THEN** springt der Wickler ab und die Strähne ist lockig

#### Scenario: Lockenstab auf nassem Haar
- **WHEN** der Lockenstab eine nasse Strähne berührt
- **THEN** zischt es, die Strähne bleibt glatt und der Hinweis nennt den Föhn

#### Scenario: Zu kurz
- **WHEN** eine sehr kurze Strähne geflochten werden soll
- **THEN** bleibt sie, wie sie ist, und der Hinweis nennt das Haarwuchsmittel

### Requirement: Bart in Form
Der Rasierer MUST Barthaare entfernen. Eine angelegte Schablone MUST die Haare darunter schützen und SHALL beim Griff zur Schminke abgehen. Ohne Bart MUST NOT eine Schablone halten. Zur Wahl SHALL Schnurrbart, Ziegenbart, Koteletten und Musketier stehen.

#### Scenario: Mit Schablone
- **WHEN** eine Schablone anliegt und das ganze Gesicht rasiert wird
- **THEN** bleibt genau die Form der Schablone stehen

### Requirement: Schminken
Lidschatten, Lidstrich, Wimperntusche, Rouge und Lippenstift MUST an der passenden Stelle des Gesichts wirken und nirgends sonst. Das Wattepad MUST alles wieder entfernen.

#### Scenario: Lippenstift am Auge
- **WHEN** der Lippenstift am Auge angesetzt wird
- **THEN** ändert sich nichts, und die Kundschaft kichert

### Requirement: Schmuck zum Klemmen
Ringe und Stecker MUST an Nase, beiden Augenbrauen, Lippe und beiden Ohren halten. Nochmaliges Antippen MUST sie abnehmen. Der Schmuck SHALL als geklemmt beschrieben sein und nicht wehtun.

#### Scenario: Anklemmen und abnehmen
- **WHEN** eine Schmuckstelle zweimal mit demselben Schmuck angetippt wird
- **THEN** ist sie erst geschmückt und danach wieder leer
