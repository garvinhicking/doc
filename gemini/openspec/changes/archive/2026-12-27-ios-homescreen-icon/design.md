# Design: Eigenes iOS-Homescreen-Icon & Web-App-Metadaten (`ios-homescreen-icon`)

## iOS- & GitHub-Pages-Kompatibilität
- Alle Dateien liegen unter `public/`, sodass Vite sie unverändert direkt in das `dist/`-Root kopiert (`dist/apple-touch-icon.png`, `dist/icon-192.png`, `dist/icon-512.png`, `dist/favicon.svg`, `dist/manifest.webmanifest`).
- Alle Verweise in `index.html` und `manifest.webmanifest` verwenden strikt relative Pfade (`./...`), damit sowohl Docker (`http://localhost:8080/`) als auch GitHub Pages (`https://<user>.github.io/<repo>/`) ohne 404 funktionieren.
- `apple-touch-icon.png` ist ein vollflächiges `180×180`-PNG mit knallbunter Comic-Hintergrundfarbe (`#2ec4b6`) ohne Alpha-Transparenz (iOS rundet die Ecken automatisch ab).

## Verifikation (deterministisch, ohne Browser/Screenshot-Tests)
- `tests/app/iosHomescreenIcon.test.ts` liest den PNG-IHDR-Header direkt aus den binären Dateien (`width` bei Bytes 16–19, `height` bei Bytes 20–23, Signatur `\x89PNG\r\n\x1a\n`), validiert `manifest.webmanifest` und prüft `index.html` auf relative Pfade und Pflicht-Meta-Tags.
