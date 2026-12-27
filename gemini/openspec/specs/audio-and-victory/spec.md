# audio-and-victory Specification

## Purpose

Definiert die prozedurale Web-Audio-Synthese (Sound-Rezepte für alle 24 Werkzeuge, Spezialfiguren, Hindernisse, Fehlbedienungen und die Siegesfanfare) sowie die deterministische Gewinnanimation mit fallendem Konfetti, herabfahrender Discokugel, funkelnden Zähnen und hochspringenden Jubel-Armen.

## Requirements

### Requirement: Passende prozedurale Geräusche für alle 24 Werkzeuge und Spielereignisse
Das System SHALL für jedes der 24 Werkzeuge sowie für alle Figuren-Spezialeffekte (Löwen-Brüllen, Katzen-Schnurren), Fehlbedienungen, Hindernisse (inkl. Party-Tröte), Schalter und die Siegesfanfare ein gültiges, unterscheidbares prozedurales Audio-Rezept bereitstellen und beim Benutzen der Werkzeuge entprellt auslösen.

#### Scenario: Vollständige Audio-Abdeckung aller 24 Werkzeuge und Kern-Cues
- **WHEN** `resolveAudioCue('tool:' + toolId)` für alle 24 Werkzeuge sowie für `'special:lion-roar'`, `'special:cat-purr'`, `'obstacle:removed:party-horn'`, `'prank:ouch'`, `'prank:clip'`, `'prank:splash'`, `'prank:shave'` und `'victory:fanfare'` aufgerufen wird
- **THEN** liefert jeder Aufruf ein gültiges `SoundRecipe` mit positiver Dauer (`durationSec > 0`) und gültiger Lautstärke (`0 < volume <= 1`)

#### Scenario: Werkzeug-Nutzung im Spiel emittiert passenden Werkzeug-Sound ohne 120Hz-Spam
- **WHEN** ein Werkzeug während der Behandlung mehrfach hintereinander angewendet wird
- **THEN** emittiert `GameEngine` ein passendes Werkzeug-Audio-Cue (`tool:<toolId>`) mit Cooldown-Entprellung

### Requirement: Gewinnanimation mit Konfetti, Discokugel, Zahn-Funkeln und hochspringenden Armen
Beim Erreichen des Behandlungsziels (`phase === 'victory'`) SHALL die Headless-Gewinnsimulation automatisch starten und fallendes Konfetti, eine herabschwebende rotierende Discokugel, funkelnde Zahn-Glitzersterne und hochspringende Jubel-Arme deterministisch über `tick(dtMs)` animieren.

#### Scenario: Start, Simulation und Reset der Gewinnanimation
- **WHEN** alle Befunde eines Patienten geheilt sind und `GameEngine` in `'victory'` wechselt und über `1000ms` getickt wird
- **THEN** ist `victory.active === true`, `discoBallDrop` und `armLift` steigen auf `1`, alle Konfetti-Partikel bewegen sich abwärts, `toothSparkles` funkeln und beim Wechsel zum nächsten Patienten wird die Gewinnanimation sauber zurückgesetzt (`active === false`)
