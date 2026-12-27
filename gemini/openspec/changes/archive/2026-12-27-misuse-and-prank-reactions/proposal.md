# Proposal: Fehlbedienungen & Chaos-Reaktionen (`misuse-and-prank-reactions`)

## Why
Kinder testen in einem Comic-Zahnarztspiel begeistert aus, was passiert, wenn man Werkzeuge „falsch“ einsetzt: Bohrer ins Auge, Wasser mitten ins Gesicht, Zange an den Ohrring oder das Piercing, Rasierer an die Augenbrauen oder den Vollbart! Diese liebevollen, übertriebenen Comic-Reaktionen machen das Spiel erst richtig lebendig und witzig — ganz im Geist von *Day of the Tentacle* und *Sam & Max*.

## What Changes
- **Headless Gesichts-Zonen- & Fehlbedienungs-Engine (`src/core/misuse.ts`)**:
  - Präzise Gesichts-Hitboxen im `1920x1080`-Raum: linkes/rechtes Auge, linke/rechte Augenbraue, Haare/Stirn, Wangen/Schminke/Lippen, Bart-Bereich, Ohrringe, Kette und alle 3 Piercing-Positionen (`nose-ring`, `eyebrow-ring`, `lip-stud`).
  - **Gefährliche Werkzeuge ins Auge / falsche Gesichtszone** (`drill`, `syringe`, `pliers`, `scraper`, `debris-picker`, `expander` auf Augen): Patient dreht den Kopf weg (`headTurnX`), schließt Augen und Mund (`eyesClosed: true`, `mouthOpen: false`), wird deterministisch `angry`, `scared` oder `sad` und schüttelt kräftig den Kopf (`headShake: 1`).
  - **Wasser ins Gesicht spritzen** (`water-spray`, `mouthwash` außerhalb des offenen Mund-Ziels auf Gesicht/Haare/Schminke): Haare werden nass (`hairWetness = 1`, tropfen eine Weile), Augen & Mund schließen sich reflexartig, und Schminke + Lipgloss (`makeupIntegrity`) werden schrittweise abgetragen!
  - **Zange an Piercing oder Schmuck** (`pliers` / `debris-picker` an Ohrringen, Kette oder Piercing): clipst das jeweilige Accessoire ab (`earringsAttached = false`, `necklaceAttached = false`, `piercingAttached = false`) mit komischem *Snip-Ping!*-Cue.
  - **Rasierer an Bart und Augenbrauen** (`shaver` auf Bart-Zone oder linker/rechter Augenbraue): rasiert den Bart (`beardCoverage` → `0`) oder die getroffene Augenbraue (`leftEyebrowIntact = false` / `rightEyebrowIntact = false`) mit kitzelig-verdutzter Reaktion ab!
- **Integration in `GameEngine` (`src/core/engine.ts` & `src/core/events.ts`)**:
  - Wertet `evaluateToolMisuse(...)` aus, wenn ein Werkzeug keinen regulären Behandlungs-Schritt getroffen hat (bzw. bei gezieltem Clip/Rasier-Treffer auf Schmuck/Augenbrauen/Bart), mutiert Patienten-Erscheinung/Haltung/Mimik und emittiert `patient:misuse` + passende entprellte Audio-Cues.
- **Deterministische Unit- & Funktionaltests (`tests/core/misuse.test.ts`)**:
  - Prüft alle 4 Chaos-Kategorien (Bohrer ins Auge, Wasser auf Haare & Schminke/Lipgloss, Zange an Ohrringen/Kette/Piercing, Rasierer an Bart & linker/rechter Augenbraue) inkl. Kopfwegdrehen, Kopfschütteln, Augen/Mund-Schließen und Audio-Debounce.
