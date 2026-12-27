# Design: Buildnummer und Builddatum auf dem Startscreen (`startscreen-build-info`)

- **`src/core/buildInfo.ts`** (100 % headless):
  - `formatBuildDateDe(isoDate: string): string` formatiert ein ISO-Datum deterministisch als `TT.MM.JJJJ HH:MM` (mit sicherem Fallback auf Rohstring/`unbekannt` bei ungültigem Datum).
  - `formatBuildBadge(buildNumber: string, buildIsoDate: string): string` liefert `Build ${num} · ${date}`.
- **`vite.config.ts`**:
  - Liest per `execSync('git rev-list --count HEAD')` + `git rev-parse --short HEAD` (sicher im `try/catch` mit Fallback `'local'`, funktioniert auch im Docker-Build ohne `.git` über optionales `BUILD_NUMBER`-Env oder Zeitstempel-Fallback!) — ACHTUNG: Im Docker-Build schließt `.dockerignore` `.git` aus! Deshalb generieren wir beim Fehlen von `.git` eine deterministische Build-ID aus Datum/Zeit (`YYYYMMDD-HHMM`) oder übergeben `npm_package_version`, sodass auch im Docker-Container IMMER eine saubere Buildnummer steht!
- **`src/app/overlays.ts` & `src/styles/main.css`**:
  - `.startscreen-build-info` sitzt in `renderSetup()` unten rechts innerhalb von `.comic-modal-backdrop` (`position: fixed; right: max(12px, env(safe-area-inset-right)); bottom: max(10px, env(safe-area-inset-bottom)); pointer-events: none;`) — gut lesbar auf Desktop und iPhone (hoch & quer) ohne die Setup-Card zu überdecken.
