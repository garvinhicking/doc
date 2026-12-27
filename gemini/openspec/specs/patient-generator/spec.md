# patient-generator Specification

## Purpose

Definiert den deterministischen Comic-Patientengenerator für die 4 Grundfiguren (Junge, Mädchen, Mann, Frau) über alle 12 Zufallsmerkmale, das 16-Zähne-Layout innerhalb der Mundhöhle sowie die Headless-Mimik- und Emotions-Engine.

## Requirements

### Requirement: Zufällige Generierung von 4 Grundfiguren mit allen 12 Merkmals-Dimensionen
Das System SHALL deterministisch über Seeded-PRNG menschliche Patienten aus den 4 Grundtypen (`boy`, `girl`, `man`, `woman`) mit zufälligen Ausprägungen in allen 12 Merkmalen (Frisur, Hautfarbe, Schminke, Augenfarbe, Augenform, Augenbrauenform, Augenbrauenfarbe, Ohrringe, Bart, Kette, Piercing, Zahnformen) sowie einfarbigem Studio-Hintergrund erzeugen.

#### Scenario: Generierung aller 4 Grundtypen und Merkmalsvielfalt
- **WHEN** `generateHumanPatient(prng)` über 40 verschiedene Seeds aufgerufen wird
- **THEN** erscheinen alle 4 Grundtypen (`boy`, `girl`, `man`, `woman`), jedes erzeugte Profil besitzt gültige Werte für alle 12 Merkmals-Dimensionen, Kinder (`boy`/`girl`) erhalten keinen Bart, und ein 16-Zähne-Layout (`8` oben, `8` unten) ist vollständig befüllt

#### Scenario: Deterministische Reproduzierbarkeit
- **WHEN** `generateHumanPatient(createPrng(1234))` zweimal aufgerufen wird
- **THEN** sind beide erzeugten Patienten-Profile bit-identisch inklusive Name, Hintergrundfarbe, aller 12 Merkmale und Zahnpositionen

### Requirement: Lebendige Gesichtsanimationen und Emotionszustände
Die Headless-Mimik-Engine SHALL leichtes Kopf-Wippen, periodisches Augenblinzeln, Emotionswechsel (`neutral`, `happy`, `nervous`, `scared`, `relieved`, `tickled`, `angry`, `sad`) sowie abgeleitete Effekte (Angstperlen, aufgerissene Augen, Tränen, Kitzel-Wackeln, Sabber) deterministisch über `tick(dtMs)` fortschreiben.

#### Scenario: Automatisches Augenblinzeln und Emotions-Reaktion
- **WHEN** `PatientState.tick(dtMs)` über 6 Sekunden simuliert wird und anschließend `setEmotion('scared', 2000)` sowie `setEmotion('relieved', 2000)` aufgerufen werden
- **THEN** durchläuft `blinkProgress` mindestens einen vollständigen Blinzelzyklus (`> 0` und zurück zu `0`), bei `'scared'` steigen Angstperlen und aufgerissene Augen an, und bei `'relieved'` verschwinden Angstperlen und die Stimmung entspannt sich

#### Scenario: Kopplung von Sprechblasen-Befehlen an Patienten-Mimik
- **WHEN** in `GameEngine` das Kommando `'reassure'` („Alles gut!“) ausgelöst wird
- **THEN** wechselt die Mimik des aktiven Patienten auf `'relieved'` bzw. `'happy'` und senkt die Angstperlen-Intensität
