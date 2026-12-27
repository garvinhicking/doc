# Proposal: Organische Comic-Kurven & 3-Ton-Cel-Shading (`comic-cel-shading-polish`)

## Why
Nach dem ersten Live-Test im Browser wirkten die 2D-Modelle noch etwas zu flach (einfache Einzelfarben) und durch gerade Polygon-Kanten (`poly`) zu kantig. Für den echten *Day-of-the-Tentacle*- und *Sam-&-Max*-Comic-Look brauchen alle Modelle weiche, schwungvolle Bezier-Konturen und echtes **3-Ton-Cel-Shading** (Grundton, warmer Kernschatten/Kontaktschatten und knackige Glanzlichter/Rim-Lights).

## What Changes
- **Farb- & 3-Ton-Cel-Shading-Helfer (`src/renderer/comicPalette.ts` & `src/renderer/comicPrimitives.ts`)**:
  - Deterministische Farbmisch-Funktionen (`normalizeRgb`, `mixColor`, `relativeLuminance`, `computeCelTones`: warm abgedunkelter Schatten + tiefer Schatten + aufgehelltes Glanzlicht + Rim-Light aus jeder Basisfarbe).
  - Organische Bezier-Zeichenhelfer (`buildCelCrescentPoints`, `drawCelEllipse`, `drawCelCircle`, `drawSmoothTeardrop`) für weiche, rundlich-expressive Comic-Konturen ohne kantige Polygon-Ecken und ohne Halo-Lücken.
- **Plastisches 2D-Comic-Gesicht, Zähne, Frisuren & Spaßfiguren (`src/renderer/patientRenderer.ts` & `src/renderer/treatmentRenderer.ts`)**:
  - Kopf, Wangen, Kinn, Ohren, Hals und Schultern vollständig mit weichen kubischen Bezier-Kurven, 3-Ton-Cel-Shading (Kernschatten, Kinn-Kontaktschatten, Stirn-/Wangen-Glanzlichter) und abgerundetem Shirt-Kragen.
  - Plastische, organische Lippen (mit Amorbogen, Lippenschatten & glänzendem Unterlippen-Highlight), welliges Zahnfleisch um jeden Zahn, leicht gewölbte Zähne mit weichem Zahnhals-Schatten und Glanzstreifen, plastische Zunge mit Mittelrinne & Feuchtigkeits-Glanz.
  - Weich geschwungene Frisuren mit Haarglanz-Bögen und Stirn-Schlagschatten sowie weichere, plastisch schattierte Spaßfiguren-Features (Mähne, Hasenohren, Hunde-Schlappohren, Katzenohren, Dino-Zacken, Yeti-Hörner, Superhelden-Maske, Piratenhut, Vampirkragen).
- **Plastische Lampen, Lätzchen, Werkzeug-Hand & Gewinn-Arme (`src/renderer/practiceRoomRenderer.ts`, `src/renderer/toolHandRenderer.ts`, `src/renderer/victoryRenderer.ts`)**:
  - Abgerundete, metallisch 3-Ton-schattierte Lampenköpfe mit Spiegelglanz-Streifen, weichem Doppel-Lichtkegel und geschwungenen Gelenkarmen.
  - Weich fallendes Lätzchen mit Stoff-Falten, Kontaktschatten und plastischen Knöpfen/Klemmen.
  - Abgerundete, plastisch schattierte Zahnarzt-Handschuh-Hand + 3-Ton-schattierte Werkzeuge und weiche Jubel-Arme.
- **Architektur- & Farbton-Tests (`tests/renderer/celShading.test.ts`)**:
  - Schnelle algorithmische Unit-Tests für `computeCelTones` / Farb-Shift-Invarianten (Schatten immer dunkler, Glanzlicht immer heller, gültige 24-Bit-RGB-Grenzen) ohne fragile visuelle Screenshot-Tests.
