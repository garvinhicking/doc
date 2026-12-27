# Design: Zahn-Befunde, Behandlungsketten & Hilfe-System (`conditions-and-treatments`)

## Headless-Datenmodell (`src/core/tools.ts` & `src/core/treatments.ts`)
- `ToolId` (exakt 24 Werkzeuge), verteilt auf 4 Tabletts à 6 Werkzeuge (`TRAY_DEFINITIONS`):
  - `prep`: `shaver`, `lip-balm`, `suction`, `xray`, `mouthwash`, `water-spray`
  - `clean`: `tongue-cleaner`, `debris-picker`, `floss`, `foam-paste`, `toothbrush`, `scraper`
  - `repair`: `drill`, `filling`, `sealant`, `glue`, `dryer`, `crown`
  - `ortho`: `syringe`, `pliers`, `replacement-tooth`, `bridge`, `expander`, `braces`
- `ConditionKind` (15 Befunde) + `TreatmentStep`:
  - `{ toolId: ToolId, label: string, durationProgressRequired: boolean, speedMultiplier: number }`
- `TreatmentItem`:
  - `id`, `kind`, `targetType` (`'tooth' | 'lips' | 'tongue'`), `toothIndex` (`0..15 | null`), `anchor: Vec2`, `steps`, `currentStepIndex`, `stepProgress` (`0..1`), `cured: boolean`, `debrisVisual?: 'carrot-piece' | 'fishbone' | 'dino-bone' | 'spinach' | 'popcorn'`, `resultVisual?: 'gold-tooth' | 'crown' | 'braces' | 'bridge' | 'filled' | 'clean'`, `xrayRevealed: boolean`.
- `TreatmentPlan`:
  - `items`: alle Befunde des aktuellen Patienten
  - `remainingCount`: Anzahl noch nicht geheilter Befunde (`!cured`)
  - `activeHint`: `{ itemId, anchor, requiredToolId, requiredTrayIndex, timerMs } | null`
  - `applyToolAt(toolId, point, amount, readiness)`: prüft Treffer, korrekten nächsten Schritt (bei `coated-tongue` wird offene Zunge bevorzugt; bei `dry-lips`/`chapped-lips` auch bei geschlossenem Mund behandelbar!), erhöht `stepProgress` bis `1`, schaltet zum nächsten Schritt bzw. heilt das Element (`cured = true`) und gibt strukturiertes Ergebnis (`progress`, `stepCompleted`, `itemCured`, `allCured`, `wrongTool`) zurück!

## Renderer (`src/renderer/treatmentRenderer.ts`)
- Zeichnet Befund-Overlays direkt im `patientRenderer.headLayer` (bewegt sich perfekt mit Kopf-Wippen, Kitzeln & Schütteln mit!) und blendet Zahn-Befunde automatisch nur ein, wenn `posture.mouthOpen === true` (Lippen-Befunde sind immer sichtbar; Zungen-Belag sichtbar bei `mouthOpen`).
- Zeigt bei laufender Dauer-Aktion (`0 < stepProgress < 1`) eine knallige Comic-Prozentanzeige (`0%..100%`) direkt über dem behandelten Element.
- Bei aktivem `activeHint` pulsiert ein großer gelb-roter Comic-Zielring um den Zielzahn/-bereich.
