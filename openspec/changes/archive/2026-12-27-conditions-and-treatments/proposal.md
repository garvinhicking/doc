# Proposal: Zahn-Befunde, Behandlungsketten & Hilfe-System (`conditions-and-treatments`)

## Why
Sobald Lampen leuchten, auf den Mund justiert sind und der Patient „Aaah!“ macht, zeigt sich der eigentliche Zahnarzt-Level: zufällig generierte Zahn-, Lippen- und Zungen-Befunde, die in nachvollziehbaren, kindgerechten Schrittketten mit den 24 Zahnarzt-Werkzeugen behandelt werden. Fortschritts-Prozentanzeige, Rest-Zähler und ein Fragezeichen-Hilfe-Button machen das Spiel für 4–8-Jährige mühelos zugänglich.

## What Changes
- **Vollständiger Werkzeug-Katalog (`src/core/tools.ts`)**:
  - Alle 24 Werkzeuge typisiert mit deutschen Namen, Kategorie, Tablett-Zuordnung (`4` Tabletts à `6` Werkzeuge) und Interaktionstyp (Dauer-Aktion mit Prozentanzeige vs. gezielter Klick/Drag).
- **Alle 15 Zahn-/Mund-Befunde & Level-Generator (`src/core/treatments.ts`)**:
  - Alle 11 geforderten Befunde (`rotten-tooth`, `broken-tooth`, `cavity`, `food-debris`, `loose-tooth`, `periodontitis`, `crooked-tooth`, `dry-lips`, `chapped-lips`, `coated-tongue`, `root-inflammation`) + 4 kreative Erweiterungen (`tartar-buildup`, `chocolate-stain`, `missing-gap`, `icicles` für Yeti).
  - Jeder Befund definiert seine klare Behandlungskette (1–4 Schritte), ob er eine Prozent-Daueraktion benötigt (`requiresProgress`, z. B. Spritzen, Bohren, Bürsten, Kratzen, Trocknen, Reinigen), und die exakte Welt-Zielzone (Zahn-Slot, Lippen oder Zunge).
  - Spezielle Patienten-Bindungen: Hase erhält Möhre (`food-debris`), Katze Fischgräte (`food-debris`), Dino Comic-Knochen (`food-debris`), Yeti `icicles`, Pirat `rotten-tooth`/`loose-tooth` mit Goldzahn-Resultat, Vampir `broken-tooth` am Eckzahn.
  - Sanfte Schwierigkeits-Skalierung (Stufe 1: 2–3 Befunde, bis Stufe 5: 5–6 Befunde).
  - **Prozent-Fortschritt**, **Rest-Zähler** (`remainingCount`), **Patienten-Freude** nach jedem abgeschlossenen Schritt (`setPatientEmotion('happy')`), automatische **Behandlungsziel-Erkennung** (`allCured` → Übergang in `'victory'` + Polaroid-Aufzeichnung!).
  - **Fragezeichen-Hilfe (`requestHint`)**: wählt das nächste offene Element, lässt Zielzahn/-bereich blinken und markiert exakt das benötigte nächste Werkzeug (inkl. passendem Tablett).
- **Renderer-Visualisierung (`src/renderer/treatmentRenderer.ts`)**:
  - Zeichnet alle 15 Befunde direkt auf den Zähnen, Lippen und der Zunge im knallbunten 2D-Cel-Shading-Stil (Fäulnis, Risse, Löcher, Möhre/Fischgräte/Knochen/Spinat, wackelnde Zähne, rotes Zahnfleisch, schräger Zahn + Zahnspange, trockene/spröde Lippen, belegte Zunge, glühende Röntgen-Wurzel, Zahnstein, Schoko-Flecken, Krone, Brücke, funkelnder Goldzahn, blinkender Fragezeichen-Zielring und Comic-Prozent-Fortschrittsbalken!).
- **HUD-Erweiterung (`src/app/overlays.ts`)**:
  - Rest-Befund-Zähler („Noch X zu behandeln“) und großer gelber **`?`-Hilfe-Button** (`>= 64px`).
- **Unit- & Funktionaltests (`tests/core/treatments.test.ts`)**:
  - Verifiziert alle 15 Befunde, alle 24 Werkzeuge (keine toten Werkzeuge), korrekte & falsche Reihenfolgen, Prozent-Daueraktionen, Spezial-Patienten-Bindungen, Fragezeichen-Hilfe, Rest-Zähler und Gewinn-Auslösung.
