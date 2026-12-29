## Context

Der Kern meldet die Nähe nur alle 0,55 Sekunden als Ereignis für den Klang.

## Decisions

- Der Zustand bekommt `hears` (Beschwerde und Nähe), in jedem Schritt neu berechnet. dazu Ort, Ringfüllung und ob Dranbleiben hilft. Wellen, Wort, Ring und Wackeln lesen nur daraus. Solange etwas noch nicht gefunden ist, schweigen gefundene Beschwerden.
- Abhören: Radius 56 bei „Leicht“, 42 bei „Knifflig“ (vorher 92), 2 Sekunden (vorher 0,9). Abseits der Stelle läuft der Ring in 1,5 Sekunden leer, statt sofort auf null zu springen: Kinderhände zittern.
- Der Bauch wackelt als Ganzes. Ein Wackeln an der Stelle selbst würde sie verraten.
- Der Finger zählt erst, wenn die Spitze die Stelle gefunden hat, wie bei der Brillenjagd. Sonst gäbe es zwei Suchpunkte, aber nur einen mit Wellen.
- Berufe nennen in `rings` die Schritte, die den gemeinsamen Ring brauchen. Ein Test zeichnet jeden Halte- und Reibeschritt mit wenig und viel Fortschritt und schlägt an, wenn beide Bilder gleich sind und der Ring fehlt.

## Risks / Trade-offs

- Auf Handys ist die Stelle bei „Knifflig“ nur gut 16 Pixel im Radius. Die Wellen führen hin, und kurzes Wegrutschen kostet wenig.
