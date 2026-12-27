# Design: Mehrschichtige Comic-Audio-Synthese & Charakter-Stimmen (`rich-comic-audio`)

## Headless Sound-Rezepte (`src/core/audioCues.ts`)
- `SoundRecipeKind = 'tone' | 'noise' | 'arpeggio' | 'buzz' | 'roar' | 'purr' | 'bubble' | 'giggle' | 'fanfare'`
- Optionale typisierte Parameter in `SoundRecipe`:
  - `readonly lfoHz?: number;` (für AM-Schnurren oder schnelle Bohrer-Modulation)
  - `readonly harmonicRatio?: number;` (z. B. `0.5` für Sub-Oktave beim Löwen oder `2.0` für Turbinen-Oberton)
  - `readonly noiseMix?: number;` (`0..1` Anteil gefiltertes Rauschen z. B. beim Brüllen oder Blubbern)
- Alle 7 `speech:*`-Kommandos erhalten spezifische Einträge in `SPECIAL_AND_EVENT_RECIPES`, sodass „Aaah machen“, „Zunge raus“, „Schlucken“, „Alles ist gut“ usw. klar unterschiedlich und witzig klingen.

## Synthesizer-Layering (`src/audio/soundEngine.ts`)
- `playRoar`: Tiefer Sawtooth-Sweep + Sub-Oktave (`harmonicRatio = 0.5`) + tiefpass-/bandpass-gefilterter Atem-Rausch-Schub.
- `playPurr`: Weicher Dreieck-Grundton (`82..98 Hz`), dessen Gain durch einen `22 Hz`-LFO sanft moduliert wird (authentisches Schnurr-Ratteln!).
- `playBubble`: Sequenz kurzer, schnell nach oben zwitschernder Sinus-Blasen (`notesHz`) plus optionaler kurzer Wasser-Rausch-Spritzer.
- `playGiggle`: Zweistimmige kurze, fröhlich hüpfende Comic-Silben (oder warmer offener Vokal-Doppelklang für `Aaah!`).
- `playFanfare`: Melodie-Arpeggio + zweite harmonische Begleitstimme (`1.5×` Quinte bzw. Oktave) + glitzerndes Abschluss-Chime.
- Alle Oszillatoren/Buffer werden deterministisch gestoppt (`osc.stop(...)`), damit auch bei langen Sessions keine AudioNodes leaken.
