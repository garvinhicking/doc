# Design

## Context

Die Überschrift war Text in der Comic-Schrift und wechselte mit dem Beruf.

## Goals / Non-Goals

**Goals:** Ein Name für alles, jedes Mal ein neuer Anblick, immer lesbar.

**Non-Goals:** Neue Figuren oder neue App-Symbole.

## Decisions

- **Eigene Buchstaben statt Schrift:** „Sloppy“ besteht aus dicken Strichen mit bekannten Maßen. Nur so sitzen Haare, Zähne oder Verbände genau.
- **Neun Motive, je eines pro Arztart:** Jedes weiß, an welche Buchstaben es passt. Pro Start werden vier verteilt. Das Motiv des gewählten Arztes ist immer dabei.
- **Rein gerechnet:** Eine Funktion macht aus einer Zahl den Schriftzug, damit Tests alle Verteilungen prüfen können.
- **Für Vorlesehilfen** heißt die Überschrift immer „Doktor Sloppy“.

## Risks / Trade-offs

- [Schmuck macht den Namen unlesbar] → höchstens ein Motiv pro Buchstabe, die Grundform bleibt immer sichtbar.
