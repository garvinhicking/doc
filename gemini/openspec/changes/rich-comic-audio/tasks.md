# Tasks: Mehrschichtige Comic-Audio-Synthese & Charakter-Stimmen (`rich-comic-audio`)

- [x] 1. `openspec validate --all --strict` für `rich-comic-audio` ausführen
- [x] 2. `src/core/audioCues.ts` um `roar`, `purr`, `bubble`, `giggle`, `fanfare` und spezifische `speech:*`-Rezepte erweitern
- [x] 3. Mehrschichtige Web-Audio-Synthese in `src/audio/soundEngine.ts` implementieren
- [x] 4. Deterministische Unit-Tests in `tests/core/richAudio.test.ts` schreiben
- [ ] 5. `test-runner` (Haiku) ausführen (`spec:validate`, `typecheck`, `test`, `build`)
- [ ] 6. 1–3 Review-Runden durch `feature-reviewer` (Sonnet) durchführen, Feedback umsetzen und final validieren
- [ ] 7. Change archivieren (`openspec archive rich-comic-audio -y`) und Docker-Container `zahnarztspiel` neu bauen & starten
