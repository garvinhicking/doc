# Tasks: Spaßfiguren & Mund-Hindernisse (`special-patients-and-obstacles`)

- [x] 1. `openspec validate --all --strict` ausführen
- [x] 2. `src/core/obstacles.ts` implementieren (alle 9 Mund-Hindernisse, Eltern-Toggle-Filter, Entfernen per Drag/Tap bzw. Rasierer)
- [x] 3. `src/core/specialPatients.ts` implementieren und `src/core/patient.ts` um `specialTraits`, `drowsiness`, `eyeLookX`, `sniffPhase` und gemischte Generierung erweitern
- [x] 4. `src/core/events.ts` und `src/core/engine.ts` um Spezialeffekte (Löwen-Brüllen, Hunde-Hecheln, Katzen-Schnurren, Faultier-Zeitlupe/Wecken, Erdmännchen-Scannen) und Mund-Hindernis-Interaktionen erweitern
- [x] 5. `src/renderer/patientRenderer.ts` um alle 11 Spaßfiguren-Visuals und alle 9 Mund-Hindernisse (inkl. Seifenblasen bei `bubble-pipe`!) erweitern
- [x] 6. Deterministische Unit- & Funktionaltests in `tests/core/specialPatients.test.ts` schreiben
- [x] 7. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 8. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 9. Change archivieren (`openspec archive special-patients-and-obstacles -y`)
