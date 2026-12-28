# Tasks: Eigenes iOS-Homescreen-Icon & Web-App-Metadaten (`ios-homescreen-icon`)

- [x] 1. `openspec validate --all --strict` für `ios-homescreen-icon` ausführen
- [x] 2. 2D-Comic-Icons (`public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `public/favicon.svg`) und `public/manifest.webmanifest` erstellen
- [x] 3. iOS-Homescreen-Links & Meta-Tags (strikt relativ `./...`) in `index.html` ergänzen
- [x] 4. Deterministische Asset- & Manifest-Tests in `tests/app/iosHomescreenIcon.test.ts` schreiben
- [x] 5. `test-runner` (Haiku) & 1–3 Review-Runden durch `feature-reviewer` (Sonnet) durchführen
- [x] 6. Change archivieren, einzelner `git commit` (ohne push), `npm run build`, Docker-Container neu bauen & `.create-build` für `daemon.sh` triggern
