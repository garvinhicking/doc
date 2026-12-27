# special-patients-and-obstacles Specification

## Purpose

Definiert alle 11 Comic-Spaßfiguren inklusive ihrer charakteristischen Spezialeffekte (Löwen-Brüllen, Hunde-Hecheln, Katzen-Schnurren, Faultier-Zeitlupe, Erdmännchen-Scannen, Piraten-Goldzahn, Vampir-Eckzahn, Yeti-Eiszapfen usw.) sowie alle 9 Mund-Hindernisse unter strikter Beachtung des Eltern-Toggles.

## Requirements

### Requirement: Alle 11 Spaßfiguren mit unverwechselbaren Spezialeffekten
Das System SHALL alle 11 Spaßfiguren (`superhero`, `rabbit`, `lion`, `dog`, `cat`, `yeti`, `dinosaur`, `sloth`, `meerkat`, `pirate`, `vampire`) deterministisch generieren können und deren spezifische Gameplay- und Animations-Effekte ausführen.

#### Scenario: Vollständigkeit aller 11 Spaßfiguren und ihrer Spezial-Metadaten
- **WHEN** jede der 11 Spaßfiguren über `generateSpecialPatient(prng, species, patientNumber)` erzeugt wird
- **THEN** besitzt der Hase `buck-teeth` + `carrot-piece`, der Löwe `roarsOnOpenMouth`, der Hund `pantsFrequently`, die Katze `purrsOnReassure` + `fishbone`, der Yeti `hasIcicles`, der Dinosaurier `extra-pointy` + `dino-bone`, das Faultier `animationTimeScale < 0.4` + `drowsyDozeEnabled`, das Erdmännchen `nervousEyeScan`, der Pirat `wantsGoldTooth`, der Vampir `brokenVampireFangSlot !== null` und der Superheld die Masken-Spezies `'superhero'`

#### Scenario: Löwenbrüllen lässt alle 3 Lampen wackeln und Katze schnurrt bei Beruhigung
- **WHEN** bei einem aktiven Löwen `'open-mouth'` ausgelöst wird und bei einer aktiven Katze `'reassure'` ausgelöst wird
- **THEN** steigt `wobble > 0.8` bei allen 3 Praxis-Lampen und es wird `'special:lion-roar'` emittiert; bei der Katze wird `'special:cat-purr'` emittiert und die Emotion wechselt auf `'happy'`

#### Scenario: Faultier-Zeitlupe & Einnicken sowie Erdmännchen-Blickwechsel
- **WHEN** ein Faultier bzw. ein Erdmännchen über mehrere Sekunden simuliert wird (`tick`)
- **THEN** steigt beim Faultier `drowsiness` an und ein `'open-mouth'`-Befehl weckt es wieder auf (`drowsiness === 0`), während beim Erdmännchen `eyeLookX` aktiv zwischen links (`< 0`) und rechts (`> 0`) wechselt

### Requirement: Mund-Hindernisse inklusive Eltern-Toggle-Respektierung
Das System SHALL zufällige Mund-Hindernisse (`cigarette`, `bubble-pipe`, `long-beard`, `bubblegum`, `giant-lollipop`, `party-horn`, `endless-spaghetti`, `cotton-candy-beard`, `marshmallow`) generieren und per Drag/Tap (bzw. Rasierer bei `long-beard`) entfernbar machen. Erwachsenen-Extras (`cigarette`, `bubble-pipe`) MUST niemals erzeugt werden, wenn `allowAdultExtras === false` oder der Patient ein Kind ist.

#### Scenario: Eltern-Toggle unterdrückt Erwachsenen-Extras zuverlässig
- **WHEN** 60 erwachsene Patienten mit `allowAdultExtras: false` generiert werden
- **THEN** enthält kein einziger Patient das Hindernis `'cigarette'` oder `'bubble-pipe'`, während mit `allowAdultExtras: true` beide Erwachsenen-Extras im Pool vorkommen

#### Scenario: Entfernen eines Mund-Hindernisses gibt den Mund frei
- **WHEN** ein Patient ein aktives Mund-Hindernis (`giant-lollipop` oder `party-horn`) hat und der Spieler es wegzieht bzw. antippt
- **THEN** wird das Hindernis als entfernt markiert (`removed === true`), ein passender Audio-Cue (`obstacle:removed:<kind>`) wird emittiert und der Mund ist frei für die Behandlung
