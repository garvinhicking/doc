# Tasks: Individuelle 24 Werkzeug-Animationen, Comic-Röntgenfenster & Behandlungs-Zwischenstufen (`tools-xray-and-stages`)

- [x] 1. `openspec validate --all --strict` für `tools-xray-and-stages` ausführen
- [x] 2. `getTreatmentStageVisual(item)` in `src/core/treatments.ts` implementieren
- [x] 3. Alle 24 Werkzeuge in `src/renderer/toolHandRenderer.ts` mit unverwechselbaren 3-Ton-Silhouetten & übertriebenen Comic-Aktionseffekten aufwerten
- [x] 4. Behandlungs-Zwischenstufen, echt gedrehten `crooked-tooth` und das Comic-Röntgenfenster in `src/renderer/treatmentRenderer.ts` und `src/app/main.ts` integrieren
- [x] 5. Deterministische Unit-Tests in `tests/core/treatmentStages.test.ts` schreiben
- [x] 6. `test-runner` (Haiku) ausführen (`spec:validate`, `typecheck`, `test`, `build`)
- [x] 7. 1–3 Review-Runden durch `feature-reviewer` (Sonnet) durchführen, Feedback umsetzen und final validieren
- [x] 8. Change archivieren (`openspec archive tools-xray-and-stages -y`) und Docker-Container `zahnarztspiel` neu bauen & starten
