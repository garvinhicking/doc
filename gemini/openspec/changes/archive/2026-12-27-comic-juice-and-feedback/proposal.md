# Proposal: Comic-Juice, Onomatopoesie-Popups & Live-Polaroids (`comic-juice-and-feedback`)

## Why
Die 2D-Modelle besitzen nun organische Bezier-Konturen und sattes 3-Ton-Cel-Shading. Um das Spielgefühl auf das volle *Day-of-the-Tentacle*- und *Sam-&-Max*-Cartoon-Niveau zu heben, fehlt noch echtes Comic-Feedback bei jeder Interaktion: knallige Lautmalerei-Popups (`BLING!`, `PLATSCH!`, `KLIPS!`, `BZZZT!`, `ROAAAR!`, `PLOPP!`), federndes Squash-&-Stretch-Wippen des Patienten bei Freude/Schreck sowie echte Live-Polaroid-Schnappschüsse des geheilten Patienten (inkl. individueller Frisur, Spaßfigur, Goldzahn oder Streichen) für die Praxis-Wand.

## What Changes
- **Headless Comic-Popup-System (`src/core/comicPopups.ts`, `src/core/engine.ts`, `src/core/events.ts`)**:
  - Reine, deterministische, bildwiederholraten-unabhängige Simulation für Comic-Lautmalerei-Popups (`ComicPopupState`, `ComicPopup`, `spawnPopup`, `tick`).
  - Begrenzte Maximalanzahl (`MAX_ACTIVE_POPUPS`), automatisches Cooldown-Debouncing bei 120Hz-Drag-Gesten und kontextbezogene Comic-Ausrufe für Heilungen, Goldzahn, Zwischenschritte, Hindernis-Entfernung, Lampen/Lätzchen, Spaßfiguren-Reaktionen (Löwenbrüllen, Katzenschnurren) und Streiche/Fehlanwendungen.
- **Federnder Squash-&-Stretch-Bounce (`src/core/patient.ts`, `src/renderer/patientRenderer.ts`)**:
  - Deterministische `bounceEnergy` + `bouncePhaseRad` im `FaceAnimationState` für lebendiges Comic-Aufspringen bei Heilungen, Brüllen, Lätzchen oder Schreck, gerendert um den Kopfmittelpunkt ohne Hitbox-Verzerrung im Ruhezustand.
- **ComicPopupRenderer (`src/renderer/comicPopupRenderer.ts`)**:
  - Zeichnet knallige 3-Ton-Starburst-Sprechblasen mit dicker Comic-Ink-Kontur, elastischem Pop-In (`easeOutBack`), leichter Schräglage und sanftem Ausblenden auf `stage.layers.effects`.
- **Echte Live-Polaroid-Schnappschüsse (`src/core/session.ts`, `src/core/engine.ts`, `src/app/main.ts`, `src/app/overlays.ts`)**:
  - Neue Headless-Methode `SessionManager.attachPolaroidThumbnail(polaroidId, dataUrl)` + `GameEngine.attachPolaroidThumbnail(...)` (mit sicherem Fallback auf das SVG-Porträt bei ungültiger Data-URL).
  - Beim Sieg rendert `src/app/main.ts` den strahlenden Patienten auf die Canvas-Stage und speichert einen quadratisch zugeschnittenen Live-Schnappschuss in das Polaroid-Objekt der Praxis-Wand.
- **Algorithmische Tests (`tests/core/comicJuice.test.ts`)**:
  - Schnelle, deterministische Tests für Popup-Lebenszyklus, 60/120/240Hz-Parität, Cooldown-Entprellung, `MAX_ACTIVE_POPUPS`-Deckelung, Squash-&-Stretch-Abklingen sowie `attachPolaroidThumbnail` inkl. Sicherheits-Validierung.
