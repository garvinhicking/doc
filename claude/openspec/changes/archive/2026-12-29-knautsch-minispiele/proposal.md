# Knautsch-Minispiele

## Why

Der Schönheitschirurg soll nicht nur kurios, sondern auch spannend sein. Vier Schlussspiele bringen Mechaniken, die es im Spiel noch nicht gibt: Risiko, Verformen, Spiegeln und Tempo.

## What Changes

- **Schlauchboot-Lippen:** pumpen und rechtzeitig aufhören, sonst saust der Patient wie ein Ballon davon
- **Gummigesicht:** ein federndes Gesicht mit Fingern und Klammern in eine Schattenform ziehen
- **Spiegel-Schnitt:** eine Gurkenmaske ausschneiden, die Schere spiegelt jede Bewegung auf die andere Seite, zu zweit schneidet jedes Kind eine Hälfte
- **Nasen-Fließband:** vorbeifahrenden Köpfen die passende Nase aufsetzen, das Band wird schneller
- Alle vier kommen in den Wechsel der Schlussspiele
- Einträge in „Alle Puzzles“: Schlauchboot-Lippen, Gummigesicht, Spiegel-Schnitt, Nasen-Fließband

## Capabilities

### New Capabilities

- `lip-pump`: Minispiel Schlauchboot-Lippen
- `rubber-face`: Minispiel Gummigesicht
- `mirror-cut`: Minispiel Spiegel-Schnitt
- `nose-belt`: Minispiel Nasen-Fließband

### Modified Capabilities

Keine. Der Wechsel der Schlussspiele ist in `koerperpumpe` geregelt und gilt für alle.

## Impact

Baut auf `schoenheitschirurg` und `koerperpumpe` auf. Vier kleine eigene Kerne mit je einer Szene, dazu Klänge, „Alle Puzzles“, README und Browsertest.

Nicht enthalten: Bestenlisten, eigene Fotos verformen, Schneiden an Haut, diese Spiele in anderen Berufen.
