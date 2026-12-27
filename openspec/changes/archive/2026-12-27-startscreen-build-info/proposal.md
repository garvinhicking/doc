# Proposal: Buildnummer und Builddatum auf dem Startscreen (`startscreen-build-info`)

## Why
Beim Live-Testen auf dem iPhone (über GitHub Pages / `daemon.sh` oder Docker) soll sofort auf dem Startscreen erkennbar sein, welche Buildnummer und welches Builddatum aktuell geladen sind — ohne Entwicklerkonsole.

## What Changes
- **Headless Build-Info-Formatierung (`src/core/buildInfo.ts`)**:
  - Reine Funktion `formatBuildBadge(buildNumber, buildDate)` für eine kompakte, deterministische Anzeige (z. B. `Build #14 · 27.12.2026 21:28`), mit sicherem Fallback bei fehlenden/leeren Werten.
- **Automatische Build-Metadaten zur Build-Zeit (`vite.config.ts`, `src/vite-env.d.ts`)**:
  - `vite.config.ts` injiziert `__APP_BUILD_NUMBER__` (Git-Commit-Zähler + Kurz-Hash, Fallback `dev`) und `__APP_BUILD_DATE__` (ISO-Zeitstempel zum Build-Zeitpunkt).
- **Anzeige unten rechts auf dem Startscreen (`src/app/overlays.ts`, `src/styles/main.css`)**:
  - Dezentes, aber klar lesbares Comic-Badge (`.startscreen-build-info`) unten rechts im Startscreen (inkl. `env(safe-area-inset-bottom/right)`).
- **Deterministische Unit-Tests (`tests/core/buildInfo.test.ts`)**:
  - Prüft Formatierung von gültigen Buildnummern, ISO-Daten, Fallback-Strings und XSS-freier Darstellung.
