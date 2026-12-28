# Proposal: Behandlungs-Kamera-Zoom, vordere Lampen & verschiebbare Panels (`camera-zoom-and-draggable-panels`)

## Why
Der Live-Test auf dem iPhone im Hochformat hat vier zentrale Spielgefühl- und Bedienungs-Punkte gezeigt:
1. Die obere Lampe und ihr Schalter lagen hinter der Frisur des Patienten (`layers.lamps` lag unter `layers.patient` und zu tief bei `y = 125`).
2. Die 3 überlappenden Lichtkegel haben Gesicht und Lippen nach dem Ausrichten zu stark weiß-gelb überstrahlt.
3. Nach Abschluss von Lampen-Ausrichtung (und optionalem Lätzchen) sind Kopf und insbesondere die Zähne — vor allem im iPhone-Hochformat — viel zu klein zum genauen Behandeln.
4. Werkzeug-Tablett und Patienten-Aktions-Panel (Sprechblase) sollen bei Bedarf per kleinem Drag-Handle oben links frei verschoben werden können.

## What Changes
- **Kollisionsfreie Lampen vor dem Gesicht (`src/core/practiceRoom.ts` & `src/renderer/stage.ts`)**:
  - Obere Lampe auf `(960, 72)` und Schalter auf `(1160, 72)` angehoben, sodass im Startmodus keine Lampe hinter Kopf oder Frisur liegt.
  - `stage.layers.lamps` wird **vor** `stage.layers.patient` gerendert (`background → patient → lamps → effects → ui → hand`).
- **Sanftere Lichtkegel & automatisches Ausblenden nach Vorbereitung (`src/renderer/practiceRoomRenderer.ts`)**:
  - Deutlich reduzierte Lichtkegel-Deckkraft (kein Überstrahlen von Gesicht/Zähnen).
  - Sobald alle 3 Lampen an & ausgerichtet sind (`readiness.lightsOn && readiness.lightsAimed`), werden die Lampen & Lichtkegel ausgeblendet; sobald das Lätzchen angelegt wurde (`bib.attached`), blendet es nach einem kurzen Bestätigungs-Moment (bzw. bei aktivem Behandlungs-Zoom) sauber aus, sodass der Fokus voll auf Kopf und Zähnen liegt.
- **Headless Behandlungs-Zoom auf Kopf & Zähne (`src/core/input.ts` & `src/renderer/stage.ts`)**:
  - `computeViewportMetrics(width, height, camera)` unterstützt einen optionalen deterministischen Kamera-Zoom (`zoom >= 1`, `focusX`, `focusY`) — sowohl Rendering als auch `viewportToWorld` bleiben 100 % 1:1 hitbox-synchron!
  - Reine Funktion `computeTargetCamera(layoutMode, treatmentZoomActive)` liefert im Behandlungs-Zoom gezielt größeren Zoom im Hochformat (`~2.05×`, Fokus leicht oberhalb der Mundmitte bei `(960, 515)`) und angenehmen Zoom im Querformat/Desktop (`~1.28×`). Bei Sieg (`victory`) und neuem Patienten fährt die Kamera weich auf `1.0×` zurück.
- **Verschiebbare Panels mit Drag-Handle oben links (`src/app/overlays.ts` & `src/styles/main.css`)**:
  - Sowohl `.tool-tray-dock` als auch `.speech-bubble` erhalten ein griffiges Comic-Drag-Handle in der oberen linken Ecke, das flüssiges Verschieben per Touch/Maus (geclampt im Viewport, persistent über HUD-Re-Renders, automatischer Reset bei Orientierungswechsel) ermöglicht.
- **Deterministische Tests (`tests/core/cameraZoom.test.ts`)**:
  - Prüft `computeViewportMetrics` mit Zoom & `viewportToWorld`-Roundtrip-Exaktheit, `computeTargetCamera` über alle 4 `ViewportLayoutMode`s sowie die freie obere Lampenposition oberhalb aller Frisuren.
