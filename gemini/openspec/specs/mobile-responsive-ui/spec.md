# mobile-responsive-ui Specification

## Purpose

Spezifiziert die deterministische Viewport-Layout-Klassifikation (`classifyViewportLayout`) sowie das kollisionsfreie iPhone- und Mobile-UI im Hoch- und Querformat inkl. Safe-Area-Insets und überlauffreiem 6-Slot-Werkzeugtablett.

## Requirements

### Requirement: Deterministische Viewport-Layout-Klassifikation für Smartphone, Tablet und Desktop
`src/core/input.ts` SHALL die reine Funktion `classifyViewportLayout(viewportWidth, viewportHeight)` bereitstellen, die beliebige Bildschirmgrößen deterministisch in `'mobile-landscape'`, `'mobile-portrait'`, `'tablet'` oder `'desktop'` klassifiziert.

#### Scenario: iPhone Hoch- und Querformat werden eindeutig erkannt
- **WHEN** `classifyViewportLayout` mit iPhone-Querformat (`852×393`), iPhone-Hochformat (`393×852`), iPad (`1024×768`) und Desktop (`1440×900`) aufgerufen wird
- **THEN** liefert die Funktion exakt `'mobile-landscape'`, `'mobile-portrait'`, `'tablet'` bzw. `'desktop'`

### Requirement: Kollisionsfreies UI auf iPhone im Hoch- und Querformat
`src/styles/main.css` SHALL über gezielte Media-Queries für Mobile-Portrait (`max-width: 640px`) und Mobile-Landscape (`max-height: 520px`) sowie `env(safe-area-inset-*)` sicherstellen, dass Top-HUD, Tipp-Pille, Sprechblase und alle 6 Werkzeug-Slots sich weder gegenseitig überlappen noch aus dem Viewport laufen oder im Hochformat das Gesicht des Patienten verdecken.

#### Scenario: Alle 6 Werkzeug-Slots nutzen `minmax(0, 1fr)` ohne horizontalen Überlauf
- **WHEN** das Layout auf schmalen Smartphone-Viewports (`<= 640px`) oder flachen Querformat-Viewports (`<= 520px`) gerendert wird
- **THEN** bleiben alle 6 Werkzeug-Slots, alle 7 Sprechblasen-Buttons und die gesamte Top-HUD vollständig innerhalb der Safe-Area-Grenzen ohne Überlappung
