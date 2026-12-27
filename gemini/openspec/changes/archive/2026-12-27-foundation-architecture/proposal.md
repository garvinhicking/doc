# Proposal: Basis-Architektur (`foundation-architecture`)

## Ziel
Schaffung des unveränderlichen Architektur-Fundaments für das Kinder-Zahnarztspiel mit strikter Trennung zwischen **Headless-Spiellogik (`src/core/`)** und **Präsentationsschicht (`src/renderer/`, `src/audio/`, `src/app/`)**.

## Umfang
- Verbindliche Modul-Trennung: `src/core/` darf keine Browser-APIs (`window`, `document`), kein Canvas/DOM und kein `pixi.js` importieren.
- Deterministischer Seeded-PRNG (`Mulberry32`), damit Patienten-Generierung, zufällige Befunde, Lampen-/Lätzchen-Auswahl und autonome Patienten-Reaktionen in Tests reproduzierbar sind.
- Zentraler Event-Bus & Zustandskern (`GameEngine`) mit 120Hz-tauglicher Schritt-Simulation (`tick(dtMs)`) und normalisierten Pointer-/Touch-Eingaben (`pointerdown`, `pointermove`, `pointerup`, `getCoalescedEvents`).
- Browser-Shell mit **Fullscreen-Modus** (`Fullscreen API` + automatischer Einpassung im 16:9-Kernkoordinatensystem `1920x1080` bei beliebigem Viewport, Touch-`touch-action: none` gegen Scrollen/Zoomen).
- PixiJS-v8-Initialisierung (`WebGL`, Anti-Aliasing, hochauflösendes `devicePixelRatio` bis `2` für messerscharfes 2D-Comic-Cel-Shading).
- Architektur-Guard-Test (statische Import-Prüfung), der garantiert, dass `src/core/` frei von DOM/Pixi-Abhängigkeiten bleibt.

## Nicht-Ziele
- Noch keine konkreten Patienten, Lampen, Werkzeuge oder Behandlungs-Ketten (diese folgen jeweils als eigene OpenSpec-Changes).

## Abnahmekriterien
- `openspec validate --all --strict` besteht ohne Fehler.
- `npm test` verifiziert PRNG-Determinismus, Koordinaten-Normalisierung, 120Hz-Input-Smoothing/Coalescing, Phasen-Übergänge der Core-State-Machine und die strikte Core/Renderer-Import-Grenze in < 2 Sekunden.
- `npm run build` erzeugt ein lauffähiges Browser-Bundle mit Fullscreen-Toggle und PixiJS-v8-Comic-Stage.
