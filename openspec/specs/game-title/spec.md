# game-title Specification

## Purpose

Beschreibt den Namen des Spiels und seinen Schriftzug auf dem Startbild.

## Requirements

### Requirement: Name
Das Spiel MUST „Doktor Sloppy“ heißen: auf dem Startbild, im Fenstertitel und auf dem Home-Bildschirm. Jeder Buchstabe auf dem Startbild MUST bunt sein. Vorlesehilfen MUST den Namen als Text bekommen.

#### Scenario: Umbenannt
- **WHEN** jemand mit altem Spielstand das Spiel öffnet
- **THEN** heißt es „Doktor Sloppy“, und Sammelheft und Album sind noch da

### Requirement: Wechselnder Schriftzug
Bei jedem Start MUST „Sloppy“ mit anderen Motiven der Arztarten geschmückt sein: Zähne, Haare, Darmschlingen, Verband, Schnodder, Pickel, Brille, Kussmund oder Hirnwindungen. Das Wort MUST lesbar bleiben.

#### Scenario: Neuer Start
- **WHEN** das Spiel neu geöffnet wird
- **THEN** sieht „Sloppy“ anders aus als beim letzten Mal

#### Scenario: Facharzt gewählt
- **WHEN** „Augen-Werkstatt“ gewählt wird
- **THEN** trägt der Schriftzug eine Brille

### Requirement: Bild der App
Auf dem Home-Bildschirm und im Browser-Tab MUST das „S“ aus dem Schriftzug mit Gesicht und Arztmütze zu sehen sein. Es MUST auch rund zugeschnitten vollständig sein.

#### Scenario: Auf dem Home-Bildschirm
- **WHEN** das Spiel auf den Home-Bildschirm gelegt wird
- **THEN** zeigt sein Bild das „S“ mit Arztmütze
