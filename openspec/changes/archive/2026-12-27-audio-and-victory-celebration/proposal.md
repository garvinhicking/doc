# Proposal: Comic-Audio & Gewinnanimation (`audio-and-victory-celebration`)

## Why
Erst mit passenden, übertriebenen Comic-Geräuschen für alle 24 Werkzeuge und alle Figuren-Reaktionen sowie einem unvergesslichen Gewinn-Feuerwerk (fallendes Konfetti, herabschwebende Discokugel, funkelnde/glitzernde Zähne, grinsender Patient und hochspringende passende Jubel-Arme) wird das Kinder-Zahnarztspiel zum runden Gesamterlebnis.

## What Changes
- **Headless Sound-Rezept-Katalog (`src/core/audioCues.ts`)**:
  - Definiert eindeutige prozedurale Synthese-Rezepte (Wellenform, Frequenzkurve, Dauer, Noise-Anteil, Arpeggio-Noten) für **alle 24 Werkzeuge** (`tool:<toolId>`), alle Spezialfiguren (`special:lion-roar`, `special:cat-purr`), alle Sprechblasen-Kommandos, Hindernis-Gags (z. B. `party-horn`-Tröte), Pranks (`prank:ouch`, `prank:clip`, `prank:splash`, `prank:shave`), Raum-Schalter und die Gewinn-Fanfare (`victory:fanfare`).
  - Lässt sich 100% deterministisch im Headless-Core auf Vollständigkeit prüfen (kein stummes Werkzeug!).
- **Prozedurale Web-Audio-Synthese (`src/audio/soundEngine.ts`)**:
  - Spielt alle Rezepte aus `src/core/audioCues.ts` per Web Audio API ab (Oszillatoren, Frequenz-Sweeps, gefiltertes Rauschen für Brause/Trockner/Bürste, Akkord-/Arpeggio-Sequenzen für Glitzer & Siegesfanfare) — völlig ohne externe Lizenz-Assets.
  - Zusätzlicher Mute/Unmute-Button (`>= 64px`) neben dem Fullscreen-Button.
- **Headless Gewinnanimations-Simulation (`src/core/victory.ts`)**:
  - Deterministische Simulation für herabfahrende, rotierende **Discokugel** (`discoBallDrop`, `discoRotationRad`), farbenfrohes fallendes **Konfetti** (Partikel-Pool mit Fallgeschwindigkeit, Seitenschwankung & Drehung), funkelnde **Zahn-Glitzersterne** (`toothSparkles`) und jubelnd hochspringende **Arme** (`armLift`, `armWaveRad`).
- **2D-Comic-Gewinn-Renderer (`src/renderer/victoryRenderer.ts`)**:
  - Zeichnet Discokugel mit rotierenden Regenbogen-Lichtstrahlen, fallendes Konfetti mit schwarzen Comic-Outlines, funkelnde Glitzersterne auf den Zähnen und passende Comic-Arme (in Haut- & Shirtfarbe des jeweiligen Patienten!), die links und rechts hochspringen und jubeln!
- **Deterministische Tests (`tests/core/audioAndVictory.test.ts`)** + **Docker Production-Build-Verifikation**.
