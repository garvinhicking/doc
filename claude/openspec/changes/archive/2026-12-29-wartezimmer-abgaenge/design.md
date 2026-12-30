# Design

## Context

Die Szene legt nach dem Leeren die neuen Gäste an, zeichnet sie aber erst im nächsten Bild. Ein Bild lang stehen sie unfertig auf ihren Endplätzen, das ist das Flackern. Stuhl und Figur bewegen sich bisher zusammen.

## Goals / Non-Goals

**Goals:** Kein Bild ohne vollständig gezeichnete Szene.

**Non-Goals:** Echte Bewegungsphysik.

## Decisions

- **Nach jedem Öffnen sofort einmal zeichnen**, bevor das Bild gezeigt wird.
- **Stühle bleiben stehen.** Die Figur liegt in zwei Ebenen, hinter und vor der Sitzfläche, die sich gemeinsam bewegen.
- **Abgänge als reine Funktion** von Art und Zeit (`src/render/waiting-exits.ts`). Tests prüfen, dass jeder am Platz beginnt und außerhalb des Bildes endet.
- **Frisör als weiterer „Arzt“** mit derselben Annahme von Gästen wie die übrigen.

## Risks / Trade-offs

- [Der Engel könnte Kinder an den Tod denken lassen] → Er ist vergnügt, winkt und bekommt Flügel, niemand ist krank geworden. Gewünscht vom Auftraggeber.
