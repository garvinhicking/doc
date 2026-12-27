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
