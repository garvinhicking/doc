# Design: Comic-Audio & Gewinnanimation (`audio-and-victory-celebration`)

## Headless Sound-Rezepte (`src/core/audioCues.ts`)
- `SoundRecipe`: `{ kind: 'tone' | 'noise' | 'arpeggio' | 'buzz', waveform?: 'sine' | 'square' | 'sawtooth' | 'triangle', startHz?: number, endHz?: number, durationSec: number, notesHz?: readonly number[], filterHz?: number, volume: number }`
- `TOOL_SOUND_RECIPES: Record<ToolId, SoundRecipe>`: Exakt 24 charakteristische Sound-Rezepte (Bohrer-Surren, Spritzen-Zischen, Brause-Rauschen, Sabbersauger-Schlürfen, Rasierer-Brummen, Bürsten-Schrubben, Föhn-Rauschen, Röntgen-Piepen, Zangen-Klick, Glitzer-Krone/Goldzahn usw.).
- `resolveAudioCue(cueId: string): SoundRecipe`: Löst `tool:<id>`, `tool:<id>:done`, `special:*`, `prank:*`, `obstacle:*`, `speech:*`, `room:*`, `victory:fanfare` und UI-Cues deterministisch in ein gültiges `SoundRecipe` auf.
- `GameEngine.applyToolAt()` emittiert entprellte laufende Werkzeug-Sounds (`tool:<toolId>`) während der Nutzung, sodass jedes der 24 Geräte beim Arbeiten hörbar klingt!

## Headless Gewinnanimation (`src/core/victory.ts`)
- `VictoryCelebrationState` (in `GameEngine` integriert):
  - Startet automatisch beim Übergang in `'victory'` (`start(prng)`), stoppt beim Verlassen (`stop()`).
  - Erzeugt 48 deterministische Konfetti-Partikel (`x`, `y`, `vx`, `vy`, `rotation`, `spin`, `colorHex`, `size`, `shape: 'rect' | 'star'`), die sauber über `1920x1080` herabrieseln und oben wieder eintreten.
  - Fährt die Discokugel federnd ins obere Bildzentrum (`discoBallDrop: 0 -> 1`) und dreht sie kontinuierlich (`discoRotationRad`).
  - Lässt passende Jubel-Arme federnd hochspringen (`armLift: 0 -> 1`) und fröhlich winken (`armWaveRad`).
  - Erzeugt zyklisch blitzende Zahn-Glitzersterne rund um das breite Grinsen (`toothSparkles`).

## Präsentation (`src/renderer/victoryRenderer.ts` & `src/audio/soundEngine.ts`)
- `VictoryRenderer` rendert in `stage.layers.effects` (Konfetti, Discokugel-Lichtstrahlen, Discokugel, Zahn-Glitzer) sowie jubelnde Arme in `patientRenderer.bodyLayer` (passend in Haut-/Fellfarbe und Shirtfarbe der Figur!).
- Während `phase === 'victory'` hält `PatientRenderer` den Patienten mit breitem strahlendem Grinsen (`mouthOpen: false`, riesiges Zahn-Grinsen im `victory`-Modus!).
