# Design: Basis-Architektur (`foundation-architecture`)

## Schichtenmodell

```
src/
├── core/                  # 100% Headless TypeScript (NO DOM, NO pixi.js, NO WebAudio)
│   ├── prng.ts            # Deterministic Mulberry32 PRNG + pick/range/shuffle helpers
│   ├── types.ts           # Shared core types, normalized world coordinates (1920x1080)
│   ├── events.ts          # Typed synchronous domain event emitter (CoreEvent)
│   ├── input.ts           # 120Hz pointer/touch coalesced sample processor & gesture tracker
│   └── engine.ts          # Central headless GameEngine state machine & fixed/variable tick
├── renderer/              # PixiJS v8 2D Comic Cel-Shading Renderer
│   ├── comicPalette.ts    # Vibrant Day-of-the-Tentacle / Sam-&-Max colors & outline helpers
│   ├── stage.ts           # PixiJS Application wrapper, 1920x1080 letterbox/cover scaling
│   └── comicPrimitives.ts # Thick-outline cel-shaded shapes, wobbling comic frames
├── audio/                 # Web Audio API procedural SFX adapter (expanded in later change)
│   └── soundEngine.ts     # Safe lazy AudioContext unlock & event hook interface
└── app/                   # Thin browser shell
    ├── fullscreen.ts      # Fullscreen API helper with safe fallback
    ├── pointerBridge.ts   # PointerEvent + getCoalescedEvents() 120Hz bridge to core
    └── main.ts            # Wires GameEngine <-> PixiStage <-> PointerBridge <-> SoundEngine
```

## Virtuelles Koordinatensystem
- Alle Headless-Geometrien (Gesicht, Zähne, Lippen, Lampen, Tablett-Slots, Hitboxen) arbeiten im festen virtuellen Raum **`1920 x 1080`** (16:9).
- Der Renderer projiziert `1920 x 1080` verzerrungsfrei mit maximaler Ausnutzung in jedes Browser-Fenster bzw. Fullscreen-Display.
- `PointerBridge` wandelt `clientX`/`clientY` (inkl. aller `event.getCoalescedEvents()`-Zwischenpunkte für 120Hz-Displays und Stifte/Touch) exakt in virtuelle `1920 x 1080`-Koordinaten um.

## 120Hz-Touch-/Drag-Verarbeitung
- Die Core-Input-Pipeline verarbeitet beliebig viele Pointer-Samples pro Frame mit exakten Zeitstempeln (`MIN_SPEED_DT_MS = 4`), berechnet Momentangeschwindigkeit (`speedPxPerSec`), kumulierte Reibstrecke (`strokeDistance`) und Drag-Vektor.
- Damit arbeiten Bürsten, Rasieren, Bohren, Zahnseide und Abwischen auf 60Hz-, 120Hz- und 240Hz-Displays physikalisch identisch und absolut verzögerungsfrei.

## Test-Architektur
- `tests/architecture.test.ts`: Liest alle `.ts`-Dateien in `src/core/` und stellt per statischer Prüfung sicher, dass keine verbotenen Imports (`pixi.js`, `src/renderer`, `src/app`, `src/audio`) oder DOM-Globals (`window`, `document`) vorkommen.
- `tests/core/prng.test.ts`: Determinismus, Verteilung, `pick`, `shuffle`, `intRange`.
- `tests/core/input.test.ts`: 120Hz-Coalesced-Batch-Verarbeitung (8.33ms-Schritte), Drag-Erkennung, Stroke-Distanz, Koordinaten-Clamping.
- `tests/core/engine.test.ts`: Lebenszyklus-Phasen (`setup` → `playing` → `victory` → `gallery`), Event-Emission, deterministische `tick`-Fortschreibung.
