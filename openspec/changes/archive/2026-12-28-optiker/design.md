# Design

## Context

Letzter Beruf auf dem gemeinsamen Kern `clinic`. Er wird aus Optiker und Augenarzt gemischt.

## Goals / Non-Goals

**Goals:** Kinder erleben unscharfes Sehen; Brillen verändern Gesichter sofort und bleiben sichtbar.

**Non-Goals:** echter Sehtest, Bildfilter.

## Decisions

- **Unschärfe als mehrfaches, versetztes, durchscheinendes Zeichnen.** Alternative Bildfilter: braucht eine Grafikkarte und fehlt ohne sie ganz.
- **Schärfe je Gegenstand nach Abstand zur Lupe** statt Maske. So bleibt es bei einfachen Zeichnungen.
- **Brille, Linsen und Pflaster werden aus den gelösten Fällen abgeleitet**, kein neuer Zustand.
- **Finden durch kurzes Verweilen**, nicht durch Tippen. Das geht mit einem Finger und verhindert Glückstreffer beim Wischen.

## Risks / Trade-offs

- [Doppelbild kostet Zeichenzeit] → höchstens fünf Kopien, nur wenige Gegenstände
- [Rot-Grün-Schwäche] → Farbtest wertet nie, jedes Bild lässt sich finden
