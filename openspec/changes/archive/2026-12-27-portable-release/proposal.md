## Why

Der aktuelle Vite-Build erzeugt root-relative `/assets/...`-Verweise. Das funktioniert in einer Domain-Wurzel, aber nicht zuverlässig in einem GitHub-Pages-Unterpfad und widerspricht dem Wunsch nach portablen Assets.

## What Changes

- Der Produktionsbuild verwendet relative Asset-URLs.
- Der Offline-Exporter verarbeitet relative CSS- und JavaScript-Dateien.
- Ein schneller Test verweigert absolute Asset-Verweise im dist-Build.

## Capabilities

### Modified Capabilities

- foundation

## Impact

Vite-Konfiguration, Offline-Export und Release-Tests.
