# Design

## Context

Die Oberfläche kennt bisher genau ein Tablett.

## Goals / Non-Goals

**Goals:** jedes Werkzeug ist in höchstens zwei Tipps erreichbar und bleibt groß genug für Finger.

**Non-Goals:** Werkzeuge selbst sortieren.

## Decisions

- **Das sichtbare Tablett ist Zustand des Kerns.** Nur so können Hilfe und automatischer Spieler den Weg dorthin kennen.
- **Pfeile statt Reiter.** Vier Reiter in Fingergröße würden sieben Werkzeugen den Platz nehmen. Wischen entfällt, weil Ziehen vom Tablett bereits das Werkzeug aufnimmt.
- **Eingesetzte Teile (Krone, Brücke, Spange, Ersatzzahn) hält eine Pinzette.** So liegt jedes Werkzeug gleich in der Hand.

## Risks / Trade-offs

- [Kinder finden ein Werkzeug nicht] → Tablettname, Farbe und Hilfe, dazu doppelt ausgelegte Spülbrause.
