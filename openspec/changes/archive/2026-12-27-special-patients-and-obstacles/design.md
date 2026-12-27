# Design: Spaßfiguren & Mund-Hindernisse (`special-patients-and-obstacles`)

## Headless-Datenmodell (`src/core/specialPatients.ts` & `src/core/obstacles.ts`)
- `SpecialSpecies`: `'superhero' | 'rabbit' | 'lion' | 'dog' | 'cat' | 'yeti' | 'dinosaur' | 'sloth' | 'meerkat' | 'pirate' | 'vampire'`
- `PatientTraits` (auf `PatientProfile.specialTraits`):
  - `specialSpecies: SpecialSpecies | null`
  - `roarsOnOpenMouth: boolean` (Löwe)
  - `pantsFrequently: boolean` (Hund → verkürztes Störintervall + hohe `tongueDisruptionBias = 0.88`)
  - `purrsOnReassure: boolean` (Katze)
  - `animationTimeScale: number` (`0.28` beim Faultier, sonst `1`)
  - `drowsyDozeEnabled: boolean` (Faultier schläft nach einigen Sekunden beinahe ein → `drowsiness: 0..1`, „Aaah!“ oder Tap weckt es)
  - `nervousEyeScan: boolean` (Erdmännchen → `eyeLookX: -1..1` + `sniffPhase`)
  - `wantsGoldTooth: boolean` (Pirat)
  - `preferredDebrisKind: 'carrot-piece' | 'fishbone' | 'dino-bone' | null` (Hase / Katze / Dino)
  - `hasIcicles: boolean` (Yeti)
  - `brokenVampireFangSlot: number | null` (Vampir, oberer Eckzahn Slot `2` oder `5`)
- `MouthObstacle`:
  - `kind`: `'cigarette' | 'bubble-pipe' | 'long-beard' | 'bubblegum' | 'giant-lollipop' | 'party-horn' | 'endless-spaghetti' | 'cotton-candy-beard' | 'marshmallow'`
  - `requiresShaver: boolean` (`true` für `long-beard`, `false` für greif-/wegziehbare Objekte)
  - `progress: number` (`0..1`, ab `1` entfernt -> `removed: true`)
  - `isAdultExtra: boolean` (`true` für `cigarette` und `bubble-pipe`, nur wenn `allowAdultExtras && patient.isAdult`)

## Integration in `GameEngine`
- `spawnPatient()` mischt deterministisch Grundfiguren (`55%`) und Spaßfiguren (`45%`), ohne zwei identische Spezialfiguren direkt hintereinander zu wiederholen, und erzeugt optional ein passendes Mund-Hindernis (`~60%` Wahrscheinlichkeit, beim Erwachsenen mit `allowAdultExtras` inkl. `cigarette`/`bubble-pipe`, bei `long-beard`-Bart automatisch `long-beard`-Hindernis).
- Bei `'open-mouth'` eines Löwen: `practiceRoom.triggerAllLampsWobble(1.25)` + `audio:cue` `'special:lion-roar'`.
- Bei `'reassure'` einer Katze: `audio:cue` `'special:cat-purr'` + `setPatientEmotion('happy', 3200)`.
- Bei Drag/Tap auf ein aktives Mund-Hindernis (`requiresShaver === false`): Fortschritt erhöht sich bzw. Objekt wird mit witzigem Sound (`obstacle:removed:<kind>`) herausgezogen; bei `long-beard` reduziert Rasier-Drag `beardCoverage` bis `0`.
