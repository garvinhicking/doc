# Krankenhaus

## Why

Acht Berufe auf dem Startbild sind viel auf einmal, vor allem für Kinder, die noch langsam lesen. Und wer einen Beruf wählt, bleibt darin. Im Krankenhaus kommt die Abwechslung von selbst.

## What Changes

- Das Startbild bietet zuerst nur zwei Möglichkeiten: „Krankenhaus“ und „Facharzt“
- **Krankenhaus:** ein größeres Wartezimmer mit fünf Leuten, die zu fünf verschiedenen Ärzten wollen. Man sieht es ihnen an, und unter jedem steht das Arztsymbol
- Nach jedem Besuch geht es zurück ins große Wartezimmer. Vier bleiben sitzen, eine Person kommt neu
- **Facharzt:** Die bisherige Leiste klappt auf. Wird „Krankenhaus“ gewählt, klappt sie wieder ein

## Capabilities

### New Capabilities

- `hospital`: Krankenhaus mit fünf Wartenden für verschiedene Ärzte

### Modified Capabilities

- `professions`: Wahl zwischen Krankenhaus und Facharzt vor der Leiste der Berufe
- `waiting-room`: Die Regeln mit drei Leuten gelten beim Facharzt

## Impact

Betroffen sind Startbild, Wartezimmer, der Übergang nach einem Besuch und die Kerne, die einen bestimmten ersten Patienten annehmen müssen. Neuer Eintrag im Gerätespeicher neben den Wartezimmern der Fachärzte.

Nicht enthalten: Frisör im Krankenhaus (kein Arzt, bleibt beim Facharzt), Blaulicht-Eilfälle und Umkippen im Krankenhaus, neue Behandlungen. Es entsteht kein Minispiel und keine Aktion mit eigenem Ziel, also kein Eintrag in „Alle Puzzles“.
