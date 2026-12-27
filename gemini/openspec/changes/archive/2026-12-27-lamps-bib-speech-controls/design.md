# Design: Lampen, Lätzchen & Sprechblasen-Steuerung (`lamps-bib-speech-controls`)

## Headless-Datenmodell (`src/core/practiceRoom.ts`)
- **Lampen-Pool (6 Stile):** `'classic-dome' | 'retro-studio' | 'tentacle-spot' | 'gooseneck-cone' | 'star-lamp' | 'ufo-ring'`
- **Schalter-Pool (7 Typen):** `'switch' | 'push-button' | 'knob' | 'rotary-dial' | 'toggle-lever' | 'dimmer-slider' | 'pull-cord'`
- **LampState:**
  - `slot: 'left' | 'top' | 'right'`
  - `anchor: Vec2` (links `(295, 340)`, oben `(960, 125)`, rechts `(1625, 255)`)
  - `controlAnchor: Vec2` (links `(125, 340)`, oben `(1135, 118)`, rechts `(1790, 255)`)
  - `style`, `controlType`, `accentColorHex`
  - `isOn: boolean`, `brightness: number` (`0..1`, ab `>= 0.65` als hell genug gewertet)
  - `aimTarget: Vec2`, `aimedAtMouth: boolean` (Fangradius um `MOUTH_CENTER = (960, 585)` beträgt `175px`, sodass Kinderfinger mühelos treffen)
  - `wobble: number` (für Effekte wie das Löwenbrüllen in einem späteren Change!)
- **BibState:**
  - `pattern: 'white' | 'colorful' | 'checkered' | 'striped'`
  - `fastener: 'buttons' | 'clips' | 'elastic'`
  - `primaryColorHex`, `secondaryColorHex`
  - `attached: boolean` (startet auf dem Tablett/Ablageplatz `BIB_REST_POS` und schnappt per Tap/Drag an den Hals)
- **SpeechCommand (7 Kommandos):**
  - `'open-mouth'` („Aaah machen“)
  - `'tongue-in'` („Zunge rein“)
  - `'tongue-out'` („Zunge raus“)
  - `'swallow'` („Schlucken“ – entfernt kurzzeitigen Sabber-Stau)
  - `'close-mouth'` („Mund zu“)
  - `'close-eyes'` („Augen zu“ / toggelt oder schließt Augen beruhigend)
  - `'reassure'` („Alles ist gut“ – senkt `anxiety`, öffnet Augen sanft, hebt Stimmung)
- **PatientPostureState:**
  - `mouthOpen: boolean`
  - `tongueOut: boolean` (kann für Zungenreinigung gewollt draußen sein, blockiert aber untere Zähne wenn ungebeten draußen)
  - `eyesClosed: boolean`
  - `anxiety: number` (`0..1`)
  - `droolLevel: number` (`0..1`, steigt langsam bei offenem Mund, wird durch `swallow` oder später Sabbersauger reduziert)
  - `disruptionCooldownMs: number` (löst periodisch deterministisch Mund-Schließen oder Zungen-Bewegung aus, wenn Behandlung aktiv ist)

## Interaktion im 1920x1080-Raum
- Lampen-Bedienelemente haben große Hit-Zonen (`>= 110px`), Dimmregler/Drehknopf reagieren sowohl auf Drag als auch auf einfaches Antippen (Kindgerechtigkeit für 4-Jährige!).
- Lampenköpfe können per Drag direkt Richtung Mund gezogen ODER per Antippen automatisch Richtung Mund geschwenkt werden.
- Die Sprechblase sitzt rechts neben dem Patientenkopf (gut erreichbar, ohne den Mund oder das untere Werkzeug-Tablett zu verdecken) und zeigt große Comic-Buttons mit klaren SVG-Symbolen + kurzen deutschen Labels.
