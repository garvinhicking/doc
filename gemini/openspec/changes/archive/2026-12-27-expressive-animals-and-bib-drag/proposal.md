# Proposal: Ausdrucksstarke Tier-Schnauzen, Comic-Mimik & sichtbares Lätzchen-Ziehen (`expressive-animals-and-bib-drag`)

## Why
Die 11 Spaßfiguren teilen sich aktuell noch weitgehend die menschliche Einheitsnase, Kitzel-/Wut-/Angst-Ausdrücke könnten noch stärker überzeichnet sein, und beim Ziehen des Lätzchens vom Tablett an den Hals fehlt noch das sichtbar dem Finger folgende Lätzchen. Durch charakteristische Tier-Schnauzen, witzige *Day-of-the-Tentacle*-Mimik (`^ ^`-Kitzel-Augen, wütende Stirnfalten, zitternde Angst-Pupillen, nasse Haar-Tropfsträhnen) und ein direkt am Finger mitfliegendes Lätzchen wirkt jeder Patient deutlich lebendiger und unverwechselbarer.

## What Changes
- **Headless Lätzchen-Drag-Tracking (`src/core/practiceRoom.ts` & `src/core/engine.ts`)**:
  - `BibState` erhält `draggingPosition: Vec2 | null` (im Ruhezustand `null`).
  - Beim Ziehen ab `BIB_TRAY_POSITION` verfolgt `PracticeRoomState` die aktuelle Finger-/Mausposition in `bib.draggingPosition`, rastet beim Annähern an `BIB_NECK_POSITION` (Radius `210 px`) ein und schnappt beim vorzeitigen Loslassen sauber zurück aufs Tablett (`draggingPosition = null`).
  - Ein einfaches Antippen des Lätzchens legt es weiterhin kindgerecht sofort an!
- **Sichtbar mitfliegendes Lätzchen & Hals-Zielring (`src/renderer/practiceRoomRenderer.ts`)**:
  - Solange `bib.draggingPosition !== null`, schwebt das Lätzchen mit sanfter Neigung direkt unter dem Finger und ein pulsierender gelber Zielring am Hals zeigt Kindern sofort, wohin es gehört.
- **Charakteristische Tier-Schnauzen & erweiterte Mimik (`src/renderer/patientRenderer.ts`)**:
  - Individuelle 3-Ton-Tier-Schnauzen oberhalb der Oberlippe (ohne Mund-/Zahn-Hitboxen zu verdecken): breite runde Hunde-/Löwen-Schnauze mit fleischiger Nase & Bäckchen-Polstern, niedliche rosa Katzen-/Hasen-Stupsnase mit Schnurrhaar-Grübchen, Dino-Nüstern, Faultier-Bäckchen und Erdmännchen-Spitznäschen.
  - Ausdrucksstarke Comic-Mimik: lachende `^ ^`-Bogen-Augen bei `emotion === 'tickled'`, wütende Stirnfalten & abgesenkte Lider bei `emotion === 'angry'`, zitternde Pupillen & Angst-Schweißperlen bei `emotion === 'scared'`, dicke Krokodilstränen-Pfützen bei `emotion === 'sad'`, nasse dunklere Tropf-Strähnen bei `hairWetness > 0.15`.
- **Deterministische Unit-Tests (`tests/core/bibDrag.test.ts`)**:
  - Prüft Starten des Lätzchen-Drags vom Tablett, Live-Verfolgen von `draggingPosition`, Einrasten am Hals (`attached = true`, `draggingPosition = null`), sauberes Zurückschnappen bei vorzeitigem `endDrag()`, und Unveränderlichkeit bei bereits angelegtem Lätzchen.
