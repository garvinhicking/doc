# Design: Direktes Tablett-Ziehen, Neues-Spiel-Button & UI-Polishing (`tray-drag-restart-and-ui-polish`)

## Headless Neustart (`src/core/engine.ts`)
- `restartToSetup(): void`:
  - `this.toolTray.putDownTool();`
  - `this.victory.stop();`
  - `this.popups.clear();`
  - `this.resetPointer();`
  - `this.transitionTo('setup');`
- Erlaubt in `ALLOWED_PHASE_TRANSITIONS` bereits von `handoff`, `playing`, `victory`, `gallery` → `setup`.

## Direktes 1-Zug-Tablett-Ziehen (`src/app/overlays.ts` & `src/app/pointerBridge.ts`)
- Wenn der Spieler auf einen `[data-tool-id]`-Button im DOM-Tablett drückt (`pointerdown`):
  - Falls das Werkzeug noch nicht aktiv ist (`tray.activeToolId !== toolId`), wird `engine.tapToolSlot(toolId)` sofort beim `pointerdown` ausgelöst und die aktuelle Pointer-Koordinate über `PointerBridge` in `engine.handlePointerSamples([{ ..., phase: 'down' }])` eingespeist.
  - Ein flag `suppressNextToolClick` verhindert, dass das anschließende `click`-Event nach einem kurzen Tap das Werkzeug versehentlich sofort wieder zurücklegt!
  - Zieht der Finger ohne Loslassen weiter nach oben auf die Canvas, übernimmt `window`-`pointermove`/`pointerup` nahtlos die 120Hz-Bewegung — Kinder können also wahlweise **tippen** ODER **in einem Zug vom Tablett auf den Mund ziehen**!
