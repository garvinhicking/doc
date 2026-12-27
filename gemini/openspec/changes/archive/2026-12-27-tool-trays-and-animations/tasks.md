# Tasks: 4 Werkzeug-Tabletts & Hand-Animationen (`tool-trays-and-animations`)

- [x] 1. `openspec validate --all --strict` ausführen
- [x] 2. `src/core/toolTray.ts` implementieren (4 Tabletts, Aktivieren/Leerslot-Zurücklegen, Hand-Position & Nutzungs-Animation)
- [x] 3. `src/core/events.ts` und `src/core/engine.ts` um `toolTray`-Integration, 120Hz-Drag/Tap-Behandlung mit aktivem Werkzeug und automatische Tablett-Umschaltung bei `requestHint()` erweitern
- [x] 4. `src/renderer/toolHandRenderer.ts` implementieren (Comic-Handschuh-Hand + individuelle Grafiken & übertriebene Comic-Detailanimationen für alle 24 Werkzeuge) und in `src/app/main.ts` verdrahten
- [x] 5. Unteres 4-Tablett-Dock mit 24 Comic-SVG-Icons, Leerslot-Optik und `?`-Blinken in `src/app/overlays.ts` und `src/styles/main.css` implementieren (inkl. „Nächster Patient!“-Button im Victory-Overlay)
- [x] 6. Deterministische Unit- & Funktionaltests in `tests/core/toolTray.test.ts` schreiben
- [x] 7. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 8. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 9. Change archivieren (`openspec archive tool-trays-and-animations -y`)
