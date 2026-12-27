# Design

## Context

Bisher kennt der Kern 16 Zähne mit zwei Problemen.

## Goals / Non-Goals

**Goals:** neue Probleme sind reine Tabelleneinträge, kein eigener Code je Problem im Kern.

**Non-Goals:** medizinisch vollständige Abläufe.

## Decisions

- **Zunge und Lippen sind die Stellen 16 und 17 der Zahnliste.** Fortschritt, Zähler, Hilfe und Ereignisse gelten dadurch ohne Sonderfälle. Nur Lage und Treffererkennung unterscheiden sich.
- **Ketten bleiben möglichst auf einem Tablett.** Höchstens zwei Wechsel je Problem.
- **Jedes Problem kommt je Patient nur einmal vor.** Das bringt Abwechslung und begrenzt die Dauer.
- **Probleme lassen sich beim Erzeugen vorgeben.** Tests und Bilder brauchen keine Suche nach Seeds, und die Spaßfiguren nutzen es später für eigene Befunde.

## Risks / Trade-offs

- [Zu viele Ketten zum Merken] → Anleitung nennt Problem und Werkzeug, falsches Werkzeug bleibt folgenlos.
