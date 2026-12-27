# Proposal: Lampen, Lätzchen & Sprechblasen-Steuerung (`lamps-bib-speech-controls`)

## Why
Jede Behandlung im Zahnarztspiel folgt einem klaren, spielerischen Ritual für Kinder: erst die 3 bunten Praxis-Lampen einschalten und auf den Mund richten, das wechselnde Lätzchen anlegen und anschließend per Comic-Sprechblase mit dem Patienten kommunizieren („Aaah machen“, Zunge rein/raus, Schlucken, Mund zu, Augen zu, „Alles ist gut“).

## What Changes
- **Headless Praxis-Vorbereitung & Patienten-Kommandos (`src/core/practiceRoom.ts`)**:
  - **3 Praxis-Lampen** (`left`, `top`, `right`), deren Stil bei jedem Patientenwechsel aus einem Pool von **6 unterschiedlichen Lampen** (`classic-dome`, `retro-studio`, `tentacle-spot`, `gooseneck-cone`, `star-lamp`, `ufo-ring`) gewählt wird, jeweils mit zufälligem Bedienelement aus **7 Schaltertypen** (`switch`, `push-button`, `knob`, `rotary-dial`, `toggle-lever`, `dimmer-slider`, `pull-cord`).
  - Einschalten (`toggleLamp` / `setLampDimmer` / `pullLampCord`) und kindgerechtes **Justieren auf den Mund** (`aimLampAt`) mit großzügigem Fangradius und Einrasten (`aimedAtMouth`).
  - **Wechselndes Lätzchen** pro Patient aus 4 Stilen (`white`, `colorful`, `checkered`, `striped`) und 3 Befestigungen (`buttons`, `clips`, `elastic`), das vom Tablett an den Hals des Patienten gelegt wird (`attachBib`).
  - **Sprechblasen-Steuerung** mit allen 7 Kommandos (`open-mouth`, `tongue-in`, `tongue-out`, `swallow`, `close-mouth`, `close-eyes`, `reassure`), Zustandsmaschine für Mund, Zunge, Augen, Angst-/Beruhigungslevel und **autonome Störaktionen** (Patient macht zwischendurch den Mund zu oder bewegt die Zunge, sodass „Aaah machen“ / „Zunge rein“ gedrückt werden muss).
  - Behandlungsschritt-Prüfung (`getTreatmentReadiness`): meldet exakt, ob Lichter an, Lichter justiert und Mund offen sind (und ob die Zunge im Weg ist).
- **Comic-2D-Renderer für Lampen, Lichtkegel, Lätzchen & Sprechblase (`src/renderer/practiceRoomRenderer.ts`)**:
  - Zeichnet alle 6 Lampen-Stile und alle 7 animierten Schaltertypen inkl. sanfter Lichtkegel, Lätzchen-Ablage → Hals-Anlage und die knallbunte Sprechblase mit eindeutigen kindgerechten Comic-Icons.
- **Unit- & Funktionaltests (`tests/core/practiceRoom.test.ts`)**:
  - Deterministische Prüfung aller 6 Lampen-Stile, 7 Schaltertypen, Mund-Justierung, Lätzchen-Varianten, aller 7 Sprechblasen-Buttons, autonomer Störaktionen und der Behandlungs-Freigabe.
