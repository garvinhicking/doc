# Proposal: 4 Werkzeug-Tabletts & Hand-Animationen (`tool-trays-and-animations`)

## Why
Am unteren Bildrand liegen alle 24 Zahnarzt-Werkzeuge übersichtlich auf 4 umschaltbaren Tabletts (je 6 Werkzeuge). Wenn ein Kind ein Werkzeug antippt, bleibt ein klar erkennbarer leerer Platz auf dem Tablett zurück (Antippen legt es zurück), und eine liebevoll gezeichnete Comic-Zahnarzt-Hand bewegt das Werkzeug mit 120Hz über Gesicht, Lippen und Zähne — inklusive übertriebener Comic-Detailanimationen beim Benutzen (rotierender Bohrer + Funken, sprühendes Wasser, schäumende Zahncreme, brummender Rasierer, Röntgen-Leuchtrahmen, heiße Föhn-Wellen usw.).

## What Changes
- **Headless Tablett- & Werkzeug-Hand-Steuerung (`src/core/toolTray.ts`)**:
  - Verwaltet das aktive Tablett (`activeTrayIndex: 0 | 1 | 2 | 3`), das aktuell gegriffene Werkzeug (`activeToolId: ToolId | null`), dessen leeren Original-Slot (`emptySlotToolId`), die Hand-Position (`handPosition: Vec2`), die Nutzungs-Animation (`usingIntensity: 0..1`, `actionPhaseRad`) und automatisches Tablett-Wechseln beim Fragezeichen-Hilfe-Button (`requestHint`).
  - Tap auf Werkzeug-Slot → Werkzeug wird aktiv; Tap auf leeren Slot desselben Werkzeugs → Werkzeug wird zurückgelegt (`activeToolId = null`); Tap auf anderes Werkzeug → wechselt flüssig das Werkzeug!
  - Direkte Kopplung an `GameEngine.handlePointerSamples`: Mit aktivem Werkzeug wirken sowohl **Taps** als auch **120Hz-Drag-Gesten** direkt auf Zähne, Lippen, Zunge und den langen Bart!
- **Comic-2D-Tablett-UI (`src/app/overlays.ts` & `src/styles/main.css`)**:
  - Metallisches Comic-Tablett am unteren Bildschirmrand mit 4 bunten Tablett-Tabs (`Pflege & Röntgen`, `Putzen & Zupfen`, `Bohren & Heilen`, `Ziehen & Spange`) und 6 großen Slots mit einzigartigen Comic-SVG-Icons für alle 24 Werkzeuge, sichtbarem leeren gestrichelten Ablege-Slot und blinkender `?`-Markierung.
- **Mitbewegte Comic-Zahnarzt-Hand & übertriebene Werkzeug-Animationen (`src/renderer/toolHandRenderer.ts`)**:
  - Rendert eine Comic-Handschuh-Hand auf `stage.layers.hand`, die weich dem Pointer folgt und jedes der 24 Werkzeuge individuell gezeichnet hält — plus übertriebene Comic-Aktionseffekte beim Benutzen (Bohrer-Rütteln & Funken, Wasserstrahl-Tropfen, Schaumblasen, grüne Röntgen-Scanlinie, Föhn-Hitzewellen, Spritzen-Stempel, Zangen-Schnappen, Rasierer-Vibrieren, Kleber-Glanz, Glitzer-Ersatzzahn).
- **Deterministische Unit- & Funktionaltests (`tests/core/toolTray.test.ts`)**:
  - Prüft Tablett-Wechsel, Aktivieren/Zurücklegen im leeren Slot, Werkzeugwechsel, automatische Tablett-Umschaltung bei `?`-Hilfe, 120Hz-Drag-Behandlung über `GameEngine` mit aktivem Werkzeug und Reset beim Patientenwechsel.
