# Design

## Context

Der Schönheitschirurg hat schon mehrere Schlussspiele, die sich abwechseln. Die Notaufnahme hatte bisher keines.

## Goals / Non-Goals

**Goals:** Fünf Spiele mit gemeinsamem Kern und Rahmen, ohne Zeitdruck und ohne Verlieren.

**Non-Goals:** Ein allgemeines Puzzle-System.

## Decisions

- **Ein Kern `src/core/lab.ts`** mit gemeinsamen Teilen (Runden, Patzer, Sterne, Hinweis) und je Spiel einer kleinen Regel. Der Hinweis sagt, wohin der Finger soll und ob er liegen bleibt. Tests lassen einen Spieler nur dem Hinweis folgen.
- **Eigene Gestaltung:** Bei der Klumpen-Party fällt nichts von oben, es gibt keine Stapel und keine Pillen. Zellen mit Hüten treiben in runden Schalen.
- **Fachlicher Kern:** Blutgruppe A klumpt mit dem Mittel gegen A, B mit dem gegen B, AB mit beiden, 0 mit keinem. „Nichts klumpt“ ist ein richtiges Ergebnis. Geformte Zellen werden fotografiert, nicht aussortiert, und nie „kaputt“ genannt. Das Flickennetz ist ein Sinnbild der Gerinnung.
- **Aufgaben am Labortisch** benutzen die vorhandenen Handgriffe und liegen an einer eigenen Stelle neben dem Patienten.
- **Nach einem Notfall kein Labor:** Die Rettung mit Tanz ist schon der Höhepunkt.

## Risks / Trade-offs

- [Zellen sind auf dem Handy klein] → Treffer mit Nachsicht, die gesuchte Sorte hat Vorrang.
