# Tasks: Buildnummer und Builddatum auf dem Startscreen (`startscreen-build-info`)

- [x] 1. `openspec validate --all --strict` für `startscreen-build-info` ausführen
- [x] 2. `src/core/buildInfo.ts`, `src/vite-env.d.ts` und Build-Metadaten-Injektion in `vite.config.ts` implementieren
- [x] 3. `.startscreen-build-info` unten rechts auf dem Startscreen in `src/app/overlays.ts` & `src/styles/main.css` anzeigen
- [x] 4. Deterministische Unit-Tests in `tests/core/buildInfo.test.ts` schreiben
- [x] 5. `test-runner` (Haiku) & 1–3 Review-Runden durch `feature-reviewer` (Sonnet) durchführen
- [x] 6. Change archivieren, einzelner `git commit` (ohne push), `npm run build`, Docker-Container neu bauen & `.create-build` für `daemon.sh` triggern
