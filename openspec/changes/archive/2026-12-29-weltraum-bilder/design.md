# Design

## Context

Der SVG-Leser von PixiJS lässt Unbekanntes still weg.

## Goals / Non-Goals

**Goals:** Gelieferte Dateien unverändert zeigen. **Non-Goals:** ruckelfreie Animation mit voller Bildrate.

## Decisions

- **Einfache SVGs wie bisher als Vektoren,** aufwendige als Bild. Der Build entscheidet das selbst.
- **Acht Einzelbilder,** vor und zurück abgespielt: Die Uhr der CSS-Animation wird dafür angehalten und verschoben. „Weniger wackeln“ zeigt nur das erste.
- **Vorausladen:** Bilder entstehen nacheinander, bevor das Hindernis ins Bild kommt. Nach der Fahrt werden sie freigegeben.
- **Skripte und fremde Adressen** in SVGs lehnt der Build ab.

## Risks / Trade-offs

- [Speicher auf alten Tablets] → nur Bilder der laufenden Fahrt, kleine Auflösung
