# Design

## Context

Trefferbereiche für Augen, Nase und Zähne liegen im Kern und sind für alle Köpfe gleich.

## Goals / Non-Goals

**Goals:** starke Verformung, ohne Trefferbereiche pro Figur zu pflegen.

**Non-Goals:** andere Mundgrößen je Figur.

## Decisions

- **Scherung oberhalb des Mundes.** Der Kopf neigt sich um die Höhe des Mundes. Mund und Zähne bleiben exakt, die Augen verschieben sich um höchstens 24 Einheiten und bleiben im Trefferradius von 72. Ein Test sichert das ab.
- **Formwerte im Kern (`Look.shape`)**, damit ein Seed immer dieselbe Figur ergibt und die Grenzen testbar sind.
- **Accessoires als eigene Grafiken**, damit spätere Changes sie einzeln entfernen können.

## Risks / Trade-offs

- [Haare passen nicht zur Kopfform] → Haare und Oberkopf nutzen dieselbe Scherung und Skalierung.

## Nachtrag aus dem Review

Die Augen haben keinen festen Trefferbereich mehr. Der Kern berechnet Lage und Größe je Figur, Zeichnung und Treffererkennung nutzen dieselben Werte.
