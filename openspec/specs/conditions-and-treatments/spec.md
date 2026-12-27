# conditions-and-treatments Specification

## Purpose

Definiert den Katalog aller 24 Werkzeuge in 4 Tabletts à 6 Werkzeuge, alle 15 Zahn-, Lippen- und Zungen-Befunde mit ihren kindgerechten Behandlungsketten, Prozent-Fortschrittsanzeige, Rest-Zähler, Fragezeichen-Hilfe und automatischer Gewinn-/Polaroid-Auslösung.

## Requirements

### Requirement: Vollständige Abdeckung aller 15 Zahn-/Mund-Befunde und aller 24 Werkzeuge
Das System SHALL alle 11 geforderten Befunde (`rotten-tooth`, `broken-tooth`, `cavity`, `food-debris`, `loose-tooth`, `periodontitis`, `crooked-tooth`, `dry-lips`, `chapped-lips`, `coated-tongue`, `root-inflammation`) sowie 4 Erweiterungen (`tartar-buildup`, `chocolate-stain`, `missing-gap`, `icicles`) mit eindeutigen, kindgerechten Behandlungsketten modellieren, sodass jedes der 24 Werkzeuge eine klare spielerische Aufgabe besitzt und exakt in 4 Tabletts à 6 Werkzeuge strukturiert ist.

#### Scenario: Alle 24 Werkzeuge in 4 Tabletts und alle 15 Befund-Ketten auflösbar
- **WHEN** für jeden der 15 Befunde ein Fixture erzeugt und nacheinander mit den Schritten seiner Behandlungskette behandelt wird
- **THEN** erreicht jeder Befund deterministisch `cured === true`, alle 24 Werkzeuge sind eindeutig auf 4 Tabletts à 6 Werkzeuge verteilt und jedes Behandlungs-Werkzeug wird von mindestens einer Kette oder Pflegeaktion genutzt

#### Scenario: Spezialfiguren erhalten ihre charakteristischen Befunde
- **WHEN** Behandlungspläne für Hase, Katze, Dinosaurier, Yeti, Pirat und Vampir generiert werden
- **THEN** erhält der Hase `food-debris` mit `'carrot-piece'`, die Katze `'fishbone'`, der Dinosaurier `'dino-bone'`, der Yeti `'icicles'`, der Pirat einen Zahn-Befund mit Goldzahn-Ziel (`'gold-tooth'`) und der Vampir `'broken-tooth'` am `brokenVampireFangSlot`

### Requirement: Fortschritts-Prozentanzeige, Rest-Zähler, Patienten-Freude und Behandlungsziel
Das System SHALL bei Dauer-Aktionen (z. B. Spritzen, Bohren, Bürsten, Kratzen, Trocknen, Reinigen) einen kontinuierlichen Prozent-Fortschritt (`0..100%`) führen, bei jeder abgeschlossenen Zahn-Aktion den Patienten freuen lassen (`happy`), die verbleibende Befund-Anzahl (`remainingCount`) anzeigen und beim Erreichen von `remainingCount === 0` automatisch in die Gewinnphase (`victory`) wechseln und ein Polaroid für die Praxis-Wand anlegen.

#### Scenario: Vollständiger Behandlungsdurchlauf bis zur Gewinnphase
- **WHEN** alle Befunde eines Patienten Schritt für Schritt korrekt behandelt werden
- **THEN** steigt bei Dauer-Schritten `stepProgress` schrittweise von `0` auf `1`, nach jeder abgeschlossenen Aktion wechselt die Mimik auf `'happy'`, `remainingCount` sinkt bis `0`, die Engine wechselt automatisch in `'victory'` und fügt ein Polaroid zur Praxis-Wand hinzu

### Requirement: Fragezeichen-Hilfe-Button (`?`)
Das System SHALL auf Anforderung (`requestHint()`) das nächste zu behandelnde Element sowie das exakt nächste benötigte Werkzeug (inkl. Tablett-Index) hervorheben.

#### Scenario: Fragezeichen-Hilfe benennt konkretes Ziel und Werkzeug
- **WHEN** mindestens ein Befund noch offen ist und `requestHint()` aufgerufen wird
- **THEN** liefert der Hint exakt die `itemId`, die Ziel-Koordinate `anchor`, die nächste benötigte `requiredToolId` und den zugehörigen `requiredTrayIndex` (`0..3`)
