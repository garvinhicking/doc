# performance Specification

## Purpose

Das Spiel läuft auch auf langsameren Tablets flüssig und hält lange Runden durch.

## Requirements

### Requirement: Flüssigkeit vor Schärfe
Erreicht das Gerät nicht 120 Bilder je Sekunde, SHALL das Spiel eine niedrigere Auflösung ausprobieren. Es MUST sie nur behalten, wenn die Bildrate dadurch deutlich steigt.

#### Scenario: Langsame Grafik
- **WHEN** eine niedrigere Auflösung deutlich mehr Bilder bringt
- **THEN** bleibt das Spiel dabei

#### Scenario: Bildschirm mit 60 Hz
- **WHEN** eine niedrigere Auflösung nichts bringt
- **THEN** kehrt das Spiel zur vollen Schärfe zurück und probiert nicht weiter

### Requirement: Ausdauer
Jeder Patient MUST allein mit den angezeigten Hinweisen heilbar sein, auch nach vielen Patienten.

#### Scenario: Lange Runde
- **WHEN** viele Patienten hintereinander nur nach Hinweis behandelt werden
- **THEN** wird jeder in höchstens 90 Sekunden Spielzeit geheilt

### Requirement: Wacher Bildschirm
Während des Spiels SHALL der Bildschirm nicht von selbst ausgehen, soweit das Gerät es erlaubt.

#### Scenario: Nicht unterstützt
- **WHEN** das Gerät das Wachhalten ablehnt
- **THEN** läuft das Spiel ohne Meldung weiter
