# lip-pump Specification

## Purpose

Beschreibt das Minispiel Schlauchboot-Lippen, bei dem man mutig pumpt und rechtzeitig aufhört.

## Requirements

### Requirement: Pumpen oder aufhören
Es SHALL fünf Runden geben. Jeder Hub MUST die Lippen größer und die Runde wertvoller machen. Aufhören MUST die Punkte sichern. Ein Hub zu viel MUST die Punkte dieser Runde kosten, gesicherte Punkte MUST bleiben.

#### Scenario: Gesichert
- **WHEN** nach drei Hüben aufgehört wird
- **THEN** zählen die Punkte dieser Runde

#### Scenario: Zu viel
- **WHEN** ein Hub über die Grenze geht
- **THEN** saust der Patient wie ein Ballon durchs Zimmer, landet weich, und die nächste Runde beginnt

### Requirement: Warnzeichen
Die Grenze MUST in jeder Runde eine andere sein. Mindestens einen Hub davor MUST sie sich sichtbar und ohne Ton ankündigen, bei „Leicht“ bis zu drei, bei „Knifflig“ bis zu zwei Hübe vorher. Wie viele Hübe noch gehen, MUST NOT erkennbar sein.

#### Scenario: Fast zu viel
- **WHEN** nur noch ein Hub bis zur Grenze fehlt
- **THEN** zittern die Lippen sichtbar

### Requirement: Immer ein gutes Ende
Das Spiel MUST immer mit mindestens einem Stern und den ursprünglichen Lippen enden. Ohne Eingabe SHALL eine Runde von selbst enden.

#### Scenario: Nichts getan
- **WHEN** niemand pumpt
- **THEN** endet das Spiel mit einem Stern
