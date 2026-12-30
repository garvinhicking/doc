# Design

## Context

Der Regler wirkt nur in eine Richtung, das Balancieren nur links und rechts.

## Goals / Non-Goals

**Goals:** Frequenz und Amplitude zugleich mit einem Finger, mit Augen und Ohren zu finden.

**Non-Goals:** Ein echter Hörtest oder eine Aussage über das eigene Gehör.

## Decisions

- **Neuer Handgriff `surf`:** Links und rechts ändert das Tempo der Welle, hoch und runter ihre Höhe. Die Welle folgt dem Finger weich.
- **Fünf Sekunden halten:** Wer abrutscht oder loslässt, verliert langsam Zeit, nie alles auf einmal.
- **Augen:** Die gesuchte Welle liegt blass dahinter, die eigene muss sie decken. **Ohren:** Abwechselnd erklingen der eigene und der gesuchte Ton.
- **Leise Töne:** Sie bleiben leiser als die übrigen Geräusche und kurz, damit nichts piept wie ein echter Tinnitus.

## Risks / Trade-offs

- [Ruhig halten ist auf dem Handy schwer] → Der Bereich ist großzügig und wird beim Halten etwas weiter.
