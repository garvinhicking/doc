# Design

## Context

Nach dem Besuch folgt schon ein Laborspiel. Die Fahrt gehört erzählerisch davor.

## Goals / Non-Goals

**Goals:** Eine Regel für fünf Fahrzeuge, mit einem Finger spielbar, ohne Browser prüfbar.

**Non-Goals:** Physik, Gas und Bremse, freies Lenken.

## Decisions

- **Strecke in Sekunden:** 60 Einheiten bei voller Fahrt. Treffer kosten Zeit, die Strecke bleibt gleich lang.
- **Nie alle drei Spuren zu,** und keine Spur bleibt lange frei, sonst könnte man einfach stehen bleiben.
- **Schonzeit nach dem Treffer,** damit ein Zusammenstoß nie zwei kostet.
- **Der Finger zeigt die Spur:** Tippen oder ziehen, das Fahrzeug folgt. Pfeiltasten gehen auch.
- **Zeichnungen einmal, dann nur bewegt:** Hindernisse und Landschaft werden einmal gebaut und verschoben.
- **Ordner statt Code im Weltall:** Ein kleines Vite-Plugin liest `plugins/space` beim Kompilieren und prüft streng, weil der SVG-Leser Unbekanntes sonst still weglässt. Der Kern bekommt nur die Kennungen.
- **Engel:** Ausdrücklicher Wunsch des Nutzers und Ausnahme vom Grundsatz „nicht verlieren“. Er grinst, winkt und hat keine Schmerzen. Danach geht es mit jemand Neuem weiter.
- **Alle Puzzles:** Als gelöst gilt nur die Ankunft; nach dem Engel beginnt die Fahrt von vorn.

## Risks / Trade-offs

- [Engel könnte Jüngere erschrecken] → albern gezeichnet, wie der Engel im Wartezimmer
- [Eine Minute vor jedem zweiten Besuch] → vom Nutzer so gewünscht
