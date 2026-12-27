# Proposal

## Why

Das Zahnarztspiel braucht ein Fundament, auf dem alle weiteren Features schnell und algorithmisch testbar entstehen. Die Trennung von Spiellogik und Darstellung muss von Anfang an gelten, weil sie sich später nur teuer nachrüsten lässt.

## What Changes

- Headless Spielkern mit Seed-Zufall, festem Zeitschritt, Commands und Events
- Automatische Prüfung, dass der Kern nichts vom Renderer oder Browser weiß
- App-Hülle mit Startbildschirm, Vollbild und Skalierung für Tablets im Querformat
- Schnelle Testumgebung

Nicht enthalten: Patienten, Lampen, Werkzeuge, Behandlung, Klänge und Spielerauswahl.

## Capabilities

### New Capabilities
- `game-architecture`: Trennung von Kern und Darstellung, Determinismus, Zeitmodell und Ereignisfluss
- `app-shell`: Start, Vollbild, Skalierung und Ausrichtung der Anwendung

### Modified Capabilities

Keine.

## Impact

Neues Projekt mit `src/core`, `src/render`, `src/app` und `tests`. Abhängigkeiten: PixiJS, Vite, Vitest, TypeScript, Playwright (nur Entwicklung).
