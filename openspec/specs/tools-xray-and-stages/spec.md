# tools-xray-and-stages Specification

## Purpose

Spezifiziert die deterministische Zwischenstufen-Projektion mehrstufiger Zahnbehandlungen (`getTreatmentStageVisual`), die 24 unverwechselbaren 3-Ton-Werkzeug-Silhouetten inkl. Aktionseffekten sowie das passgenau geclippte Comic-Röntgenfenster.

## Requirements

### Requirement: Deterministische Behandlungs-Zwischenstufen im Core
`src/core/treatments.ts` SHALL die reine Funktion `getTreatmentStageVisual(item)` bereitstellen, die für jeden Befund anhand der bereits abgeschlossenen Behandlungsschritte die sichtbaren Zwischenstufen (`drilledClean`, `hasFilling`, `hasSealant`, `hasGlue`, `hasFoam`, `hasMouthwash`, `isExpanded`, `crookedAngleRad`) deterministisch berechnet.

#### Scenario: Mehrstufige Karies-Behandlung durchläuft alle Zwischenstufen
- **WHEN** bei einem `cavity`-Befund nacheinander `drill`, `filling` und `sealant` abgeschlossen werden
- **THEN** meldet `getTreatmentStageVisual(item)` sukzessive `drilledClean = true`, anschließend `hasFilling = true` und danach `hasSealant = true`

#### Scenario: Schräger Zahn richtet sich nach Weitungszange auf
- **WHEN** ein `crooked-tooth`-Befund erzeugt wird und anschließend mit `expander` behandelt wird
- **THEN** liefert `getTreatmentStageVisual(item).crookedAngleRad` vor dem Weiten einen spürbar schiefen Winkel (`Math.abs(angle) > 0.15`) und unmittelbar nach dem `expander`-Schritt exakt `0`

### Requirement: Individuelle 24 Werkzeug-Silhouetten, Comic-Aktionseffekte und Röntgenfenster
Der Renderer SHALL alle 24 Werkzeuge in `src/renderer/toolHandRenderer.ts` mit unverwechselbaren 3-Ton-Comic-Silhouetten und werkzeuggruppenspezifischen Arbeits-Animationen darstellen sowie bei aktivem Röntgengerät (`xray`) ein Comic-Röntgenfenster mit Zahnwurzeln und leuchtender Wurzelentzündung im Scanner-Ausschnitt rendern.

#### Scenario: Alle 24 Werkzeuge sind deterministisch und ohne Fehler abgedeckt
- **WHEN** alle 24 Werkzeug-IDs (`ALL_TOOL_IDS`) im Core auf ihre Behandlungs- und Zwischenstufen-Verwendung geprüft werden
- **THEN** existieren gültige Zuordnungen und die komplette Test- und Build-Suite besteht ohne Typfehler oder Regressionen
