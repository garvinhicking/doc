# rich-comic-audio Specification

## Purpose

Spezifiziert die mehrschichtige prozedurale Web-Audio-Synthese (`roar`, `purr`, `bubble`, `giggle`, `fanfare`) für Spezialfiguren, alle 7 Sprechkommandos, Wasser-/Saug-Werkzeuge und die Gewinn-Fanfare.

## Requirements

### Requirement: Mehrschichtige prozedurale Comic-Audio-Rezepte
`src/core/audioCues.ts` SHALL differenzierte mehrschichtige `SoundRecipe`-Typen (`roar`, `purr`, `bubble`, `giggle`, `fanfare` zusätzlich zu `tone`, `noise`, `arpeggio`, `buzz`) für Spezialfiguren, alle 7 Sprechblasen-Kommandos, Wasser-/Saug-Werkzeuge und die Gewinn-Fanfare deterministisch bereitstellen.

#### Scenario: Spezialfiguren, Sprechkommandos und Fanfare erhalten maßgeschneiderte Rezept-Typen
- **WHEN** `resolveAudioCue` für `special:lion-roar`, `special:cat-purr`, `tool:suction`, `speech:tongue-out`, `speech:open-mouth` und `victory:fanfare` aufgerufen wird
- **THEN** liefert es die jeweils passenden mehrschichtigen Rezept-Typen (`roar`, `purr`, `bubble`, `giggle`, `fanfare`) mit gültigen Frequenzen (`>= 30 Hz`), positiver Dauer (`durationSec > 0`) und sicherer Lautstärke (`0 < volume <= 1`)
