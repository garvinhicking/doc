# sound Specification

## Purpose

Geräusche und Musik machen jede Handlung hörbar, ohne zu nerven.

## Requirements

### Requirement: Werkzeuggeräusche
Jedes Werkzeug MUST beim Benutzen ein eigenes Geräusch machen, das sich messbar von allen anderen unterscheidet. Trifft es sein Ziel, SHALL es kräftiger klingen.

#### Scenario: Unterscheidbar
- **WHEN** die Geräusche aller 24 Werkzeuge gemessen werden
- **THEN** ist jedes hörbar, keines übersteuert und keine zwei klingen gleich

### Requirement: Musik
Beim Behandeln SHALL leise Musik laufen, beim Fest schnellere. Läuft ein Werkzeug, MUST die Musik leiser werden. Musik MUST leiser sein als die Werkzeuge.

#### Scenario: Fest
- **WHEN** das Fest beginnt
- **THEN** verstummt die alte Musik sofort und nach dem Tusch folgt Tanzmusik

#### Scenario: Werkzeug läuft
- **WHEN** ein Werkzeug benutzt wird
- **THEN** tritt die Musik zurück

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
