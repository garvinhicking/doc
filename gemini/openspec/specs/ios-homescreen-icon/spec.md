# ios-homescreen-icon Specification

## Purpose

Spezifiziert das eigene iOS-Homescreen-Icon (`apple-touch-icon.png`), ergänzende PWA-Icons/Favicon sowie die strikt relativen Web-App-Metadaten in `index.html` und `manifest.webmanifest`.

## Requirements

### Requirement: Gültiges iOS-Homescreen-Icon und relative Web-App-Metadaten
Das Projekt SHALL unter `public/` ein opakes `180×180`-PNG (`apple-touch-icon.png`), ergänzende `192×192`- und `512×512`-PNG-Icons, ein `favicon.svg` sowie ein `manifest.webmanifest` bereitstellen und in `index.html` ausschließlich über relative Pfade (`./...`) einbinden.

#### Scenario: PNG-Dimensionen, relative Pfade und iOS-Meta-Tags sind valide
- **WHEN** `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `public/manifest.webmanifest` und `index.html` automatisiert geprüft werden
- **THEN** besitzen alle PNGs gültige PNG-Header mit exakten Dimensionen (`180×180`, `192×192`, `512×512`), `manifest.webmanifest` sowie `index.html` nutzen ausschließlich relative Pfade ohne führenden Slash, und `apple-touch-icon` sowie `apple-mobile-web-app-title` sind in `index.html` gesetzt
