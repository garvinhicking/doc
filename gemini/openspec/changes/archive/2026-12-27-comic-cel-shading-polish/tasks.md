# Tasks: Organische Comic-Kurven & 3-Ton-Cel-Shading (`comic-cel-shading-polish`)

- [x] 1. `openspec validate --all --strict` ausführen
- [x] 2. `src/renderer/comicPalette.ts` und `src/renderer/comicPrimitives.ts` um `computeCelTones`, `mixColor`, `relativeLuminance` und weiche Bezier-Helfer erweitern
- [x] 3. `src/renderer/patientRenderer.ts` und `src/renderer/treatmentRenderer.ts` komplett auf weiche Bezier-Kurven und 3-Ton-Cel-Shading (Kopf, Wangen, Ohren, Nase, Lippen, Zahnfleisch, Zähne, Zunge, Frisuren, alle 11 Spaßfiguren, Befunde & Hindernisse) umstellen
- [x] 4. `src/renderer/practiceRoomRenderer.ts`, `src/renderer/toolHandRenderer.ts` und `src/renderer/victoryRenderer.ts` mit weichen Kurven, 3-Ton-Metall-/Stoff-Schattierung, Glanzlichtern und Kontaktschatten aufwerten
- [x] 5. Algorithmische Unit-Tests für `computeCelTones` in `tests/renderer/celShading.test.ts` schreiben
- [x] 6. Test-Runner (`flash_lite`) für `npm run spec:validate`, `npm run typecheck`, `npm test`, `npm run build` ausführen
- [x] 7. 1–3 Review-Runden durch `feature-reviewer` durchführen, Feedback umsetzen und final validieren
- [x] 8. Change archivieren (`openspec archive comic-cel-shading-polish -y`) und laufenden Docker-Container `zahnarztspiel` auf Port `8080` neu bauen & starten
