# Design

## Context

Der Kern `Game` und die `Scene` sind ganz auf Mund und Zähne zugeschnitten. Dateien in `src/core` dürfen nur Nachbardateien einbinden.

## Goals / Non-Goals

**Goals:** ein eigener, kopfloser Kern für den Salon; ein Kopfmodell, aus dem alle Ansichten entstehen; weitere Berufe später ohne Umbau.

**Non-Goals:** eine allgemeine Spiel-Engine. Was drei Berufe wirklich teilen, zeigt sich erst beim dritten.

## Decisions

- **Eigener Kern `Salon` neben `Game`** statt Schaltern in `Game`. So bleibt die Zahnarztpraxis unberührt. Geteilt werden Zufall, Zeitschritte und das Aussehen der Köpfe.
- **Strähnen auf einer Halbkugel.** Jede Strähne hat einen Winkel um den Kopf und eine Reihe. Eine Ansicht ist nur ein anderer Blickwinkel, die Mittellinie jeder Strähne wird rechnerisch projiziert. Zeichnung und Treffertest benutzen dieselbe Linie. Vier getrennt gemalte Frisuren würden auseinanderlaufen.
- **Bart als Büschel** auf demselben Winkelmodell. Schablonen sind Mengen von Büscheln.
- **Eine Funktion nennt den nächsten Schritt** (Ansicht, Werkzeug, Auswahl, Stelle). Hilfe, automatische Ablage und Testspieler nutzen sie gemeinsam. Damit prüft der Test, dass die Hilfe immer zum Ziel führt.
- **Wünsche werden laufend am Zustand geprüft**, nicht abgehakt und vergessen.
- **Eine Zeichenfläche.** Der Salon hängt sich bei der Wahl an dieselbe Anwendung, die Praxis wird ausgeblendet und nicht mehr fortgeschrieben. Klang, Vorlesen, Optionen und Bildqualität bleiben gemeinsam.

## Risks / Trade-offs

- [Viele Strähnen kosten Rechenzeit] → jede wird nur neu gezeichnet, wenn sich etwas an ihr ändert
- [Lange Haare verdecken das Gesicht] → der Pony beginnt kurz; beim Schminken werden Haare vor dem Gesicht durchscheinend
- [Auf Handys fehlt das senkrechte Regal der Praxis] → die Leiste unten bekommt dort größere Symbole
