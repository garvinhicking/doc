# Gastroenterologe mit Minispiel „Ass Zero“

## Why

Ein Rennspiel durch den Darm ist genau der schräge Humor des Spiels und bringt zum ersten Mal Tempo hinein.

## What Changes

- Neuer Beruf „Gastroenterologe“ in der Berufswahl, mit einer ganzen Praxis und dem Rennen „Ass Zero“ als Höhepunkt jedes Besuchs
- **Praxis:** ein bis drei Bauchprobleme je Patient (Blähbauch, Verschlucktes, Sodbrennen, Verstopfung, Bauchgrummeln), abhören, röntgen, behandeln, Pupse messen
- **Vorbereitung:** Po-Backen auseinander, Gleitgel, Kameralicht an
- **Strecke:** Start am Po-Rand, dann ein Tunnel, der sich leicht in alle Richtungen windet, Ziel sind die Zähne, von innen gesehen. Jede Strecke entsteht zufällig, gleicher Seed ergibt die gleiche Strecke
- **Steuern:** Der Lichtpunkt der Kamera folgt dem ziehenden Finger nach links, rechts, oben und unten und treibt langsam zur Mitte zurück. Gas und Bremse wirken in einem kleinen Bereich
- **Hindernisse:** Polypen am Rand, enge Kurven, Rote-Bete-Pfützen zum Ausrutschen, Kaka-Klümpchen, die kurz auf der Linse kleben
- **Schlinge:** Polypen im richtigen Moment abknipsen bringt Punkte, dagegenfahren bremst
- **Zusammenstoß:** kurzes Aufblinken, dann geht es langsam weiter. Ein kleines Gesicht des Patienten verzieht sich dabei
- **Karte:** gewundener Darm mit einem Punkt für den Fortschritt
- **Dauer:** etwa zwei Minuten, ohne Ausscheiden
- **Weitere Ideen:** Pupswolken als Turbo, Darmbakterien als Zuschauer mit Fähnchen, wechselnde Abschnitte (Dickdarm, Dünndarm, Magen mit Säuresee, Speiseröhre), Geisterfahrt gegen die eigene Bestzeit
- **Zu zweit:** nacheinander auf derselben Strecke, die erste Fahrt ist als Geist zu sehen

## Capabilities

### New Capabilities

- `belly-practice`: Bauchprobleme, Untersuchung, Behandlung und Übergang ins Rennen
- `race-track`: zufällige Strecke, Abschnitte und Hindernisse
- `race-driving`: Steuerung, Tempo, Zusammenstöße und Ziel
- `race-display`: Tunnel, Karte und Gesicht des Patienten

### Modified Capabilities

- `professions`: weiterer Beruf zur Wahl, Bedienung ohne Werkzeuge
- `options`: Schalter „Weniger wackeln“

## Impact

Eigener Spielkern für Praxis, Strecke und Fahrt, Tunneldarstellung mit gestaffelten Ringen, Musik mit Tempo. Auf schwachen Tablets muss der Tunnel flüssig laufen.

Entschieden:

- Der Name bleibt „Ass Zero“.
- Statt Blutlachen gibt es rutschige Rote-Bete-Pfützen.
- Die Optionen bekommen den Schalter „Weniger wackeln“.

Nicht enthalten: echte Untersuchungen und Diagnosen, Rennen gegeneinander über das Netz.
