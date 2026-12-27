# Design: Comic-Juice, Onomatopoesie-Popups & Live-Polaroids (`comic-juice-and-feedback`)

## Architektur & Strikte Core-/Renderer-Trennung
- **`src/core/comicPopups.ts` (100% Headless TypeScript)**:
  - Definiert `ComicPopupStyle` (`'happy' | 'gold' | 'step' | 'prank' | 'water' | 'roar' | 'info'`), `ComicPopup` (Position, Text, Stil, Alter, Lebensdauer, Rotation, berechnete `scale` via `easeOutBack`, `alpha`, `offsetY`) und `ComicPopupState`.
  - Cooldown-Key pro Kategorie/Auslöser (Standard `320ms`), damit 120Hz-Pointer-Drags niemals Popup-Fluten erzeugen.
  - Obergrenze `MAX_ACTIVE_POPUPS = 10` (älteste Einträge werden deterministisch verdrängt).
  - Verwendet ausschließlich injizierten deterministischen PRNG für subtile Tilt-Winkel (`-14°..+14°`) und minimalen X-Versatz.
- **`src/core/patient.ts` (Squash-&-Stretch-Bounce)**:
  - Ergänzt `FaceAnimationState` um `bounceEnergy: number` (`0..1`) und `bouncePhaseRad: number`.
  - `triggerBounce(intensity)` setzt `bounceEnergy = Math.max(bounceEnergy, clamp(intensity, 0, 1))`; `tick(dtMs)` lässt `bounceEnergy` exponentiell/linear bildwiederholraten-unabhängig gegen `0` abklingen (`decay = dtMs / 550`), sodass der Kopf im Ruhezustand exakt `scale = (1, 1)` hat und alle Core-Hitboxen 100% stabil bleiben.
- **`src/renderer/comicPopupRenderer.ts` (PixiJS v8)**:
  - Verwaltet einen kleinen Pool aus Pixi `Container` + `Graphics` + `Text` auf `stage.layers.effects` (keine pro-Frame-Objektallokationen!), zeichnet einen bunten Comic-Starburst mit dicker Ink-Kontur und knackiger weiß-umrandeter Comic-Schrift.
- **Live-Polaroid-Schnappschuss (`src/core/session.ts` & `src/app/main.ts`)**:
  - `SessionManager.attachPolaroidThumbnail(polaroidId, dataUrl)` validiert streng, dass `dataUrl` mit `data:image/png;base64,` oder `data:image/jpeg;base64,` oder `data:image/webp;base64,` beginnt und eine vernünftige Maximallänge nicht überschreitet.
  - In `src/app/main.ts` wird `app.init({ preserveDrawingBuffer: true })` (oder gezieltes `stage.capturePatientPolaroid()` über `app.renderer.extract.canvas(stage.world)` — noch sauberer, da WebGL keinen langsamen `preserveDrawingBuffer` braucht!) genutzt, um einen kompakten `240x240`-Ausschnitt rund um Gesicht & Oberkörper des strahlend grinsenden Patienten als `image/jpeg` (`0.82`) zu erfassen. Bei jedem Fehler greift nahtlos das bestehende SVG-Fallback!
