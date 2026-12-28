# Design

## Context

Setzt den Change `schoenheitschirurg` voraus. `FinaleMode` kennt bisher genau ein Schlussspiel je Beruf, `PuzzleTask` hat dafür nur `{ kind: 'finale' }`. `drawBody` zeichnet Arme und Beine schon mit `limb(…, Dicke, …)`, Rumpf und Kleidung aber mit festen Umrissen. Ein Skelett gibt es nicht.

## Goals / Non-Goals

**Goals:** jeder Teil stufenlos von Knochen bis Ballon; mehrere Schlussspiele je Beruf; bestehende Häkchen bleiben gültig.

**Non-Goals:** Physik weicher Körper, Änderungen an `drawBody` für andere Berufe.

## Decisions

- **Eigener Kern `src/core/pump.ts`.** Ein Wert von -1 (Knochen) über 0 (normal) bis 1 (prall) je Körperteil, dazu Schlauch, Bestellung und Zeit. „Wieder normal“ heißt, alle Werte laufen auf 0, damit ist die Rückkehr zum Ausgangskörper garantiert.
- **Ziele liegen in Bändern** (prall ab 0,7, normal bis 0,2 Abstand, leer unter -0,7), damit Kinderfinger sie treffen.
- **Eigene Körperzeichnung `pump-body.ts`** statt Parameter in `drawBody`. Umrisse wachsen aus den Werten, unter -0,5 blendet die Haut zum Knochen über. Alternative `drawBody` erweitern: Risiko für vier Berufe.
- **Kleidung bleibt immer an** und dehnt sich oder schlottert.
- **Kopf über Skalierung von `SalonHeadView`**, leer durch einen gezeichneten Schädel mit den Haaren des Patienten ersetzt.
- **`FinaleMode` nimmt eine Liste.** Die Reihenfolge entsteht aus dem Zufallswert, die Falten-Flucht steht vorn. Berufe mit einem Schlussspiel verhalten sich wie bisher.
- **`PuzzleTask` bekommt ein optionales Feld für das gemeinte Schlussspiel.** Kennungen und Marken der vorhandenen Einträge bleiben gleich, der Snapshot-Test belegt es.

## Risks / Trade-offs

- [Wirkt wie Spott über dicke oder dünne Menschen] → alle Teile einzeln, absurd übertrieben, keine Wertung, Sperrliste gilt auch hier, eigener Punkt im Review
- [Skelett macht Angst] → grinst, trägt Kleidung und Haare, tanzt
- [Pumpe wird nachgeahmt] → Schlauch steckt an einem aufgeklebten Ventil, nie an einer Körperöffnung, Hinweis am Ende
- [Prall gepumpt passt nicht aufs Bild] → Grenzen im Anordnungstest für alle Bildschirmgrößen
