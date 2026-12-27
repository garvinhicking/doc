# Design: Organische Comic-Kurven & 3-Ton-Cel-Shading (`comic-cel-shading-polish`)

## Strikte Architektur-Wahrung
- `src/core/` bleibt unverändert 100% headless und geometrisch kompatibel (alle Hitboxen, Mundhöhlen-Grenzen `MOUTH_CAVITY_RX`/`MOUTH_CAVITY_RY`, `FACE_ZONES` und 16 Zahn-Anker bleiben exakt erhalten!).
- Alle visuellen Verbesserungen leben sauber in `src/renderer/`.

## 3-Ton-Cel-Shading-System (`src/renderer/comicPalette.ts`)
- `computeCelTones(baseColor: number)` liefert `{ base, shadow, deepShadow, highlight, rim }`:
  - `shadow`: leicht warm-violett abgedunkelt (~`0.78×` Luminanz) für klassische Animationsfilm-Schatten statt matschigem Grau.
  - `deepShadow`: tiefere Kontakt-/Kinn-/Faltenschatten (~`0.60×`).
  - `highlight`: sanft warm aufgehellt (~`+28%` Richtung Cremeweiß `0xfff8e7`) für Glanzkanten.
  - `rim`: helles Kantenlicht (~`+52%`) für knackige Comic-Highlights auf Stirn, Nase, Lippen, Haaren und Metall-Lampen.

## Organische Bezier-Kurven statt Polygon-Ecken
- **Kopf & Wangen:** Kubische Bezier-Kontur (`bezierCurveTo`) mit leicht ausgeprägten Comic-Wangen, runder Stirn und weichem Kinn, dazu innerer Kernschatten-Halbmond, Stirn-Haar-Kontaktschatten und cremiger Wangen-/Stirn-Glanz.
- **Mund, Lippen & Zähne:**
  - Geschwungene Oberlippe mit Amorbogen + Unterlippe mit weißem Gloss-Streifen.
  - Innenraum mit dunkler Rachen-Tiefe + sanftem Gaumenschatten.
  - Gewellte Zahnfleisch-Arkaden hinter den Zähnen + individuell gerundete Zahnkronen mit seitlichem 3-Ton-Schatten und senkrechtem Glanzstreifen.
- **Frisuren & Tiere:** Alle 9 Frisuren und alle 11 Spaßfiguren nutzen abgerundete Kurven (`bezierCurveTo` / `quadraticCurveTo`), Schattenbänder und glänzende Lichtreflexe.
- **Lampen, Lätzchen & Hand:** Abgerundete Lampenschirme mit Metall-Schattenband + Glanzstreifen + leuchtender Glühbirnen-Aura; weich geschwungenes Lätzchen mit Falten-Schatten; abgerundete Finger mit Gelenk-Schattierung am Zahnarzt-Handschuh.
