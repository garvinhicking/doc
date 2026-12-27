# Design

## Context

Aussehen (`Look`) ist unveränderlich und entsteht aus dem Seed.

## Goals / Non-Goals

**Goals:** Folgen sind Zustand im Kern und damit ohne Bild prüfbar.

**Non-Goals:** Haare schneiden oder färben.

## Decisions

- **Eigener Zustand `Mess` neben dem Aussehen**, mit Werten von 0 bis 1. Das Aussehen bleibt unveränderlich, der Renderer mischt beides.
- **Trefferzonen entstehen aus demselben Aussehen wie die Zeichnung** (Augenlage, Ohrgröße, Bartform).
- **Rasierer und Zange suchen zuerst nach Bart, Braue und Schmuck.** Erst wenn dort nichts ist, gelten die üblichen Abwehrreaktionen. Kranke Zähne gehen immer vor.

## Risks / Trade-offs

- [Kinder tun nur noch Unfug] → erwünscht, der Zähler und die Hilfe führen zurück.
