# Design

## Context

Minispiele liegen in `src/core/minigame-moves.ts` mit Hinweis, Patzern und Ende. Tests lassen einen automatischen Spieler nur dem Hinweis folgen. Übersicht und Hilfe übernehmen neue Spiele aus `PROBLEMS`.

## Goals / Non-Goals

**Goals:** Beide Spiele ohne Zeitdruck, in jeder Stufe lösbar, Fortschritt fällt nie.

**Non-Goals:** Echte Strömungsphysik.

## Decisions

- **Tropfenjagd `blow`:** Tropfen haben Ort, Geschwindigkeit und Wassermenge. Luft drückt sie vom Finger weg und nimmt Wasser. Der Fortschritt misst die Restmenge, deshalb ändert Verschmelzen ihn nicht. Der Finger direkt auf dem Tropfen wirkt auch, sonst könnten Kleine ihn endlos vor sich herschieben.
- **`thing` unterscheidet Loch und Stumpf**, weil der Zahn dahinter anders aussieht.
- **Keim-Strudel `swirl`:** Winkelgeschwindigkeit des Fingers um die Mitte treibt den Strudel, die Richtung ist egal. Keime werden nacheinander schwindlig. Danach zählt der Weg nach unten. Das Bild zeigt den Mund als Becken, weil an der Stelle je nach Krankheit ein Zahn oder eine Lücke ist.
- **Patzer sind gutmütig:** langes Föhnen auf Trockenem, anhaltend wildes Kreisen. Bei „Sehr leicht“ keine.
- **Die Feinarbeit „trocknen“ entfällt**, sie wird nirgends mehr gebraucht.

## Risks / Trade-offs

- [Kreisen gibt es schon beim Eindrehen] → Dort zählt eine Richtung und das Loslassen, hier Tempo und Wisch.
