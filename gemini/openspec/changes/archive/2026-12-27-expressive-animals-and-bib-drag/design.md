# Design: Ausdrucksstarke Tier-Schnauzen, Comic-Mimik & sichtbares Lätzchen-Ziehen (`expressive-animals-and-bib-drag`)

## Headless Lätzchen-Drag (`src/core/practiceRoom.ts`)
- `BibState` wird erweitert um `readonly draggingPosition: Vec2 | null`.
- `activeDragTarget` im `PracticeRoomState` unterstützt jetzt auch `'bib'`:
  - `handleWorldDrag(startPos, currentPos)`: Ist `!bib.attached` und entweder `activeDragTarget === 'bib'` oder `distanceBetween(startPos, BIB_TRAY_POSITION) <= 130`:
    - Setzt `activeDragTarget = 'bib'`.
    - Ist `distanceBetween(currentPos, BIB_NECK_POSITION) <= 210`: setzt `bib.attached = true`, `bib.draggingPosition = null`, `activeDragTarget = null` und liefert `{ kind: 'bib-attached', bib, stateChanged: true }`.
    - Andernfalls: aktualisiert `bib.draggingPosition = { x: clamp(currentPos.x, 80, 1840), y: clamp(currentPos.y, 80, 1000) }` und liefert `{ kind: 'bib-dragging', bib, stateChanged: false }`.
  - `endDrag()`: Falls `activeDragTarget === 'bib'`, setzt `bib.draggingPosition = null` und `activeDragTarget = null` (so schnappt ein nicht bis zum Hals gezogenes Lätzchen sauber zurück aufs Tablett).
- `handleWorldTap(pos)` bleibt 100 % kompatibel: Antippen des Lätzchens legt es weiterhin sofort an (4-Jährige können sowohl tippen als auch ziehen!).

## Renderer (`src/renderer/practiceRoomRenderer.ts` & `src/renderer/patientRenderer.ts`)
- `PracticeRoomRenderer.drawBib`:
  - Wenn `!bib.attached && bib.draggingPosition`: zeichnet am Hals (`BIB_NECK_POSITION`) einen pulsierenden gestrichelten/weichen gelben Zielring und das schwebende Lätzchen mit Schatten direkt bei `bib.draggingPosition` (auf dem `lamps`- oder `bibLayer`? `bibLayer` liegt in `patientRenderer.bibSlot` unter `headLayer` — beim freien Ziehen soll das Lätzchen ÜBER dem Patienten sichtbar sein, daher zeichnen wir ein gerade gezogenes Lätzchen in `this.aimGuideGraphics` auf `lightingLayer` (`stage.layers.effects`), während angelegtes & abgelegtes Lätzchen wie bisher auf `bibGraphics` bleiben! Genial!).
- `PatientRenderer`:
  - `drawNoseAndPiercing`: zeichnet artgerechte 3-Ton-Schnauzen kompakt über `mouthY - MOUTH_CAVITY_RY` (ca. `cy - 58`), damit alle 16 Zähne und die Oberlippe 100 % frei bleiben.
  - `drawEyesAndBrows`:
    - `emotion === 'tickled'` (und Augen nicht explizit geschlossen): fröhliche `^ ^`-Lachaugen (nach oben gewölbte dicke Comic-Bögen + kleine Lachfältchen!).
    - `emotion === 'angry'`: leicht abgesenkte obere Wut-Lider + 2 knackige Zornesfalten zwischen den Brauen.
    - `emotion === 'scared'`: zitternde Mikro-Pupillen (`Math.sin(elapsedMs * 0.06) * 2.5`) für echten Cartoon-Schreck.
    - `hairWetness > 0.15`: kleine glänzende Tropf-Strähnen an der Stirn-Haarlinie.
