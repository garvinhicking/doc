# Spec Delta

## MODIFIED Requirements

### Requirement: Bildschirmfüllende Skalierung
Die Szene MUST bei Seitenverhältnissen von 4:3 bis 20:9 ohne Verzerrung und ohne leere Ränder die sichtbare Fläche füllen. Bedienelemente MUST vollständig sichtbar bleiben und Abstand zu Aussparungen des Bildschirms halten.

#### Scenario: Verschiedene Querformate
- **WHEN** die Anwendung in einem Querformat zwischen 4:3 und 20:9 läuft
- **THEN** füllt die Szene das Fenster und der Kernbereich ist vollständig sichtbar

#### Scenario: Größenänderung
- **WHEN** sich die Fenstergröße ändert
- **THEN** passt sich die Szene ohne Neustart an

#### Scenario: Verspätete Größe nach dem Drehen
- **WHEN** der Browser nach dem Drehen zuerst eine falsche Höhe meldet und sie ohne Ereignis berichtigt
- **THEN** ist kurz darauf trotzdem die ganze Szene sichtbar
