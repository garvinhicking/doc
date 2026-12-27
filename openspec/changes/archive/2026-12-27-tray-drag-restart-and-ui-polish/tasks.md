# Tasks: Direktes Tablett-Ziehen, Neues-Spiel-Button & UI-Polishing (`tray-drag-restart-and-ui-polish`)

- [x] 1. `openspec validate --all --strict` für `tray-drag-restart-and-ui-polish` ausführen
- [x] 2. `GameEngine.restartToSetup()` in `src/core/engine.ts` implementieren
- [x] 3. Direktes 1-Zug-Tablett-Ziehen, „Neues Spiel“-Button und UI-Polishing in `src/app/overlays.ts` und `src/styles/main.css` umsetzen
- [x] 4. Deterministische Unit-Tests in `tests/core/restartAndTrayDrag.test.ts` schreiben
- [x] 5. `test-runner` (Haiku) ausführen (`spec:validate`, `typecheck`, `test`, `build`)
- [x] 6. 1–3 Review-Runden durch `feature-reviewer` (Sonnet) durchführen, Feedback umsetzen und final validieren
- [x] 7. Change archivieren (`openspec archive tray-drag-restart-and-ui-polish -y`), git commit, Docker-Container neu bauen & `.create-build` triggern
