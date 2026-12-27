# Tasks: Lampen, Lätzchen & Sprechblasen-Steuerung (`lamps-bib-speech-controls`)

- [x] 1. `openspec validate --all --strict` ausführen
- [x] 2. `src/core/practiceRoom.ts` implementieren (6 Lampen-Stile, 7 Schaltertypen, Mund-Justierung, Lätzchen-Pool, 7 Sprechblasen-Kommandos, autonomes Störverhalten & Behandlungs-Readiness)
- [x] 3. `src/core/events.ts` und `src/core/engine.ts` um PracticeRoom-Integration, Lampen-/Lätzchen-/Sprechblasen-Events und Pointer-Interaktion erweitern
- [x] 4. `src/renderer/practiceRoomRenderer.ts` (PixiJS v8 Comic-Renderer für 3 Lampen inkl. Lichtkegel & 7 Schaltertypen + Lätzchen) und Sprechblasen-Panel mit 7 Comic-SVG-Icon-Buttons in `src/app/overlays.ts` / `src/app/main.ts` implementieren
- [x] 5. Deterministische Unit- & Funktionaltests in `tests/core/practiceRoom.test.ts` schreiben
- [x] 6. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 7. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 8. Change archivieren (`openspec archive lamps-bib-speech-controls -y`)
