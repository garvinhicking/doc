# Design: Fehlbedienungen & Chaos-Reaktionen (`misuse-and-prank-reactions`)

## Headless-Zonenmodell (`src/core/misuse.ts`)
Alle Zonen leiten sich konsistent von den Gesichts-Landmarks (`cx = 960, cy = 468`) ab:
- `LEFT_EYE_CENTER = (848, 350)`, `RIGHT_EYE_CENTER = (1072, 350)` (`radius = 60`)
- `LEFT_BROW_CENTER = (848, 290)`, `RIGHT_BROW_CENTER = (1072, 290)` (`radius = 58`)
- `HAIR_ZONE_CENTER = (960, 235)` (`rx = 260, ry = 105`)
- `BEARD_ZONE_CENTER = (960, 675)` (`radius = 165`)
- `LEFT_EARRING_POS = (670, 504)`, `RIGHT_EARRING_POS = (1250, 504)` (`radius = 56`)
- `NECKLACE_POS = (960, 810)` (`rx = 118, ry = 46`)
- `PIERCING_POSITIONS`:
  - `nose-ring`: `(984, 428)`
  - `eyebrow-ring`: `(1128, 288)`
  - `lip-stud`: `(1064, 722)`
- `FACE_SPLASH_CENTER = (960, 440)` (`rx = 270, ry = 230`)

## Auswertungs-Reihenfolge (`evaluateToolMisuse`)
1. **Schmuck/Piercing abclipsen** (`pliers` oder `debris-picker`): prüft Ohrringe, Kette, Piercing (höchste Priorität, damit der Gag sofort zündet).
2. **Rasierer an Augenbrauen oder Bart** (`shaver`): prüft linke/rechte Augenbraue (sofort abrasiert!) und allgemeinen Bart (`beardStyle !== 'none' && beardCoverage > 0` → senkt `beardCoverage`).
3. **Wasser im Gesicht** (`water-spray` oder `mouthwash` außerhalb offener Zahn-Treffer, wenn Punkt in Haar- oder Gesichtszone liegt): `hairWetness = 1`, `eyesClosed = true`, `mouthOpen = false`, und trägt `makeupIntegrity` schrittweise um `amount * 0.65` ab!
4. **Schmerzhafte/gefährliche Fehlbedienung im Auge** (`canCausePainOnMisuse === true` in linker/rechter Augen-Zone): dreht Kopf weg (`headTurnX = point.x < 960 ? 0.9 : -0.9`), `headShake = 1`, schließt Augen & Mund, wählt deterministisch `angry` / `scared` / `sad` über PRNG und erhöht `anxiety`.
