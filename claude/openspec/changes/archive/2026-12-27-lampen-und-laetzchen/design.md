# Design

## Context

Bisher schaltet ein Tipp auf den Lampenkopf. Das bleibt als Abkürzung erhalten.

## Goals / Non-Goals

**Goals:** jeder Schalter fühlt sich anders an, der Kern kennt trotzdem nur eine Helligkeit je Lampe.

**Non-Goals:** unterschiedliche Lichtfarben.

## Decisions

- **Helligkeit 0 bis 1 je Lampe im Kern**, an ab 0,5. Antippen setzt 0 oder 1, der Dimmer setzt Zwischenwerte. Die Gesten der Schalter wertet die Eingabeschicht aus.
- **Schalter sitzen an fester Stelle neben der Lampe**, nicht am drehenden Kopf. So bleiben Schalten und Ausrichten getrennt und beide Ziele groß genug für Finger.
- **Das Lätzchen liegt über den Werkzeugen.** Sie sind in der Vorbereitung ohnehin gesperrt, und das Umlegen gibt das Tablett frei.

## Risks / Trade-offs

- [Vorbereitung wird zu lang] → ein einziger Handgriff für das Lätzchen, Antippen genügt.
