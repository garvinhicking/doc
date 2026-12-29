# Zahnarztspiel

Dieses Projekt wird strikt spec-driven mit **OpenSpec** entwickelt.

- Keine Funktion ohne Change in `openspec/changes/`. Geltende Anforderungen stehen in `openspec/specs/`.
- Projektkontext, Architekturregel, Modellrollen und Review-Ablauf stehen in `openspec/config.yaml`.
- Einstieg: `openspec list`, `openspec list --specs`, `openspec status --change <name>`.
- Arbeitssprache ist Deutsch, Code ist Englisch.

## Veröffentlichen

`npm run release`, sobald alles committet und `npm run check` grün ist. Das Skript `scripts/release.sh` macht:

1. `dist/` bauen (fertige Dateien, keine Symlinks).
2. Leere Datei `.create-build` im Projektordner anlegen. Ein Daemon auf dem Host sieht sie, veröffentlicht `dist/` und löscht sie wieder.
3. Danach `.create-build.result` lesen: `exit 0` heißt veröffentlicht.

Beide Dateien stehen in `.gitignore`. Der Daemon (`daemon.sh`) liegt nur auf dem Host, nicht im Projekt, und wird von hier nie geändert. Kein Git-Remote nötig.

Zum Schluss den Branch immer nach `main` mergen, ohne nachzufragen: `git checkout main && git merge --ff-only <branch>`. Geht das nicht ohne Konflikt, erst Bescheid geben.
