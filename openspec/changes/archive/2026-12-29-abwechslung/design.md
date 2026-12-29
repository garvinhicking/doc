# Design

## Context

Bisher gab es nur ein Gedächtnis innerhalb eines Facharztbesuchs; im Krankenhaus und nach dem Neuladen begann alles von vorn.

## Goals / Non-Goals

**Goals:** Viel Abwechslung über Tage, eine einzige Regel für alle Praxen.

**Non-Goals:** Einstellungen dazu, eine Statistik.

## Decisions

- **Eine Liste, zuletzt Gespieltes hinten** (`src/core/recent.ts`). Alles andere ergibt sich aus dem Platz in der Liste.
- **Gespielt ist, was geschafft wurde.** Ein abgebrochener Besuch schiebt nichts nach hinten.
- **Etwas Zufall:** Jedes darf höchstens um ein Drittel der Auswahl nach vorn rutschen. Das zuletzt Gespielte kann so nie unter den Ersten sein, und die Reihenfolge wiederholt sich trotzdem nicht.
- **Ohne Gedächtnis** wird genau wie vorher gelost, damit feste Startzahlen in Tests gültig bleiben.

- **Wartezimmer:** Was der aktuelle Patient und die anderen Wartenden haben, gilt für neue Gäste wie gerade gespielt. Sonst brächten alle drei dasselbe mit.
- **App-Symbol mit Herz** statt rotem Kreuz, denn das Rotkreuz-Zeichen könnte geschützt sein.

## Risks / Trade-offs

- [Kleine Praxen wie der Bauchdoktor haben weniger Aufgaben, als vier Leute brauchen] → Einzelne Wiederholungen bleiben möglich.
- [Wer nie aufgerufen wird, hält seine Beschwerden besetzt] → Bleibt wie bisher, denn Wartende sollen sitzen bleiben.
- [Wer im Wartezimmer sitzt, hat seine Beschwerden schon] → Das bleibt so, sonst passte sein Aussehen nicht mehr. Neu Ankommende folgen der neuen Regel.
