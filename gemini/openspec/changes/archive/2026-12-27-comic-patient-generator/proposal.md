# Proposal: Comic-Patientengenerator & 2D-Gesicht (`comic-patient-generator`)

## Why
Herzstück des Spiels sind verrückte, unverwechselbare Comic-Patienten im 2D-Cel-Shading-Stil (*Day of the Tentacle* / *Sam & Max*), die frontal mit weit zu öffnendem Mund, Hals und lebendiger Mimik auf dem Zahnarztstuhl sitzen. Jeder Patient soll sich zufällig und abwechslungsreich anfühlen.

## What Changes
- **Headless-Patientengenerator & Mimik-Engine (`src/core/patient.ts`)**:
  - 4 menschliche Grundfiguren (`boy`, `girl`, `man`, `woman`) mit deutschen Anzeigenamen und altersgerechten Merkmals-Wahrscheinlichkeiten (z. B. Bart nur bei Erwachsenen).
  - Alle 12 geforderten Zufallsmerkmale: Frisur, Hautfarbe, Schminke (abwaschbar), Augenfarbe, Augenform, Augenbrauenform (rasierbar), Augenbrauenfarbe, Ohrringe (abclipsbar), Bart (rasierbar), Kette (abclipsbar), Piercing (abclipsbar) und Zahnformen.
  - Exaktes 16-Zähne-Layout (`8` oben, `8` unten) im `1920x1080`-Koordinatensystem.
  - Deterministische Gesichts-Animationen & Emotionen (`neutral`, `happy`, `nervous`, `scared`, `relieved`, `tickled`, `angry`, `sad`): leichtes Kopf-Wippen, automatisches Augenblinzeln, Angstperlen, aufgerissene Augen, Erleichterung, Tränen, Lachen/Kitzeln und Sabberfaden.
  - Einfarbiger Studio-Hintergrund pro Patient aus der knalligen Comic-Palette.
- **2D-Cel-Shading-Gesichts-Renderer (`src/renderer/patientRenderer.ts`)**:
  - Zeichnet Hals, Schultern, Kopf, Frisuren, Ohren/Ohrringe, Augenbrauen, blinzelnde/aufgerissene Augen, Nase/Piercing, Schminke, Bart, Lippen, offenen/geschlossenen Mund, Zunge, alle 16 Zähne mit Zahnform, Sabber, Angstperlen, Tränen und Kette.
  - Saubere Schicht-Reihenfolge mit dem Lätzchen (`PracticeRoomRenderer`) und den Lichtkegeln (Lichtkegel über dem Patienten in `stage.layers.effects` bzw. Lätzchen sauber zwischen Hals und Kinn).
- **Unit- & Funktionaltests (`tests/core/patient.test.ts`)**:
  - Deterministische Prüfung aller 4 Grundtypen, aller 12 Merkmals-Dimensionen, des 16-Zähne-Layouts, Blinzel-Zyklus, Emotionsübergänge und Integration mit `GameEngine` & Polaroid-Snapshot.
