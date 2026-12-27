# Projektnotizen

## Release-Runde und Host-Daemon

Jeder abgeschlossene OpenSpec-Change erhält einen eigenen Git-Commit. Ein Commit bündelt genau diesen Change und seine Tests. Vor dem Commit laufen mindestens `npm test`, `npm run spec` und `npm run build`.

Nach einem erfolgreichen Build und dem zugehörigen Commit wird der Host-Release-Daemon über das Projektverzeichnis angestoßen.

```sh
touch .create-build
while [ -e .create-build ]; do sleep 2; done
cat .create-build.result
```

`.create-build` und `.create-build.result` werden ausschließlich vom Host-Daemon verwaltet. Bleibt der Marker bestehen oder fehlt das Ergebnis, wird kein zweiter Marker erzeugt. Der Host-Daemon muss zuerst gestartet oder die Ursache außerhalb des Projektordners behoben werden.

Assets werden ausschließlich relativ zum ausgelieferten Dokument referenziert. Absolute Dateipfade, `file://`-Verweise und hart codierte Host-URLs gehören nicht in den Build.

## Runde 2026-12-27: Portable Release

OpenSpec-Change `portable-release` umgesetzt: Vite nutzt `base: './'`, der
Standalone-Exporter löst CSS, JavaScript und WOFF2-Schriften relativ zum
Indexdokument auf. Abnahme: 73 Tests, Build, Smoke-Test und OpenSpec erfolgreich.
Der Daemon wird nach dem Commit dieser Runde genau einmal über `.create-build`
getriggert. Ergebnis des Triggers nach Commit `c1bbe71`: `exit 0`.

## Runde 2026-12-27: Buildinfo und Panel-Handles

OpenSpec-Change `build-info-panel-drag` umgesetzt. Der Startscreen zeigt
Buildnummer und UTC-Builddatum; Zahnzähler, Hinweis, Tablett und die linke
Aktionsgruppe lassen sich über kontrastreiche Handles per Pointer/Touch bewegen.
Der Status-Handle bleibt bei Hilfetexten erhalten. 75 Tests, Build,
Standalone-Export, Smoke-Test und OpenSpec bestanden. Der Release-Trigger folgt
nach dem Commit. Ergebnis des Triggers nach Commit `d4468da` und der
nachfolgenden Testhärtung `b897b42`: `exit 0`.
