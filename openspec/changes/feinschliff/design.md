# Design

## Context

Gemessen im Browser ohne Grafikkarte: rund 1 ms Rechenzeit je Bild für Spiel und Szene, 14 MB Speicher nach 75 Patienten. 300 simulierte Patienten, alle geheilt, 26 bis 48 Sekunden bei perfektem Spiel. Unbekannt bleibt die Grafikleistung echter Tablets.

## Goals / Non-Goals

**Goals:** Das Spiel findet selbst heraus, was das Gerät schafft.

**Non-Goals:** Einstellungsmenü, Gerätelisten.

## Decisions

- **Ausprobieren statt raten:** Die Bildrate allein verrät nicht, ob der Bildschirm oder die Grafik bremst. Ein kurzer Versuch mit weniger Auflösung klärt es, meist noch hinter dem Startbild.
- **Feierabend lädt die Seite neu.** So bleibt garantiert nichts von der alten Runde übrig.

## Risks / Trade-offs

- [Der Versuch ist für etwa eine Sekunde etwas unschärfer] → höchstens drei Versuche.
