# Design

## Context

Leeres Projekt. Motivation siehe proposal.md. Hauptgerät ist ein Tablet mit bis zu 120 Hz.

## Goals / Non-Goals

**Goals:** kleine, klare Schnittstelle zwischen Kern und Darstellung; gesamte Testsuite in wenigen Sekunden.

**Non-Goals:** Entity-Component-System, Speichern von Spielständen, Mehrsprachigkeit.

## Decisions

- **Kern als Klasse `Game` mit `dispatch(command)`, `tick()` und `drainEvents()`.** Der Zustand ist ein einfaches, serialisierbares Objekt. Alternative Redux-artige Reducer: mehr Kopien bei 120 Eingaben pro Sekunde ohne Nutzen.
- **Fester Zeitschritt 1/120 s, Akkumulator außerhalb des Kerns** (`FixedStepper` in `src/core`, rein rechnerisch). Restzeit bleibt erhalten, höchstens 0,25 s pro Bild.
- **Zufall über `Rng` (mulberry32)**, dessen Zustand im Spielzustand liegt. Reine Deko-Animation im Renderer darf eigenen Zufall nutzen, weil sie den Spielverlauf nicht berührt.
- **Architekturprüfung doppelt:** Der Kern wird mit eigener tsconfig ohne DOM-Typen geprüft, zusätzlich durchsucht ein Test Importe und verbotene globale Namen.
- **PixiJS 8 (MIT)** für WebGL-Vektorgrafik. Alternativen: SVG (zu langsam bei vielen animierten Formen), Phaser (bringt eigene Spiellogik mit, widerspricht der Trennung), Rive/Spine (Editor nötig oder unfrei).
- **Virtuelle Szene mit fester Höhe 1000** und variabler Breite 1333 bis 2222. Außerhalb dieser Verhältnisse wird die Szene eingepasst und der Hintergrund läuft weiter.

## Risks / Trade-offs

- [iPhone-Safari kennt kein Vollbild] → Spiel startet im Fenster, Web-App-Metadaten erlauben Vollbild vom Home-Bildschirm.
- [Software-WebGL in der Sandbox ist langsam] → Bildrate wird dort nicht als Testkriterium verwendet, stattdessen Rechenzeit des Kerns.
