# Design

## Context

Ein Zahn ist im Spiel nur 60 Einheiten breit, ein Kinderfinger verdeckt ihn. Punktgenaues Arbeiten braucht eine Vergrößerung.

## Goals / Non-Goals

**Goals:** ein gemeinsamer Unterbau für alle Aufgaben, ohne Renderer testbar, für 7- und 12-Jährige.

**Non-Goals:** Zeitdruck, Verlieren, freies Zeichnen.

## Decisions

- **Ein Raster von 17 × 23 Feldern** statt Pixelmasken: im Kern deterministisch und billig.
- **Muster aus eigenem Zufall je Patient und Zahn,** damit Bohrloch und Füllung dieselbe Form haben.
- **Lupe steht fest auf dem Bildschirm.** Der Kopf wackelt dahinter weiter, die Arbeitsfläche nicht.
- **Wachsende Spitze als Hilfe** statt Überspringen: niemand scheitert, und Mühe lohnt sich trotzdem.
- **Höchstens etwa drei Lupen je Patient,** sonst zieht es sich.

## Risks / Trade-offs

- [Ein Patient dauert länger] → „Leicht“ hat eine größere Spitze und Nachsicht beim Rest.
