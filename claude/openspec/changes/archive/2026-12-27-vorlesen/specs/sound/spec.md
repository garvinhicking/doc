# Spec Delta

## MODIFIED Requirements

### Requirement: Tonstufen
Der Tonknopf MUST zwischen allem, ohne Vorlesen, ohne Musik und stumm wechseln und die Stufe als Bild zeigen. „Ohne Musik“ liest auch nicht vor. Ohne Vorlesestimme MUST die Stufe ohne Vorlesen entfallen.

#### Scenario: Durchschalten
- **WHEN** der Tonknopf mit Vorlesestimme viermal angetippt wird
- **THEN** folgen ohne Vorlesen, ohne Musik, stumm und wieder alles

#### Scenario: Ohne Musik
- **WHEN** die Stufe ohne Musik gewählt ist
- **THEN** sind Geräusche zu hören, aber weder Musik noch Vorlesen

### Requirement: Eigene Klänge
Alle Klänge MUST im Programm erzeugt werden, einzige Ausnahme ist die Vorlesestimme des Geräts. Im Hintergrund MUST das Spiel schweigen.

#### Scenario: Anderer Tab
- **WHEN** das Spiel in den Hintergrund gerät
- **THEN** verstummen Klang und Stimme
