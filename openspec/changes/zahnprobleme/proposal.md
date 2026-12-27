# Alle Zahnprobleme

## Why

Bisher gibt es nur Loch und Belag. Erst die übrigen Probleme geben den 24 Werkzeugen eine Aufgabe und jedem Patienten einen eigenen Befund.

## What Changes

- Elf neue Probleme: fauler Zahn, abgebrochener Zahn, Zahnlücke, Essensrest, Wackelzahn, Zahnfleischentzündung (Parodontitis), Zahnstein, Wurzelentzündung, schräger Zahn, belegte Zunge, trockene und spröde Lippen
- Zunge und Lippen sind eigene Behandlungsorte
- Belag bekommt schäumende Zahncreme als ersten Schritt
- Betäubung nimmt dem Patienten für eine Weile die Angst
- Der erste Patient hat leichte Probleme, danach wird aus allen gemischt
- Anleitung nennt das Problem beim Namen

Nicht Teil dieses Changes: Probleme der Spaßfiguren (Eiszapfen, Fischgräte, Knochen) und Hindernisse vor dem Mund. Eine Härtelampe kommt nicht dazu, der gewünschte Werkzeugsatz bleibt bei 24.

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `treatment`: alle Probleme mit ihren Behandlungsketten, Zunge und Lippen, Betäubung
- `help-and-progress`: Anleitung nennt das Problem

## Impact

`src/core/content.ts`, `src/core/geometry.ts`, `src/core/game.ts`, Munddarstellung, Texte.
