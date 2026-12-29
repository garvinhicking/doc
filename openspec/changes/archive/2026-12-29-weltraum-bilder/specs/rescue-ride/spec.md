# Spec Delta

## MODIFIED Requirements

### Requirement: Hindernisse aus Ordnern
Jeder Ordner in `plugins/space` mit genau einer SVG-Datei und einer `meta.json` MUST beim Kompilieren als Hindernis der Weltraumfahrt eingebaut werden, ohne Änderung am Code. SVGs mit Filtern, Text oder eigener Animation MUST so aussehen wie im Browser. Skripte und fremde Adressen MUST NOT erlaubt sein. Fehler MUST den Build mit einer Meldung abbrechen, die Ordner und Ursache nennt.

#### Scenario: Neuer Ordner
- **WHEN** ein gültiger Ordner dazukommt
- **THEN** kommt das Hindernis in der Weltraumfahrt vor

#### Scenario: Animiertes Bild
- **WHEN** eine SVG eine eigene CSS-Animation hat
- **THEN** läuft deren erste Sekunde im Spiel vor und zurück, außer bei „Weniger wackeln“

#### Scenario: Bild noch nicht fertig
- **WHEN** ein Hindernis kommt, dessen Bild noch nicht gezeichnet ist
- **THEN** steht ein Felsbrocken an seiner Stelle

#### Scenario: Fehler in der Datei
- **WHEN** der Name in `meta.json` fehlt oder das Bild ein Skript enthält
- **THEN** bricht der Build ab und sagt, in welchem Ordner was fehlt
