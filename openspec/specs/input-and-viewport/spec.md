# input-and-viewport Specification

## Purpose

Definiert die 120Hz-/240Hz-fähige Touch- und Pointer-Eingabepipeline, die verzerrungsfreie Projektion in den virtuellen `1920x1080`-Spielraum sowie den kindgerechten Fullscreen-Modus der Browser-Shell.

## Requirements

### Requirement: 120Hz-Touch- und Pointer-Eingabepipeline
Das System SHALL hochfrequente Pointer- und Touch-Eingaben mit 60Hz, 120Hz und 240Hz (inkl. `getCoalescedEvents()`-Batches) verlustfrei in virtuelle `1920x1080`-Weltkoordinaten transformieren und Reibstrecken (`segmentDistance`, `strokeDistance`) sowie Drag-Gesten mit kindgerechtem Schwellwert (`DRAG_THRESHOLD_PX = 28`) im Headless-Core berechnen.

#### Scenario: Identisches Verhalten bei 60Hz, 120Hz und 240Hz
- **WHEN** `PointerTracker` denselben 360px-Drag-Pfad einmal mit 60Hz-, einmal mit 120Hz- und einmal mit 240Hz-Samples verarbeitet
- **THEN** liefern alle drei Raten exakt dieselbe summierte `strokeDistance` und eine stabile `speedPxPerSec` ohne Sprünge bei identischen Zeitstempeln (`dt = 0`)

#### Scenario: Drag-Distanz und aktiver Zustand bleiben bei kombiniertem Batch erhalten
- **WHEN** `GameEngine.handlePointerSamples` einen Batch aus `[down, move..., up]` erhält
- **THEN** emittiert sie das `pointer:drag`-Event mit der gesamten summierten `segmentDistance` und aktivem Drag-Zustand, bevor `pointerup` den Pointer zurücksetzt

#### Scenario: Viewport-zu-Welt-Koordinatentransformation und Sticky-Pointer-Schutz
- **WHEN** ein Viewport beliebiger Größe (inkl. Ultrawide, Portrait-Tablet oder ungültiger `0`/`NaN`-Maße) abgebildet wird oder ein `blur`/`visibilitychange` eintritt
- **THEN** werden alle Koordinaten verzerrungsfrei in `[0..1920] x [0..1080]` projiziert und ein ggf. hängender aktiver Pointer per `resetPointer()` gelöst

### Requirement: Fullscreen-Modus und kindgerechte Browser-Sperren
Die Browser-Shell SHALL einen Fullscreen-Button mit mindestens `64x64px` Touch-Ziel, `safe-area-inset`-Abständen und klaren Comic-SVG-Icons anbieten sowie Touch-Gesten des Browsers (Scrollen, Pinch-Zoom, Textauswahl, Kontextmenü) innerhalb der Spielfläche unterdrücken.

#### Scenario: Aktivierung und Deaktivierung des Fullscreen-Modus
- **WHEN** der Nutzer den Fullscreen-Button auslöst
- **THEN** wechselt die Anwendung über die Fullscreen API in den Vollbildmodus (bzw. zurück), aktualisiert Icon und `aria-label` und passt die PixiJS-Stage sofort ohne Verzerrung an die neue Fenstergröße an
