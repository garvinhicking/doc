# architecture Specification

## Purpose

Definiert die verbindliche Architektur-Grundregel des Zahnarztspiels: strikte Trennung zwischen deterministischer Headless-Spiellogik in `src/core/` (TypeScript) und der Präsentationsschicht (`src/renderer/`, `src/audio/`, `src/app/`), inklusive Seeded-PRNG, Phasenmaschine und typisiertem Domain-Event-Bus.

## Requirements

### Requirement: Strikte Trennung zwischen Headless-Spiellogik und Renderer
Die gesamte Spiellogik MUST vollständig in `src/core/` als reines TypeScript ohne Abhängigkeiten zu DOM, Browser-APIs (`window`, `document`, `requestAnimationFrame`, `performance`, `AudioContext`), Canvas, Web Audio oder `pixi.js` gekapselt sein.

#### Scenario: Architektur-Prüfung auf verbotene Abhängigkeiten
- **WHEN** alle TypeScript-Dateien unter `src/core/` statisch auf Imports (inkl. Subpath- und dynamische Imports) und globale Browser-Referenzen geprüft werden
- **THEN** enthält keine Datei unter `src/core/` Imports von `pixi.js`, `@pixi/*`, `src/renderer`, `src/audio` oder `src/app` und keine direkten Zugriffe auf Browser-Globals

#### Scenario: Headless-Simulation ohne Browser-Umgebung
- **WHEN** `GameEngine` in einer reinen Node.js-Testumgebung (Vitest `environment: 'node'`) instanziiert und mit deterministischen Zeitschritten (`tick`) sowie Eingabe-Fixtures gesteuert wird
- **THEN** führt die Engine alle Zustandsübergänge und Domain-Events vollständig ohne Fehler und ohne DOM-Mocks aus

### Requirement: Deterministischer Zufallsgenerator für reproduzierbare Spielzustände
Das System SHALL einen Seeded-PRNG (`createPrng(seed)`) in `src/core/` bereitstellen, der für alle zufälligen Spielentscheidungen verwendet wird und über `fork(salt)` unabhängige Teilströme erzeugt.

#### Scenario: Gleicher Seed erzeugt identische Sequenz
- **WHEN** zwei PRNG-Instanzen mit demselben numerischen Seed erstellt werden und identische Aufrufe (`next()`, `intRange()`, `pick()`, `shuffle()`) erhalten
- **THEN** liefern beide Instanzen exakt dieselben Werte in identischer Reihenfolge

#### Scenario: Unterschiedliche Seeds und Fork-Ströme divergieren
- **WHEN** zwei PRNG-Instanzen mit verschiedenen Seeds erstellt werden oder `fork(0)` vom Eltern-PRNG abgeleitet wird
- **THEN** divergieren die erzeugten Zahlenfolgen zuverlässig

### Requirement: Phasenmaschine mit sicherem Tick-Clamping und typisiertem Event-Bus
`GameEngine` SHALL eine validierte Lebenszyklus-Phasenmaschine (`setup`, `handoff`, `playing`, `victory`, `gallery`), ein Tick-Clamping (`MAX_TICK_DT_MS = 50`) und einen typisierten Domain-Event-Bus bereitstellen.

#### Scenario: Phasenwechsel und Rückkehr aus der Galerie
- **WHEN** die Engine aus `playing` in `gallery` wechselt und `closeGallery()` aufgerufen wird
- **THEN** kehrt sie sauber in die vorherige Phase (`playing`) zurück und emittiert für jeden gültigen Übergang genau ein `phase:changed`-Event, während ungültige Übergänge einen Fehler werfen

#### Scenario: Tick-Clamping nach Tab-Wechsel
- **WHEN** `tick(250)` oder `tick(NaN)` aufgerufen wird
- **THEN** wird ein zu großer Schritt auf `50ms` begrenzt und ungültige Werte (`<= 0`, `NaN`, `Infinity`) werden ignoriert
