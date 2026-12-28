# Design: Behandlungs-Kamera-Zoom, vordere Lampen & verschiebbare Panels (`camera-zoom-and-draggable-panels`)

## Headless Kamera-Projektion (`src/core/input.ts`)
- Neuer Typ `CameraView`: `{ readonly zoom: number; readonly focusX: number; readonly focusY: number }` (Default: `{ zoom: 1, focusX: WORLD_WIDTH / 2, focusY: WORLD_HEIGHT / 2 }`).
- `computeViewportMetrics(viewportWidth, viewportHeight, camera?)`:
  - `baseScale = Math.min(safeWidth / WORLD_WIDTH, safeHeight / WORLD_HEIGHT)`
  - `safeZoom = clamp(camera?.zoom ?? 1, 1, 3)`
  - `scale = baseScale * safeZoom`
  - `offsetX = safeWidth / 2 - focusX * scale`
  - `offsetY = safeHeight / 2 - focusY * scale`
  - Bei `zoom === 1, focus === (960, 540)` mathematisch **100 % identisch** zur bisherigen Formel `(safeWidth - WORLD_WIDTH * baseScale) / 2`!
  - `viewportToWorld(clientX, clientY, metrics)` bleibt unverändert `(x - offsetX) / scale` → garantiert 0 px Hitbox-Versatz bei jedem Zoom-Faktor!
- `computeTargetCamera(layoutMode, treatmentZoomActive)`:
  - Wenn `!treatmentZoomActive`: `{ zoom: 1, focusX: 960, focusY: 540 }`.
  - Wenn `treatmentZoomActive`:
    - `'mobile-portrait'`: `{ zoom: 2.05, focusX: 960, focusY: 515 }` (Kopf & Zähne mehr als doppelt so groß im Hochformat!)
    - `'mobile-landscape'`: `{ zoom: 1.28, focusX: 960, focusY: 530 }`
    - `'tablet'`: `{ zoom: 1.32, focusX: 960, focusY: 525 }`
    - `'desktop'`: `{ zoom: 1.24, focusX: 960, focusY: 525 }`

## Lampen-Position, Layering & Ausblenden
- `LAMP_ANCHORS.top = { x: 960, y: 72 }`, `LAMP_CONTROL_ANCHORS.top = { x: 1160, y: 72 }`.
- `stage.ts`: Painter's Order `background → patient → lamps → effects → ui → hand`.
- `PracticeRoomRenderer`:
  - Deutlich sanftere Lichtkegel-Alphas (`0.08` außen, `0.04` Kern, `0.05` Mund-Kreis).
  - Sobald `readiness.lightsOn && readiness.lightsAimed` (Behandlungsphase aktiv): Lampen & Lichtkegel werden sauber ausgeblendet (`return` nach optionalem Bib-Check); sobald `bib.attached` ist, wird das Lätzchen bei aktivem Behandlungs-Zoom ebenfalls ausgeblendet (im Startmodus nach dem Anlegen vor Lampen-Fertigstellung noch kurz sichtbar, bzw. sobald `bib.attached` & Lampen fertig → komplett freie Sicht auf Kopf & Zähne!).

## Verschiebbare Panels (`src/app/overlays.ts` & `src/styles/main.css`)
- `OverlayController` speichert `panelOffsets: { speech: { x: number; y: number }; tray: { x: number; y: number } }`.
- Jedes Panel (`.speech-bubble` & `.tool-tray-dock`) rendert ein kleines Comic-Drag-Handle (`.panel-drag-handle`) in der oberen linken Ecke (`top: -12px; left: -10px` oder sauber in der Ecke innen/außen mit `cursor: grab; touch-action: none;`).
- Beim Ziehen am Handle wird der Offset per `translate(dx, dy)` in Echtzeit aktualisiert und innerhalb der sichtbaren Viewport-Grenzen geclampt; bei `window.resize` / `orientationchange` werden beide Offsets sauber auf `(0, 0)` zurückgesetzt.
