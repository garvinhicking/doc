# Design: Comic-Patientengenerator & 2D-Gesicht (`comic-patient-generator`)

## Headless-Datenmodell (`src/core/patient.ts`)
- `BaseArchetype`: `'boy' | 'girl' | 'man' | 'woman'`
- `PatientEmotion`: `'neutral' | 'happy' | 'nervous' | 'scared' | 'relieved' | 'tickled' | 'angry' | 'sad'`
- `PatientAppearance`:
  - `hairstyle`, `hairColorHex`, `hairWetness` (`0..1`)
  - `skinColorHex`, `skinShadowHex`
  - `makeupStyle` (`'none' | 'blush' | 'eyeshadow' | 'full-glam'`), `makeupColorHex`, `lipglossColorHex`, `makeupIntegrity` (`0..1`)
  - `eyeColorHex`, `eyeShape` (`'round' | 'almond' | 'wide-goofy' | 'sleepy' | 'star-bright'`)
  - `eyebrowShape` (`'arched' | 'bushy' | 'thin' | 'unibrow' | 'zig-zag'`), `eyebrowColorHex`, `leftEyebrowIntact`, `rightEyebrowIntact`
  - `earringStyle` (`'none' | 'hoops' | 'studs' | 'stars'`), `earringsAttached`
  - `beardStyle` (`'none' | 'stubble' | 'mustache' | 'goatee' | 'full-beard' | 'long-beard'`), `beardCoverage` (`0..1`)
  - `necklaceStyle` (`'none' | 'pearls' | 'gold-chain' | 'beads'`), `necklaceAttached`
  - `piercingStyle` (`'none' | 'nose-ring' | 'eyebrow-ring' | 'lip-stud'`), `piercingAttached`
  - `toothShape` (`'classic' | 'buck-teeth' | 'gap-tooth' | 'round-cute' | 'extra-pointy' | 'wide-square'`)
  - `shirtColorHex`, `backgroundColorHex`
- `ToothAnchor`: 16 Zähne (`0..7` Oberkiefer, `8..15` Unterkiefer) im Mundbogen um `MOUTH_AIM_CENTER (960, 585)` mit fester Hitbox für spätere Befunde & Werkzeuge.
- `FaceAnimationState`: `emotion`, `emotionTimerMs`, `blinkProgress` (`0..1`), `blinkCooldownMs`, `idlePhaseRad`, `headShake`, `sweatDropIntensity`, `tearIntensity`, `tickleBounce`.

## Renderer-Schichtung (`src/renderer/patientRenderer.ts` + `stage.ts`)
- `stage.layers.patient` erhält den Patienten-Körper (Schultern, Hals, Kette), darüber das Lätzchen-Container-Slot (`bibContainer`), und darüber den Kopf (Ohren, Kopf, Wangen/Schminke, Mundhöhle, Zähne, Zunge, Lippen, Bart, Nase, Augen, Augenbrauen, Frisur, Angstperlen/Tränen/Sabber) — sodass das Lätzchen realistisch am Hals *unter* dem Kinn sitzt!
- Die Lichtkegel der 3 Lampen und Raum-Abdunkelung liegen auf einer dezenten Beleuchtungsebene in `stage.layers.effects` (vor dem Patienten, hinter UI/Hand), sodass das Licht wirklich den Mund des Patienten erhellt!
