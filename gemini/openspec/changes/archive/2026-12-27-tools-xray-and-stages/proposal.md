# Proposal: Individuelle 24 Werkzeug-Animationen, Comic-Röntgenfenster & Behandlungs-Zwischenstufen (`tools-xray-and-stages`)

## Why
Bisher teilen sich mehrere der 24 Werkzeuge ähnliche Basisformen in der Hand und generische Effekt-Ringe im Einsatz, das Röntgengerät zeigt noch keinen echten Durchleuchtungs-Blick durch das Zahnfleisch, und mehrstufige Behandlungen (z. B. Loch bohren → füllen → dichten → trocknen oder Schaum → Bürste) zeigen ihre Zwischenschritte visuell kaum an. Für Kinder im Alter von 4–8 Jahren sind genau diese übertriebenen, sofort erkennbaren Comic-Werkzeuge, das „Zauber-Röntgenfenster“ und sichtbare Fortschritte nach jedem Schritt das Herzstück des Spielspaßes.

## What Changes
- **Headless Behandlungs-Zwischenstufen (`src/core/treatments.ts`)**:
  - Neue pure, deterministische Funktion `getTreatmentStageVisual(item)` leitet aus Befundtyp (`kind`), aktuellem Schritt (`currentStepIndex`), `extracted`, `numbed`, `xrayRevealed` und `stepProgress` eine präzise Zwischenstufen-Beschreibung (`drilledClean`, `hasFilling`, `hasSealant`, `hasGlue`, `hasFoam`, `hasBrushed`, `hasMouthwash`, `isExpanded`, `crookedAngleRad`) ab — 100 % headless testbar.
- **24 unverwechselbare 3-Ton-Werkzeug-Silhouetten & eigene Comic-Aktionseffekte (`src/renderer/toolHandRenderer.ts`)**:
  - Jedes der 24 Werkzeuge erhält eine klar unterscheidbare, kindgerecht übertriebene 3-Ton-Comic-Silhouette (echte Spritze mit Flüssigkeit & Kolbenhub, gebogene Pinzette/Zieher, Zahnseide-Bügel mit schwingendem Faden, gewölbter Zungenreiniger, gezackter Kratzer, farbige Tuben mit Düse für Mundcreme/Kleber/Füllung/Dichtung, Zahnkrone mit Zacken, Brücke, Spangen-Bracket, Ersatzzahn, Sabbersauger-Schlauch, Röntgen-Scanner-Rahmen).
  - Individuelle Arbeits-Animationen für alle Werkzeuggruppen: Spritzen-Tropfen & Kolben-Druck, fliegende Bart-Härchen beim Rasierer, wirbelnde Saug-Linien beim Sabbersauger, funkelnde Herzchen bei Mundcreme, schwingender Faden bei Zahnseide, glänzende Tropfen bei Kleber/Füllung/Dichtung, wegfliegende Krümel-Funken bei Kratzer/Zungenreiniger/Zieher, Zangen-Schnapp-Bewegung.
- **Echtes Comic-Röntgenfenster (`src/renderer/toolHandRenderer.ts` & `src/renderer/treatmentRenderer.ts`)**:
  - Sobald das Röntgengerät (`xray`) aktiv ist, zeigt ein dunkler Leucht-Scannerrahmen an der Handposition eine stilisierte Durchleuchtung der darunterliegenden Zähne inkl. Zahnwurzeln im Zahnfleisch und pulsierend leuchtender roter Wurzelentzündung.
- **Sichtbare Zwischenstufen & echt schräger Zahn (`src/renderer/treatmentRenderer.ts`)**:
  - `crooked-tooth` wird vor dem Weiten echt schief gedreht dargestellt und richtet sich nach dem `expander`-Schritt gerade auf.
  - Sichtbare Zwischenstufen für `cavity` (gebohrt → gefüllt → versiegelt), `chocolate-stain`/`coated-tongue` (Schaumblasen nach `foam-paste`), `broken-tooth`/`rotten-tooth`/`missing-gap` (glänzender Kleber-Klecks nach `glue`), `periodontitis` (gespülte grüne Glanzblasen nach `mouthwash`) und `numbed` (frostiger Betäubungs-Sternchenring).
- **Deterministische Unit-Tests (`tests/core/treatmentStages.test.ts`)**:
  - Prüft alle Zwischenstufen-Übergänge von `getTreatmentStageVisual`, `crookedAngleRad` (schief → gerade nach `expander`) und `xray`-Sichtbarkeit über alle 15 Befundtypen hinweg.
