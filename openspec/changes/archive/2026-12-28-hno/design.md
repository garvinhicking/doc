# Design

## Context

Der gemeinsame Kern `clinic` trägt Ablauf und Handgriffe. Neu sind Höhlen als Nahansicht und ein echtes Minispiel.

## Goals / Non-Goals

**Goals:** Jede Öffnung ist eine eigene Welt; ein Minispiel, das mit einem Finger geht; alles ohne Ton lösbar.

**Non-Goals:** freie Sprungsteuerung, Physik.

## Decisions

- **Bergwerk auf einem Raster** (11 mal 7 Felder). Antippen genügt, die Figur findet den Weg selbst. Alternative Jump-and-Run: auf Touch für Siebenjährige zu fummelig.
- **Weg mit Kosten:** Luft ist schnell, Schnodder langsamer, Krusten am langsamsten. So sucht die Figur sinnvolle Wege und kommt immer überall hin.
- **Nieser nach Zufallsplan** mit langer Ankündigung. Haare sind so verteilt, dass von jedem Feld eines in der Warnzeit erreichbar ist, sofern man losläuft.
- **Neuer Handgriff „erraten“** im Kern, die Augen-Werkstatt braucht ihn auch.
- **Übergang wie bei „Ass Zero“:** Der Beruf erbt den Ablauf der Klinik und schiebt das Bergwerk vor den nächsten Patienten.

## Risks / Trade-offs

- [Nase plus Nahansicht plus Minispiel ist viel] → Minispiel dauert nur eine Minute
- [Hörtest ohne Ton unlösbar] → Geräusch steht als Wort auf dem Zettel
