# startscreen-build-info Specification

## Purpose

Spezifiziert die automatische Injektion und deterministische Formatierung von Buildnummer und Builddatum unten rechts auf dem Startscreen.

## Requirements

### Requirement: Deterministische Formatierung von Buildnummer und Builddatum
`src/core/buildInfo.ts` SHALL die reine Funktion `formatBuildBadge(buildNumber, buildIsoDate)` bereitstellen, die Buildnummer und Builddatum lesbar und fehlertolerant für die Anzeige unten rechts auf dem Startscreen formatiert.

#### Scenario: Gültige Buildnummer und ISO-Datum werden kompakt formatiert
- **WHEN** `formatBuildBadge('#18 (8dcb7b3)', '2026-12-27T21:25:00Z')` aufgerufen wird
- **THEN** enthält das Ergebnis sowohl die Buildnummer als auch das formatierte Builddatum ohne `NaN` oder `Invalid Date`
