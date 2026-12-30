# Spec Delta

## MODIFIED Requirements

### Requirement: Eigene Klänge
Alle Klänge MUST im Programm erzeugt werden. Ausnahmen sind die Vorlesestimme des Geräts und die eigenen Aufnahmen für Hauptmenü und Fest. Im Hintergrund MUST das Spiel schweigen.

#### Scenario: Anderer Tab
- **WHEN** das Spiel in den Hintergrund gerät
- **THEN** verstummen Klang und Stimme

## ADDED Requirements

### Requirement: Aufnahmen
Aufnahmen MUST in jeder Tonstufe außer stumm zu hören sein. Solange eine läuft, SHALL das Vorlesen warten und die Musik leiser sein. Kann eine Aufnahme nicht geladen werden, MUST das Spiel ohne sie weiterlaufen. Zweimal hintereinander SHALL nicht dieselbe kommen.

#### Scenario: Stumm
- **WHEN** der Ton aus ist
- **THEN** erklingt keine Aufnahme, auch nicht nachträglich

#### Scenario: Kein Netz
- **WHEN** das gespeicherte Spiel ohne Internet läuft
- **THEN** sind die Aufnahmen trotzdem da
