# Proposal: Mehrschichtige Comic-Audio-Synthese & Charakter-Stimmen (`rich-comic-audio`)

## Why
Alle 24 Werkzeuge und Ereignisse haben bereits prozedurale Web-Audio-Sounds, nutzen bisher aber einfache Einzel-Oszillatoren oder einfaches Bandpass-Rauschen. Für echten Cartoon-Witz fehlen mehrschichtige Synthese-Rezepte: ein sattes Löwenbrüllen mit Rausch-Schicht, gemütliches Katzenschnurren mit Amplituden-Modulation, lustiges Blubbern bei Sabbersauger/Spülwasser/Schlucken, sprechende Comic-Vokal-/Kicher-Effekte bei „Aaah!“ und Kitzeln sowie eine mehrstimmige Sieges-Fanfare mit Konfetti-Glitzer.

## What Changes
- **Erweiterte Headless Audio-Rezepte (`src/core/audioCues.ts`)**:
  - Erweitert `SoundRecipe['kind']` um `'roar'`, `'purr'`, `'bubble'`, `'giggle'` und `'fanfare'` sowie optionale Parameter (`lfoHz`, `harmonicRatio`, `noiseMix`).
  - Eigene Rezepte für `speech:open-mouth` („Aaah!“-Vokal-Sweep), `speech:tongue-out` (Comic-Kichern), `speech:swallow` (Glucksen/Blubbern), `speech:reassure` (warmer Beruhigungs-Klang), `special:lion-roar` (`'roar'`), `special:cat-purr` (`'purr'`), `tool:suction`/`tool:mouthwash`/`prank:splash` (`'bubble'`), `tool:drill` (Zahnarzt-Turbinen-Surren) und `victory:fanfare` (`'fanfare'`).
- **Mehrschichtiger Web-Audio-Synthesizer (`src/audio/soundEngine.ts`)**:
  - Implementiert die 5 neuen Synthese-Routinen (`playRoar`, `playPurr`, `playBubble`, `playGiggle`, `playFanfare`) rein prozedural mit sauberem Envelope-Shaping, Sub-Oktaven, AM/FM-LFOs und Rausch-Layern ohne externe Audio-Dateien.
- **Deterministische Rezept-Tests (`tests/core/richAudio.test.ts`)**:
  - Prüft alle neuen Rezept-Typen, alle 7 `speech:*`-Kommandos, alle 24 Werkzeuge, Spezialfiguren und Fanfaren auf gültige Frequenzen, positive Dauern, sichere Lautstärken (`(0..1]`) und deterministische Zuordnung.
