# Proposal: Eigenes iOS-Homescreen-Icon & Web-App-Metadaten (`ios-homescreen-icon`)

## Why
Wenn das Zahnarztspiel auf dem iPhone über „Zum Home-Bildschirm“ abgelegt wird, zeigt iOS aktuell nur einen generischen Seiten-Screenshot statt eines eigenen App-Icons. Ein knallbuntes, kindgerechtes 2D-Comic-Icon (im *Day-of-the-Tentacle*-Stil) plus passende iOS-Web-App-Metadaten machen das Spiel auf dem Home-Bildschirm sofort erkennbar und startbar wie eine native App.

## What Changes
- **Eigene App-Icons in `public/` (relative Pfade ohne führenden Slash)**:
  - `public/apple-touch-icon.png` (`180×180 px`, opakes PNG ohne Transparenz, da iOS transparente Bereiche schwarz füllt)
  - `public/icon-192.png` (`192×192 px`) & `public/icon-512.png` (`512×512 px`)
  - `public/favicon.svg` (skalierbares Comic-Zahn-Favicon für Browser-Tabs)
  - `public/manifest.webmanifest` (relative `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `name: "Zahnarztspiel"`, relative Icon-Pfade `./icon-192.png` / `./icon-512.png`)
- **iOS-Homescreen-Tags in `index.html`**:
  - `<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png" />`
  - `<link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png" />`
  - `<link rel="icon" type="image/svg+xml" href="./favicon.svg" />`
  - `<link rel="manifest" href="./manifest.webmanifest" />`
  - `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title` und `theme-color`.
- **Deterministische Asset- & Manifest-Tests (`tests/app/iosHomescreenIcon.test.ts`)**:
  - Prüft deterministisch, dass `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png` gültige PNG-Signaturen & exakte Pixelmaße (`180×180`, `192×192`, `512×512`) besitzen, `manifest.webmanifest` valides JSON mit ausschließlich relativen Pfaden enthält und `index.html` ausschließlich relative Links (`./...`) auf alle Icons/Manifest setzt.
