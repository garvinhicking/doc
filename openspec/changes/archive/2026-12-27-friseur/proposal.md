# Frisör und Berufswahl

## Why

Das Spiel kennt bisher nur die Zahnarztpraxis. Kinder sollen am Startbild einen Beruf wählen können. Der Frisör ist der erste neue, weil Haare, Bart und Schminke viel freies Gestalten erlauben.

## What Changes

- Berufswahl auf dem Startbild: Zahnarzt oder Frisör, mit denselben Schwierigkeitsgraden, einer oder zwei Personen
- Frisörsalon mit Kundschaft, die Wünsche mitbringt
- Kopf von vorne, links, rechts und hinten; alle vier Ansichten zeigen denselben Kopf
- Haare: nass machen, föhnen, schneiden, scheren in vier Längen, kämmen, nachwachsen lassen, färben, Lockenwickler, Lockenstab, flechten, Dreadlocks, Knoten, Haarpins
- Bart: rasieren und mit Schablonen in Form bringen
- Gesicht: Lidschatten, Lidstrich, Wimperntusche, Rouge, Lippenstift, abschminken
- Schmuck: Ringe und Stecker für Nase, Augenbrauen, Lippe und Ohren, geklemmt statt gestochen
- Vorher- und Nachher-Bild zum Schluss

## Capabilities

### New Capabilities

- `professions`: Wahl des Berufs auf dem Startbild
- `salon-head`: Kopf in vier Ansichten mit Haaren, Bart, Schminke und Schmuck
- `salon-tools`: Werkzeuge des Salons und ihre Wirkung
- `salon-round`: Kundschaft, Wünsche, Hilfe, Abschluss und Wechsel

### Modified Capabilities

- `app-shell`: Das Maskottchen gehört zum gewählten Beruf

## Impact

Startbild, App-Einstieg, neuer Spielkern und neue Darstellung für den Salon, Klänge, Browsertest. Der Spielkern der Zahnarztpraxis bleibt unverändert.

Nicht enthalten: echtes 3D, Praxis-Wand, Album und Sammelheft für den Salon, verkleidete Figuren und Tiere als Kundschaft, zwei Personen gleichzeitig am Kopf, verschiebbare Bedienfelder im Salon, die Berufe Unfallchirurg, Optiker und Gastroenterologe (eigene Changes).
