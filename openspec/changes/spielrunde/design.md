# Design

## Context

Der Kern kennt nur Patienten. Namen werden im HTML-Startbild eingegeben, weil nur dort die Bildschirmtastatur zuverlässig erscheint.

## Goals / Non-Goals

**Goals:** eine Runde ist reiner Zustand im Kern.

**Non-Goals:** Punkte, Bestenliste, Speichern, mehr als zwei Personen.

## Decisions

- **Keine Punkte.** Zu zweit zählen nur die Bilder je Person, niemand verliert.
- **Fotos sind Texturen der echten Figur**, aufgenommen beim Fest. Der Kern führt die Liste mit Patient und Person.
- **Offene Wand und Ansage sind Zustand im Kern**, damit gesperrte Eingaben ohne Browser prüfbar sind.

## Risks / Trade-offs

- [Texturen belegen Speicher] → klein aufgenommen, bei mehr als 60 Bildern verschwindet das älteste.
