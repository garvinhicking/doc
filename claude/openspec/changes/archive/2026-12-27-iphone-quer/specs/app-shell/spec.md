# Spec Delta

## MODIFIED Requirements

### Requirement: Bildschirmfüllende Skalierung
Die Szene MUST bei Seitenverhältnissen von 4:3 bis 26:10 ohne Verzerrung und ohne leere Ränder die sichtbare Fläche füllen. Bedienelemente MUST vollständig sichtbar bleiben und Abstand zu Aussparungen und zum Streifen für Systemgesten halten. Das Bild MUST darunter weiterlaufen, und die Seite ohne Aussparung SHALL genutzt werden.

#### Scenario: Verschiedene Querformate
- **WHEN** die Anwendung in einem Querformat zwischen 4:3 und 26:10 läuft
- **THEN** füllt die Szene das Fenster und der Kernbereich ist vollständig sichtbar

#### Scenario: Größenänderung
- **WHEN** sich die Fenstergröße ändert
- **THEN** passt sich die Szene ohne Neustart an

#### Scenario: Verspätete Größe nach dem Drehen
- **WHEN** der Browser nach dem Drehen zuerst eine falsche Höhe meldet und sie ohne Ereignis berichtigt
- **THEN** ist kurz darauf trotzdem die ganze Szene sichtbar

#### Scenario: Systemgesten
- **WHEN** das Gerät am unteren Rand einen Streifen für Gesten meldet
- **THEN** liegen alle Werkzeuge darüber und das Tablett ist bis zum Rand gezeichnet

#### Scenario: Aussparung links
- **WHEN** ein iPhone mit der Aussparung nach links liegt
- **THEN** reichen die Bedienelemente rechts bis kurz vor den Rand
