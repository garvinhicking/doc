# Design

## Context

Aussehen und Diagnose entstehen im Kern aus dem Seed, die Zeichnung liest nur.

## Goals / Non-Goals

**Goals:** Figuren teilen sich Gesicht, Mimik und Regeln mit den Menschen, damit Augen, Tränen und Behandlung überall gleich funktionieren.

**Non-Goals:** eigene Körper oder Tierkunde.

## Decisions

- **Figur ist ein Feld im Aussehen** (`guise`) mit Tabelleneintrag für Farben, Zähne, Probleme, Hindernis und Tempo.
- **Verhalten sind kleine Abweichungen** an vorhandenen Stellen: Unruhe, Beruhigen, Tempo, Kopfbewegung. Der Kern meldet sie als `quirk`.
- **Die Zeichnung ergänzt drei Schichten**: hinter dem Kopf, unter den Augen, vor der Stirn.

## Risks / Trade-offs

- [Bewegte Köpfe erschweren das Zielen] → beim Behandeln halten alle still.
