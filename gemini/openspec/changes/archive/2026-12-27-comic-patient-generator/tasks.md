# Tasks: Comic-Patientengenerator & 2D-Gesicht (`comic-patient-generator`)

- [x] 1. `openspec validate --all --strict` ausführen
- [x] 2. `src/core/patient.ts` implementieren (4 Grundtypen, alle 12 Zufallsmerkmale, 16-Zähne-Layout, Mimik-/Blinzel-/Emotions-Engine, Polaroid-Summary-Adapter)
- [x] 3. `src/core/events.ts` und `src/core/engine.ts` um `patient:spawned` und `patient:emotionChanged` sowie Integration von `PatientController` erweitern
- [x] 4. `src/renderer/patientRenderer.ts` implementieren (knallbunter 2D-Cel-Shading-Renderer im *Day of the Tentacle* / *Sam & Max*-Stil mit korrekter Hals/Lätzchen/Kopf/Lichtkegel-Schichtung) und in `src/app/main.ts` verdrahten
- [x] 5. Deterministische Unit- & Funktionaltests in `tests/core/patient.test.ts` schreiben
- [x] 6. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 7. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 8. Change archivieren (`openspec archive comic-patient-generator -y`)
