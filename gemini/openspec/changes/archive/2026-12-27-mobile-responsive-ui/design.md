# Design: Kollisionsfreies iPhone- & Mobile-UI für Hoch- und Querformat (`mobile-responsive-ui`)

## Breakpoints & Viewport-Klassen (`src/core/input.ts` & `src/styles/main.css`)
- **`mobile-landscape`**: `height <= 520px` (iPhone SE/13/14/15/16/Pro Max Querformat: 667–932 × 360–440 px).
  - Top-Controls: `38×38 px`, `top: max(6px, env(safe-area-inset-top))`, rechts gestaffelt bei `+0 / +52 / +98 px` ohne Schatten-Überlappung.
  - `.wall-label` & `.patient-chip` ausgeblendet, damit Links und Rechts auf selbst 667 px Breite großzügig Luft in der Mitte lassen.
  - `.speech-bubble`: `width: 146px; top: auto; bottom: calc(max(4px, env(safe-area-inset-bottom)) + 94px);`, kompaktes 2-spaltiges Grid (`min-height: 28/30px`, Icons `15×15 px`, Gesamthöhe `~140 px`) → liegt sauber **unterhalb** des rechten Lampenschalters (`y ≤ 118 px`) und **oberhalb** des Werkzeug-Docks!
  - `.tool-tray-dock`: flaches Dock (`padding: 4px 7px 5px`), Tabs `22 px`, Slots `46 px` mit `22×22 px` Icons und `minmax(0, 1fr)`.
- **`mobile-portrait`**: `width <= 640px` und `height > 520px` (iPhone Hochformat: 375–430 × 667–932 px).
  - Top-Row 1 (`top: max(8px, env(safe-area-inset-top))`): links flexibler Spieler-Punkt/Name (`flex: 0 1 auto`) + Praxis-Wand (Icon+Badge) + `Neu` (`42px` hoch), rechts `?` + Ton + Vollbild (`42×42 px`, `right: +0 / +56 / +106 px`, `.hud-top-bar` `right: +156px`).
  - Top-Row 2 (`top: calc(max(8px, env(safe-area-inset-top)) + 50px)`): `.remaining-pill` (`Noch: N`) rechts und `.prep-hint-pill` links sauber im freien Bereich über der 16:9-Spielfläche.
  - `.speech-bubble`: Vollbreiten-Horizontal-Leiste (`left: 6px; right: 6px; width: auto; bottom: calc(max(8px, env(safe-area-inset-bottom)) + 122px)`), Pfeil `::before` ausgeblendet, 4-spaltiges Grid (`Aaah!` über 2 Spalten + 6 weitere Buttons → exakt 2 kompakte Zeilen, `min-height: 44px`).
  - `.tool-tray-dock`: `left: 6px; right: 6px; transform: none; width: auto;`, 6 Slots in `repeat(6, minmax(0, 1fr))` mit `min-width: 0`, `26×26 px` Icons und `0.56rem` Labels — kein horizontales Überlaufen mehr!
- **Desktop & iPad (`width > 640px && height > 520px`)**:
  - Bestehendes großzügiges Layout bleibt erhalten, ergänzt um `repeat(6, minmax(0, 1fr))` und `line-height: 1.2` für `.tool-slot-label` (kein abgeschnittenes `g` bei `Röntgengerät`).
