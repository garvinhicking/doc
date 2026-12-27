# Tasks: Comic-Audio & Gewinnanimation (`audio-and-victory-celebration`)

- [x] 1. `openspec validate --all --strict` ausführen
- [x] 2. `src/core/audioCues.ts` implementieren (prozedurale Sound-Rezepte für alle 24 Werkzeuge + Spezialfiguren, Hindernisse, Pranks, Schalter & Siegesfanfare)
- [x] 3. `src/core/victory.ts` implementieren (deterministische Konfetti-, Discokugel-, Zahn-Glitzer- & Jubel-Arm-Simulation) und in `src/core/engine.ts` integrieren (inkl. entprellter Werkzeug-Nutzungssounds)
- [x] 4. `src/audio/soundEngine.ts` (vollständige Web-Audio-Synthese aller Rezepte) + Mute-Button in `index.html`/`src/app/main.ts` implementieren
- [x] 5. `src/renderer/victoryRenderer.ts` implementieren (Discokugel + Strahlen, Konfetti, Zahn-Glitzer, passende jubelnde Arme + strahlendes Siegesgrinsen) und in `src/app/main.ts` verdrahten
- [x] 6. Deterministische Unit- & Funktionaltests in `tests/core/audioAndVictory.test.ts` schreiben
- [x] 7. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 8. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 9. Change archivieren (`openspec archive audio-and-victory-celebration -y`) und finalen Docker-Build verifizieren
