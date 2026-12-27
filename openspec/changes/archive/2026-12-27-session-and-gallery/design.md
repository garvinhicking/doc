# Design: Session, Spielerwechsel & Praxis-Wand (`session-and-gallery`)

## Headless-Datenmodell (`src/core/session.ts`)
- `PlayerProfile`: `{ id: 0 | 1, name: string, colorHex: string, healedCount: number }`
- `SessionConfig`: `{ playerCount: 1 | 2, playerNames?: readonly string[], allowAdultExtras?: boolean }`
- `PolaroidEntry`: Reines Datenobjekt ohne DOM/Canvas-Abhängigkeiten:
  - `id`, `patientNumber`, `patientLabel`, `species`, `backgroundColorHex`, `healedByPlayerId`, `healedByName`, `healedByColorHex`, `tiltDeg`, `thumbnailDataUrl?: string`, `visualSummary` (Hautfarbe, Haarfarbe, Spezialfigur, Goldzahn etc. für prozedurale Polaroid-Miniatur).
- `SessionManager` (verwaltet innerhalb von `GameEngine`):
  - `start(config)`: Initialisiert 1 oder 2 Spieler, leert die Praxis-Wand der neuen Runde, setzt `patientNumber = 1`. Über `GameEngine.startSession(config)` wechselt die Engine bei 2 Spielern direkt in `'handoff'` und bei 1 Spieler direkt in `'playing'`, danach wird `session:started` emittiert.
  - `confirmHandoff()`: Wechselt aus `'handoff'` in `'playing'`.
  - `recordHealedPatient(input, prng)`: Erhöht `healedCount` des aktiven Spielers, vergibt einen alternierenden eindeutigen `tiltDeg`-Winkel, hängt das Polaroid an `practiceWall` an und emittiert über `GameEngine` `gallery:added`.
  - `advanceToNextPatient()`: Validiert vorab den Phasenübergang, erhöht `patientNumber` und wechselt bei 2 Spielern `activePlayerIndex` (`0 <-> 1`), geht in `'handoff'` und emittiert `session:turnChanged`; bei 1 Spieler direkt in `'playing'`.

## Präsentation (`src/app/overlays.ts`)
- Nutzt den bestehenden `#hud-overlay`-Container im *Day-of-the-Tentacle*-Comic-Stil (dicke schwarze Ränder, harte Offset-Schatten, knallige Farben, große kindgerechte Buttons).
- Zeigt kontextabhängig zur `GameEngine`-Phase:
  - `setup`: Startkarte „Wie viele Spieler?“ (`1 Spieler` / `2 Spieler`), bei 2 Spielern zwei große, farblich markierte Eingabefelder mit klarem Start-Button „Los geht's!“, plus kompakter Eltern-Schalter am unteren Rand.
  - `handoff`: Riesiges buntes Comic-Banner mit aktivem Spielernamen, Spielerfarbe und „Ich bin bereit!“-Button.
  - `playing` / `victory`: Kompakte obere HUD-Leiste mit aktivem Spieler-Badge (bei 2 Spielern farblich hervorgehoben) und Praxis-Wand-Button (Polaroid-Icon + Zähler-Badge).
  - `gallery`: Vollbild-Praxis-Wand mit Kork-/Comic-Hintergrund, schief aufgehängten Polaroid-Karten (bei 2 Spielern deutlich mit Spielerfarbe + Namensband markiert), Statistik pro Spieler und großem „Zurück“-Button.
