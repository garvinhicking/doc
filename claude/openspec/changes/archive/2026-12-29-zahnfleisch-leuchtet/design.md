# Design

## Context

`nextStep` in `src/core/game.ts` kennt den Zahn, der dran ist. Zu sehen ist er bisher nur, solange `state.hint` läuft. Das Zahnfleisch zeichnet `MouthView` in `src/render/mouth.ts` als zwei durchgehende Bänder, die nur bei geänderter Mundform neu entstehen. Der sichtbare Streifen über und unter den Zähnen ist schmal.

## Goals / Non-Goals

**Goals:**
- Ohne Renderer prüfbar, welcher Zahn leuchtet
- Auf dem Tablet auf einen Blick zu erkennen, auch neben der Hand

**Non-Goals:**
- Andere Reihenfolge der Zähne
- Neue Hinweisform für das Fragezeichen

## Decisions

- **Der Kern entscheidet, der Renderer zeichnet.** Eine Abfrage `glowingTooth(state)` liefert den Zahn oder `null`. Sie nutzt `nextStep` (Schritte `tooth` und `tray` mit Zahn), die Stufe `simple`, `closeup === null` und `TOOTH_COUNT`. So zeigen Leuchten, Fragezeichen und bereitgelegtes Gerät immer denselben Zahn. Eine eigene Auswahl im Renderer könnte davon abweichen.
- **Dauerhinweis `hint` nicht mitbenutzen.** Er würde zusätzlich Knöpfe und Zettel blinken lassen und hängt am Schalter „Hilfe“.
- **Eigene Ebene vor Bart, Lippe und Speichel.** Der erste Entwurf lag wie das echte Zahnfleisch im Mund. Bildschirmfotos zeigten, dass Schnurrbart, Lippe und Speichel es fast ganz verdecken. Jetzt liegt am aktiven Zahn ein leuchtendes Stück Zahnfleisch davor, das sich an den Zahnhals schmiegt. Der Zahn selbst bleibt frei.
- **Bei entzündetem Zahnfleisch nur ein leuchtender Rand**, sonst wäre die Krankheit selbst verdeckt.
- **Form:** Bogen am Zahnhals nach `toothBox`, etwas breiter als der Zahn, mit Tuschelinie, von Zahnfleischrosa bis Leuchtgelb, dahinter ein weicher Schein aus mehreren durchscheinenden Schichten. Keine Filter, wegen der Leistung auf Tablets.
- **Puls über Deckkraft und leichte Größe**, etwa ein Schlag pro Sekunde, nie ganz dunkel. Gezeichnet wird nur bei neuem Zahn oder neuer Mundform, sonst ändern sich nur `alpha` und `scale`. Das bleibt weit unter der Grenze für Flackern und bewegt das Bild nicht, deshalb gilt es auch mit „Weniger wackeln“.

## Risks / Trade-offs

- [Bärte und schiefe Münder verdecken die Stelle] → Eigene Ebene davor. Prüfung mit Bildschirmfotos für obere, untere, innere und äußere Zähne.
- [Vor dem ersten Handgriff kann der Zahn wechseln, weil `nextStep` das offene Tablett bevorzugt] → Leuchten und Gerät wechseln gemeinsam. Ein Test sichert, dass der Zahn beim Arbeiten bis zur Heilung bleibt.
