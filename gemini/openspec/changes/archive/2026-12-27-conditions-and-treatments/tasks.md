# Tasks: Zahn-Befunde, Behandlungsketten & Hilfe-System (`conditions-and-treatments`)

- [x] 1. `openspec validate --all --strict` ausführen
- [x] 2. `src/core/tools.ts` implementieren (alle 24 Werkzeuge + 4 Tabletts à 6 Werkzeuge)
- [x] 3. `src/core/treatments.ts` implementieren (alle 15 Befunde, Behandlungsketten, Spezialfiguren-Bindung, Prozent-Fortschritt, Rest-Zähler & Fragezeichen-Hilfe)
- [x] 4. `src/core/events.ts` und `src/core/engine.ts` um `treatment:updated`, `treatment:hint`, automatische Gewinn-Auslösung + Polaroid-Aufzeichnung und `applyActiveTool` erweitern
- [x] 5. `src/renderer/treatmentRenderer.ts` implementieren (Visuals für alle 15 Befunde, Prozentbalken, Fragezeichen-Blinkring, Goldzahn/Krone/Brücke/Zahnspange) und in `src/app/main.ts` + `src/app/overlays.ts` (Rest-Zähler + `?`-Button) verdrahten
- [x] 6. Deterministische Unit- & Funktionaltests in `tests/core/treatments.test.ts` schreiben
- [x] 7. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 8. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 9. Change archivieren (`openspec archive conditions-and-treatments -y`)
