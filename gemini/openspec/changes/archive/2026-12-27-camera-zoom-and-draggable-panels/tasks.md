# Tasks: Behandlungs-Kamera-Zoom, vordere Lampen & verschiebbare Panels (`camera-zoom-and-draggable-panels`)

- [x] 1. `openspec validate --all --strict` für `camera-zoom-and-draggable-panels` ausführen
- [x] 2. `CameraView`, Zoom-Support in `computeViewportMetrics` & `computeTargetCamera` in `src/core/input.ts` sowie obere Lampen-Anchors in `src/core/practiceRoom.ts` umsetzen
- [x] 3. Layer-Reihenfolge & weichen Kamera-Zoom in `src/renderer/stage.ts` & `src/app/main.ts` sowie sanftere Lichtkegel & Ausblenden von Lampen/Lätzchen in `src/renderer/practiceRoomRenderer.ts` implementieren
- [x] 4. Verschiebbare Panels mit Drag-Handle oben links in `src/app/overlays.ts` & `src/styles/main.css` umsetzen
- [x] 5. Deterministische Unit-Tests in `tests/core/cameraZoom.test.ts` schreiben
- [x] 6. `test-runner` (Haiku) ausführen (`spec:validate`, `typecheck`, `test`, `build`)
- [x] 7. 1–3 Review-Runden durch `feature-reviewer` (Sonnet) durchführen, Feedback umsetzen und final validieren
- [x] 8. Change archivieren, einzelner `git commit` (ohne push), Docker-Container neu bauen & `.create-build` für `daemon.sh` triggern
