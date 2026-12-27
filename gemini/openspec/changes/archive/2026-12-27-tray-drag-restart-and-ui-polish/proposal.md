# Proposal: Direktes Tablett-Ziehen, Neues-Spiel-Button & UI-Polishing (`tray-drag-restart-and-ui-polish`)

## Why
Bisher mussten Kinder ein Werkzeug auf dem Tablett erst antippen, bevor sie es auf den Mund ziehen konnten, und ein Spielerwechsel bzw. Neustart einer Runde erforderte ein Neuladen der Seite. Außerdem rundet ein gezieltes UI-Polishing (knackigere Comic-Schatten, sanfte Hover-/Active-Feedbacks und klare Abstände) das Gesamtbild ab.

## What Changes
- **Direktes 1-Zug-Ziehen vom Tablett auf den Mund (`src/app/overlays.ts` & `src/app/pointerBridge.ts`)**:
  - Beim `pointerdown` auf einen Werkzeug-Slot im Tablett wird das Werkzeug sofort aufgenommen und die globale Pointer-Verfolgung nahtlos übergeben, sodass Kinder in einem einzigen fließenden Zug direkt vom Tablett auf die Zähne/Lippen ziehen können.
- **„Neues Spiel / Spieler wechseln“-Button (`src/core/engine.ts`, `src/app/overlays.ts`, `src/styles/main.css`)**:
  - Neue Headless-Methode `GameEngine.restartToSetup()`, die sauber in die `'setup'`-Phase zurückkehrt (`toolTray.putDownTool()`, `victory.stop()`, `popups.clear()`).
  - Kompakter, kindgerechter Neustart-Button sowohl in der oberen HUD-Leiste als auch im Kopf der Praxis-Wand.
- **UI-Polishing (`src/styles/main.css`)**:
  - Einheitlichere Comic-Ink-Konturen, weichere Button-Press-Animationen (`translateY(3px)`), besserer Kontrast bei aktiven Werkzeug-Slots und saubere Abstände auf allen Bildschirmgrößen.
- **Deterministische Unit-Tests (`tests/core/restartAndTrayDrag.test.ts`)**:
  - Prüft `GameEngine.restartToSetup()` aus `playing`, `victory`, `handoff` und `gallery` inkl. Bereinigung von aktivem Werkzeug, Popups und Sieges-Animation.
