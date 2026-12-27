# Tasks: Comic-Juice, Onomatopoesie-Popups & Live-Polaroids (`comic-juice-and-feedback`)

- [x] 1. `openspec validate --all --strict` für `comic-juice-and-feedback` ausführen
- [x] 2. `src/core/comicPopups.ts` erstellen sowie Squash-&-Stretch-Bounce in `src/core/patient.ts` und `attachPolaroidThumbnail` in `src/core/session.ts` ergänzen
- [x] 3. `src/core/events.ts` und `src/core/engine.ts` mit Comic-Popups, Bounce-Triggern und `attachPolaroidThumbnail` verdrahten
- [x] 4. `src/renderer/comicPopupRenderer.ts` erstellen, Squash-&-Stretch in `src/renderer/patientRenderer.ts` ergänzen und Live-Polaroid-Capture in `src/renderer/stage.ts`, `src/app/main.ts` und `src/app/overlays.ts` integrieren
- [x] 5. Schnelle algorithmische Unit-Tests in `tests/core/comicJuice.test.ts` schreiben
- [x] 6. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 7. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 8. Change archivieren (`openspec archive comic-juice-and-feedback -y`) und Docker-Container `zahnarztspiel` auf Port `8080` neu bauen & starten
