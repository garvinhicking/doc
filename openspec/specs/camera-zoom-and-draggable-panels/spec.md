# camera-zoom-and-draggable-panels Specification

## Purpose

Spezifiziert den deterministischen Behandlungs-Kamera-Zoom (`computeTargetCamera`, `computeViewportMetrics`), vordere kollisionsfreie Lampen-Positionen inkl. Ghost-Hitbox-Schutz sowie die per Drag-Handle verschiebbaren Panels.

## Requirements

### Requirement: Deterministischer Behandlungs-Kamera-Zoom mit 1:1 Hitbox-Parität
`src/core/input.ts` SHALL `computeViewportMetrics(width, height, camera)` um einen optionalen `CameraView`-Zoom erweitern sowie `computeTargetCamera(layoutMode, treatmentZoomActive)` bereitstellen, sodass Kopf und Zähne nach Abschluss der Lampen-Vorbereitung insbesondere im Hochformat deutlich vergrößert dargestellt werden und `viewportToWorld` dabei exakt 1:1 mit allen Core-Hitboxen übereinstimmt.

#### Scenario: Kamera-Zoom skaliert Portrait-Ansicht auf >2× bei exaktem Koordinaten-Roundtrip
- **WHEN** `computeTargetCamera('mobile-portrait', true)` und `computeViewportMetrics(393, 852, camera)` aufgerufen werden
- **THEN** ist `camera.zoom >= 2.0` und `viewportToWorld(393 / 2, 852 / 2, metrics)` bildet exakt auf `(camera.focusX, camera.focusY)` ab

### Requirement: Obere Lampe im Startmodus klar über dem Kopf
`LAMP_ANCHORS.top` und `LAMP_CONTROL_ANCHORS.top` SHALL so oberhalb des Patientenkopfes positioniert sein (`y <= 80`), dass im Startmodus keine Lampe und kein Schalter hinter Kopf oder Frisur verdeckt liegen.

#### Scenario: Obere Lampe und Schalter liegen über der Kopf-Oberkante
- **WHEN** `LAMP_ANCHORS.top` und `LAMP_CONTROL_ANCHORS.top` geprüft werden
- **THEN** liegen beide bei `y <= 80` und damit frei sichtbar oberhalb des Patientenkopfes
