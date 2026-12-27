# session-and-gallery Specification

## Purpose

Definiert die 1- oder 2-Spieler-Sessionverwaltung inkl. Namenseingabe, Eltern-Schalter für Erwachsenen-Extras, alternierendem Spielerwechsel und der jederzeit öffenbaren Praxis-Wand (Polaroid-Galerie mit Spieler-Farbmarkierung).

## Requirements

### Requirement: 1- oder 2-Spieler-Startmenü mit Namenseingabe und Eltern-Toggle
Das System SHALL zu Spielbeginn abfragen, ob 1 oder 2 Personen spielen, bei 2 Personen individuelle Spielernamen erfassen (mit Fallback-Namen bei leerer Eingabe) und optional das Aktivieren/Deaktivieren von Erwachsenen-Extras (`allowAdultExtras`, Standard `true`) ermöglichen.

#### Scenario: Start einer 1-Spieler-Praxis
- **WHEN** eine Session mit `playerCount: 1` gestartet wird
- **THEN** erzeugt `SessionManager` genau einen Spieler mit Standard-Profil, setzt `allowAdultExtras` standardmäßig auf `true` und wechselt direkt in die Phase `playing`

#### Scenario: Start einer 2-Spieler-Praxis mit Namensbereinigung
- **WHEN** eine Session mit `playerCount: 2` und den Eingaben `["  Mia  ", "   "]` gestartet wird
- **THEN** legt `SessionManager` zwei Spieler mit unterschiedlichen Farben und den Namen `"Mia"` sowie Fallback `"Zahnarzt 2"` an und wechselt zunächst in die Phase `handoff` für Spieler 1

#### Scenario: Eltern-Toggle deaktiviert Erwachsenen-Extras
- **WHEN** eine Session mit `allowAdultExtras: false` gestartet wird
- **THEN** meldet die Session-Konfiguration `allowAdultExtras === false`, sodass nachfolgende Patienten-Generatoren keine Erwachsenen-Extras (z. B. Zigarette/Pfeife) erzeugen

### Requirement: Alternierender Spielerwechsel nach jeder geheilten Figur
Bei 2 Spielern MUST das System nach jeder abgeschlossenen Patientenbehandlung automatisch zum jeweils anderen Spieler wechseln und dessen Namen in der Phase `handoff` anzeigen.

#### Scenario: Abwechselnde Züge im 2-Spieler-Modus
- **WHEN** im 2-Spieler-Modus Spieler 1 eine Figur heilt und `advanceToNextPatient()` ausgelöst wird
- **THEN** wird Spieler 2 aktiver Spieler, die Engine emittiert `session:turnChanged` und wechselt in `handoff`, und nach Heilung der zweiten Figur wechselt der Zug wieder zurück zu Spieler 1

### Requirement: Praxis-Wand (Polaroid-Galerie) mit Spieler-Farbmarkierung
Jeder geheilte Patient SHALL während der laufenden Spielrunde als Polaroid-Eintrag auf der Praxis-Wand gespeichert werden und im 2-Spieler-Modus eindeutig mit Namen und Farbe des heilenden Spielers markiert sein; die Praxis-Wand MUST jederzeit geöffnet und ohne Verlust des Spielfortschritts wieder geschlossen werden können.

#### Scenario: Aufzeichnung und Farbmarkierung auf der Praxis-Wand
- **WHEN** Spieler 1 und danach Spieler 2 jeweils einen Patienten heilen
- **THEN** enthält die Praxis-Wand zwei Polaroids in chronologischer Reihenfolge mit den jeweiligen Spieler-IDs, Namen, unterschiedlichen Spielerfarben, eindeutigen Neigungswinkeln (`tiltDeg`) und aktualisierten `healedCount`-Zählern

#### Scenario: Praxis-Wand jederzeit öffnen und schließen
- **WHEN** die Praxis-Wand während `playing` geöffnet und danach geschlossen wird
- **THEN** bleiben aktiver Spieler, laufender Patienten-Index und alle Polaroids unverändert erhalten und die Engine kehrt in `playing` zurück
