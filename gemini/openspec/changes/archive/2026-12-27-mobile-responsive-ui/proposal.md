# Proposal: Kollisionsfreies iPhone- & Mobile-UI für Hoch- und Querformat (`mobile-responsive-ui`)

## Why
Auf dem iPhone (sowohl im Hochformat ~393×852 px als auch im Querformat ~852×393 px) überlappen sich aktuell mehrere feste UI-Elemente:
- Die obere HUD-Leiste (`Zahnarzt 1`, `Praxis-Wand`, `Neu`) kollidiert mit `Noch: N`, `?`, Ton und Vollbild.
- Die Sprechblase verdeckt im Hochformat die halbe Gesichts- und Mundfläche des Patienten und im Querformat die oberen rechten Buttons (`Aaah!` abgeschnitten).
- Das Werkzeug-Tablett läuft im Hochformat rechts aus dem Bildschirm (`Spülbrause` abgeschnitten) und nimmt im Querformat fast 40 % der Bildschirmhöhe ein; zudem werden Unterlängen wie das `g` in `Röntgengerät` abgeschnitten.

## What Changes
- **Headless Responsive-Layout-Klassifikation (`src/core/input.ts`)**:
  - Reine Funktion `classifyViewportLayout(width, height)` (`'desktop' | 'tablet' | 'mobile-portrait' | 'mobile-landscape'`) für deterministische Layout- und Breakpoint-Tests.
- **Kollisionsfreies Mobile-Portrait-Layout (`max-width: 640px`, `src/styles/main.css` & `src/app/overlays.ts`)**:
  - Kompakte einzeilige Top-Bar (`44×44 px` Touch-Ziele, Safe-Area-Insets), `Noch: N` + Tipp-Pille sauber in Zeile 2 oberhalb der 16:9-Spielfläche.
  - Sprechblase als flache horizontale 2-zeilige Kommando-Leiste direkt über dem Werkzeug-Tablett (im freien unteren Bereich) — Gesicht, Mund und alle 3 Lampen bleiben 100 % frei!
  - Werkzeug-Tablett mit `grid-template-columns: repeat(6, minmax(0, 1fr))` und skalierten Icons, sodass alle 6 Werkzeuge ohne Überlauf in 320–430 px Breite passen.
- **Kollisionsfreies Mobile-Landscape-Layout (`max-height: 520px`, `src/styles/main.css`)**:
  - Kompakte Top-Bar (`40×40 px`) mit großzügigem Mittelabstand ohne Überlappung.
  - Schlanke, niedrigere Sprechblase rechts zwischen `top: 52px` (unterhalb der Top-Buttons) und oberhalb des flachen Werkzeug-Tabletts (`~92px` Höhe), sodass Mund, Lätzchen und Patient frei bedienbar bleiben.
  - Saubere Safe-Area-Insets (`env(safe-area-inset-*)`) für Dynamic Island / Notch und Home-Indicator sowie `line-height: 1.2` gegen abgeschnittene Buchstaben-Unterlängen (`Röntgengerät`).
- **Deterministische Unit-Tests (`tests/core/responsiveLayout.test.ts`)**:
  - Prüft `classifyViewportLayout` für iPhone SE/14/15/16 Portrait & Landscape, iPad und Desktop sowie sichere Clamping-Guards.
