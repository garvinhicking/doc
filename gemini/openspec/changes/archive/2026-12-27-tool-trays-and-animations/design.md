# Design: 4 Werkzeug-Tabletts & Hand-Animationen (`tool-trays-and-animations`)

## Headless-Datenmodell (`src/core/toolTray.ts`)
- `ToolTraySnapshot`:
  - `activeTrayIndex: 0 | 1 | 2 | 3`
  - `activeToolId: ToolId | null`
  - `handPosition: Vec2` (folgt `pointer:move` / `pointer:drag` / `pointer:tap` in 1920x1080)
  - `isUsing: boolean`
  - `useIntensity: number` (`0..1`, schwillt beim Benutzen sofort an und klingt sanft ab)
  - `actionPhaseRad: number` (treibt übertriebene Comic-Oszillationen für Bohrer, Bürste, Rasierer, Föhn, Spritze, Zange an)
- `ToolTrayState`:
  - `selectTray(index)`: wechselt das sichtbare Tablett (`0..3`).
  - `tapToolSlot(toolId)`:
    - Ist `activeToolId === toolId` (also der **leere Slot** wird angetippt!), wird das Werkzeug zurückgelegt (`activeToolId = null`).
    - Andernfalls wird `toolId` aktiviert und sein Tablett bleibt/wird aktiv.
  - `putDownTool()`: legt das aktive Werkzeug explizit zurück.
  - `updateHand(position, isUsing)`: aktualisiert Hand-Position & Nutzungszustand.
  - `tick(dtMs)`: bewegt `actionPhaseRad` und lässt `useIntensity` sanft abklingen.

## Zusammenspiel im `GameEngine`
- Bei `requestHint()`: schaltet `toolTray.selectTray(hint.requiredTrayIndex)` automatisch auf das richtige Tablett, damit Kinder das blinkende Werkzeug sofort ohne Suchen sehen!
- Bei `pointer:tap` / `pointer:drag` in `'playing'`:
  - Ist ein Werkzeug aktiv (`activeToolId !== null`), wird `applyToolAt(activeToolId, position, amount)` ausgeführt (bei `drag` skaliert `amount` proportional zu `segmentDistance / 220`, damit 60Hz/120Hz/240Hz-Schrubben identisch schnell fortschreitet!).
  - Ist kein Werkzeug aktiv, greifen Lampen, Lätzchen und wegziehbare Mund-Hindernisse wie gewohnt — und Lampen/Lätzchen bleiben auch dann noch ansprechbar, wenn man sie direkt antippt (sofern Lichter noch nicht bereit sind).
- Beim Patientenwechsel (`startSession` / `advanceToNextPatient`): aktives Werkzeug wird sauber zurückgelegt (`putDownTool()`).

## Präsentation
- **Unteres Tablett (`src/app/overlays.ts` & `src/styles/main.css`)**:
  - Zentriert am unteren Bildrand (`height <= 156px`), damit `.speech-bubble` (`bottom: max(20%, 172px)`) und der Mund (`y ≈ 585`) 100% frei bleiben.
  - 4 farbige Tablett-Tabs + 6 große Slots (`>= 72px`) mit maßgeschneiderten Comic-SVGs für alle 24 Werkzeuge; aktiver Werkzeug-Slot erscheint als gestrichelter „Zurücklegen“-Leerslot!
- **Hand-Renderer (`src/renderer/toolHandRenderer.ts`)**:
  - Rendert auf `stage.layers.hand` einen weißen/türkisen Comic-Handschuh mit Armansatz + das jeweilige gehaltene Werkzeug + übertriebene Comic-Partikel/Effektlinien bei `useIntensity > 0.05`.
