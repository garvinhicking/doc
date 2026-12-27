# Design: Individuelle 24 Werkzeug-Animationen, Comic-Röntgenfenster & Behandlungs-Zwischenstufen (`tools-xray-and-stages`)

## Headless Core (`src/core/treatments.ts`)
- Exportiert den reinen Zustandstyp `TreatmentStageVisual`:
  ```ts
  export interface TreatmentStageVisual {
    readonly completedTools: readonly ToolId[];
    readonly drilledClean: boolean;
    readonly hasFilling: boolean;
    readonly hasSealant: boolean;
    readonly hasGlue: boolean;
    readonly hasFoam: boolean;
    readonly hasMouthwash: boolean;
    readonly isExpanded: boolean;
    readonly crookedAngleRad: number;
  }
  ```
- `getTreatmentStageVisual(item: TreatmentItem): TreatmentStageVisual` wertet deterministisch die bereits abgeschlossenen Schritte (`item.steps.slice(0, item.currentStepIndex)`) aus:
  - `drilledClean`: `'drill'` abgeschlossen (und noch nicht geheilt).
  - `hasFilling`: `'filling'` abgeschlossen.
  - `hasSealant`: `'sealant'` abgeschlossen.
  - `hasGlue`: `'glue'` abgeschlossen.
  - `hasFoam`: `'foam-paste'` abgeschlossen (solange `'toothbrush'` noch nicht fertig ist).
  - `hasMouthwash`: `'mouthwash'` abgeschlossen.
  - `isExpanded`: `'expander'` abgeschlossen.
  - `crookedAngleRad`: bei `item.kind === 'crooked-tooth' && !item.cured && !isExpanded` je nach `toothIndex % 2 === 0 ? -0.26 : 0.26` (ca. ±15° sichtbar schräg!), nach `expander` oder Heilung exakt `0`.

## Renderer-Architektur
- **`src/renderer/treatmentRenderer.ts`**:
  - Nutzt `getTreatmentStageVisual(item)` um bei jedem unfertigen Befund sofort klare, kindgerechte Zwischenstufen zu zeichnen (sauberes Bohrloch → cremige Füllung → glänzende Versiegelung; weiße Schaum-Bläschen nach `foam-paste`; gelber Kleber-Tropfen nach `glue`; gedrehter Zahn via rotiertem Polygon/Transform bei `crookedAngleRad !== 0`).
  - Ergänzt `render(plan, posture, elapsedMs, isVictory, xrayScanPosition)` um eine optionale `xrayScanPosition: Vec2 | null`: liegt das aktive Röntgengerät über dem Mundbereich (`|x - 960| < 290 && |y - 585| < 210`), zeichnet `TreatmentRenderer` innerhalb des Scanner-Ausschnitts (Radius ~72 px um `xrayScanPosition`) geisterhafte blau-weiße Comic-Zahnwurzeln für alle Zähne im Radius und bei `root-inflammation` eine hell pulsierende rote Röntgen-Entzündungs-Aura!
- **`src/renderer/toolHandRenderer.ts`**:
  - Alle 24 `ToolId`s bekommen eigene gezeichnete 3-Ton-Silhouetten (keine generischen Kreise/Quadrate mehr).
  - Jede Werkzeuggruppe bekommt eigene, übertriebene Comic-Aktionseffekte bei `intensity > 0.08` (Spritz-Tropfen, Rasier-Härchen, Saug-Wirbel, Herzchen-Glanz, Faden-Schwingen, Kleber-/Füll-Kleckse, Krümel-Funken, Zangen-Schnappen, Röntgen-Scan-Linie & Leuchtkreuz).
