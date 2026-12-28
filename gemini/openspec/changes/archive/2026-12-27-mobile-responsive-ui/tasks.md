# Tasks: Kollisionsfreies iPhone- & Mobile-UI für Hoch- und Querformat (`mobile-responsive-ui`)

- [x] 1. `openspec validate --all --strict` für `mobile-responsive-ui` ausführen
- [x] 2. `classifyViewportLayout(width, height)` in `src/core/input.ts` implementieren
- [x] 3. Kollisionsfreie iPhone-Portrait- (`max-width: 640px`) & iPhone-Landscape- (`max-height: 520px`) Layouts, Safe-Area-Insets, `minmax(0, 1fr)`-Grid und Label-Fixes in `src/styles/main.css` umsetzen
- [x] 4. Deterministische Tests in `tests/core/responsiveLayout.test.ts` schreiben
- [x] 5. `test-runner` (Haiku) ausführen (`spec:validate`, `typecheck`, `test`, `build`)
- [x] 6. 1–3 Review-Runden durch `feature-reviewer` (Sonnet) durchführen, Feedback umsetzen und final validieren
- [x] 7. Change archivieren, einzelner `git commit` (ohne push), Docker-Container neu bauen & `.create-build` für `daemon.sh` triggern
