# sound Specification

## Purpose

Geräusche und Musik machen jede Handlung hörbar, ohne zu nerven.

## Requirements

### Requirement: Werkzeuggeräusche
Jedes Werkzeug MUST beim Benutzen ein eigenes Geräusch machen, das sich messbar von allen anderen unterscheidet. Trifft es sein Ziel, SHALL es kräftiger klingen.

#### Scenario: Unterscheidbar
- **WHEN** die Geräusche aller 25 Werkzeuge gemessen werden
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
Die Optionen MUST die Tonstufen alles, ohne Vorlesen, ohne Musik und stumm mit Bild anbieten und die Wahl merken. „Ohne Musik“ liest auch nicht vor. Ohne Vorlesestimme MUST die Stufe ohne Vorlesen entfallen.

#### Scenario: Durchschalten
- **WHEN** die Optionen auf einem Gerät mit Vorlesestimme geöffnet werden
- **THEN** sind alle vier Stufen wählbar und gelten sofort

#### Scenario: Ohne Musik
- **WHEN** die Stufe ohne Musik gewählt ist
- **THEN** sind Geräusche zu hören, aber weder Musik noch Vorlesen

### Requirement: Eigene Klänge
Alle Klänge MUST im Programm erzeugt werden. Ausnahmen sind die Vorlesestimme des Geräts und die eigenen Aufnahmen für Hauptmenü und Fest. Im Hintergrund MUST das Spiel schweigen.

#### Scenario: Anderer Tab
- **WHEN** das Spiel in den Hintergrund gerät
- **THEN** verstummen Klang und Stimme

### Requirement: Aufnahmen
Aufnahmen MUST in jeder Tonstufe außer stumm zu hören sein. Solange eine läuft, SHALL das Vorlesen warten und die Musik leiser sein. Kann eine Aufnahme nicht geladen werden, MUST das Spiel ohne sie weiterlaufen. Zweimal hintereinander SHALL nicht dieselbe kommen.

#### Scenario: Stumm
- **WHEN** der Ton aus ist
- **THEN** erklingt keine Aufnahme, auch nicht nachträglich

#### Scenario: Kein Netz
- **WHEN** das gespeicherte Spiel ohne Internet läuft
- **THEN** sind die Aufnahmen trotzdem da
