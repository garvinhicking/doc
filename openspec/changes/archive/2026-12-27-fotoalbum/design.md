# Design

## Context

Fotos sind Texturen der Darstellung. Der Kern kennt nur ihre Beschreibung.

## Goals / Non-Goals

**Goals:** freiwillig, lokal, robust.

**Non-Goals:** Teilen, Hochladen, Export, Spielstände.

## Decisions

- **IndexedDB** statt localStorage, weil Bilder als Blob hineinpassen. Nur der Schalter liegt in localStorage.
- **Schlüssel aus Runde und Patientennummer,** so entstehen beim Ein- und Ausschalten keine Doppelten.
- **Album als HTML** auf dem Startbild: scrollt von selbst und braucht keine Grafikkarte.

## Risks / Trade-offs

- [Der Browser räumt Speicher auf] → um dauerhaften Speicher bitten, wenn der Knopf eingeschaltet wird.
