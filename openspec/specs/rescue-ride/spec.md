# rescue-ride Specification

## Purpose

Beschreibt die Fahrt, mit der ein Patient zum Unfallchirurgen gebracht wird.

## Requirements

### Requirement: Vor dem Besuch
Kommt jemand beim Unfallchirurgen an, MUST mit 50 % Wahrscheinlichkeit zuerst eine Rettungsfahrt mit Krankenwagen, Rettungsboot, Rettungshubschrauber, Rettungsschlitten oder Rettungsraumschiff kommen, außer bei einem Notfall. Eine gerade gespielte Fahrt MUST erst nach den anderen wiederkommen.

#### Scenario: Viele Besuche
- **WHEN** sehr viele Patienten ankommen
- **THEN** beginnt etwa die Hälfte der Besuche mit einer Fahrt

### Requirement: Strecke
Das Fahrzeug MUST von links nach rechts durch eine Landschaft fahren, deren Ebenen sich verschieden schnell bewegen. Ohne Treffer SHALL die Fahrt etwa eine Minute dauern. Ein Balken MUST den Fortschritt zeigen.

#### Scenario: Fehlerfrei
- **WHEN** niemand getroffen wird
- **THEN** ist das Ziel nach 58 bis 66 Sekunden erreicht

### Requirement: Drei Spuren
Das Fahrzeug MUST zwischen hinten, Mitte und vorn wechseln können, mit Finger und Tasten. Auf allen Spuren MUST Hindernisse kommen, nie auf allen dreien zugleich.

#### Scenario: Ausweichen
- **WHEN** ein Hindernis auf der eigenen Spur kommt
- **THEN** ist eine andere Spur rechtzeitig frei

#### Scenario: Stehen bleiben
- **WHEN** nie die Spur gewechselt wird
- **THEN** wird das Fahrzeug getroffen

### Requirement: Treffer
Ein Treffer MUST das Fahrzeug herumwirbeln und anhalten, danach MUST es langsam wieder anfahren. Jeder Treffer MUST es sichtbar mehr beschädigen. Kurz danach MUST NOT ein weiterer Treffer zählen.

#### Scenario: Zusammenstoß
- **WHEN** das Fahrzeug ein Hindernis trifft
- **THEN** steht es kurz, wird langsam schneller und hat eine Beule mehr

### Requirement: Engel
Beim vierten Treffer MUST das Fahrzeug zerfallen, der Patient herausfallen und als grinsender Engel aufsteigen. Dann MUST die Fahrt enden und jemand anderes behandelt werden. Es MUST NOT Blut oder Schmerz zu sehen sein.

#### Scenario: Vierter Treffer
- **WHEN** das Fahrzeug zum vierten Mal trifft
- **THEN** endet die Fahrt ohne Ankunft

### Requirement: Ankunft
Am Ziel MUST der Patient ins Krankenhaus rollen und „Aua! Aua!“ rufen. Danach MUST derselbe Patient behandelt werden.

#### Scenario: Am Ziel
- **WHEN** die Strecke geschafft ist
- **THEN** rollt der Patient hinein, und es gibt ein bis drei Sterne

### Requirement: Hindernisse
Jede Fahrt MUST mindestens elf verschiedene Hindernisse haben, im schrägen Comicstil und als eigene Entwürfe.

#### Scenario: Abwechslung
- **WHEN** eine Fahrt ohne Treffer zu Ende geht
- **THEN** kam keines ein zweites Mal, bevor alle anderen da waren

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
