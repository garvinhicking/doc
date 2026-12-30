# Design

## Context

Die Praxen bestehen aus Plänen mit Handgriffen und einer Zeichnung je Aufgabe. Der Zahnarzt hat eigene Minispiele unter der Lupe.

## Goals / Non-Goals

**Goals:** Zwölf Aufgaben nur mit vorhandenen Handgriffen, ein neues Zahn-Minispiel.

**Non-Goals:** Neue Handgriffe, neue Berufe.

## Decisions

- **Keine neuen Regeln:** Der Piep-Test nutzt den Takt der Wiederbelebung, das Gesichtsfeld die feste Reihenfolge, der Trommelfell-Test den Regler. Neues Verhalten müsste sonst in jeder Hilfestufe geprüft werden.
- **Hören auch mit den Augen:** Lungengeräusche und Pieptöne sind als Bild und als Text da, nie nur als Klang.
- **Gemeinsame Zeichnungen in `checks-art.ts`**, die Praxen rufen sie auf.
- **Bissprobe:** Zubeißen durch Antippen, dann bunte Punkte wegpolieren. Sie passt zum Bohrer, der schon auf dem Tablett liegt.

## Risks / Trade-offs

- [Ein neues Zahnproblem ändert die Reihenfolge der Zufallsfälle] → Tests, die feste Fälle brauchen, geben sie an.
