# Tasks: Basis-Architektur (`foundation-architecture`)

- [x] 1. `openspec validate foundation-architecture --strict` ausführen und Spec-Konformität sicherstellen
- [x] 2. `src/core/prng.ts` implementieren (Mulberry32, `next`, `floatRange`, `intRange`, `chance`, `pick`, `shuffle`, `fork`)
- [x] 3. `src/core/types.ts` und `src/core/events.ts` implementieren (Weltkoordinaten `1920x1080`, Spielphasen, typisierter Event-Bus)
- [x] 4. `src/core/input.ts` implementieren (120Hz-Coalesced-Pointer-Tracker, Drag- & Reibstrecken-Berechnung, Viewport-Mapping)
- [x] 5. `src/core/engine.ts` implementieren (Headless-Core-Engine mit `tick(dtMs)`, Phasen-Übergängen und Event-Emission)
- [x] 6. `src/renderer/` (`comicPalette.ts`, `comicPrimitives.ts`, `stage.ts`), `src/audio/soundEngine.ts` und `src/app/` (`fullscreen.ts`, `pointerBridge.ts`, `main.ts`, `index.html`, `src/styles/main.css`) implementieren
- [x] 7. Schnelle Unit- & Funktionaltests schreiben (`tests/architecture.test.ts`, `tests/core/prng.test.ts`, `tests/core/input.test.ts`, `tests/core/engine.test.ts`)
- [x] 8. Test-Runner-Subagent (`flash_lite`) für `npm test`, `npm run typecheck`, `npm run build` und `openspec validate --all --strict` ausführen
- [x] 9. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 10. Change archivieren (`openspec archive foundation-architecture -y`)
