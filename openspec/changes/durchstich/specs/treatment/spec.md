# Spec Delta

## Purpose

Regelt, welche Zahnprobleme ein Patient hat und in welcher Reihenfolge welche Werkzeuge sie heilen.

## ADDED Requirements

### Requirement: Behandlungsziel
Jeder Patient MUST drei bis fünf Zähne mit Problemen haben, zufällig verteilt auf Ober- und Unterkiefer und an verschiedenen Zähnen. Sie werden beim ersten Öffnen des Mundes sichtbar.

#### Scenario: Gültige Verteilung
- **WHEN** Patienten für viele Seeds erzeugt werden
- **THEN** hat jeder drei bis fünf Probleme an verschiedenen Zähnen und beide Kiefer kommen vor

### Requirement: Loch behandeln
Ein Loch MUST mit dieser Kette geheilt werden: bohren, ausspülen, trocknen, Füllung einsetzen. Jeder Schritt braucht Zeit am Zahn.

#### Scenario: Richtige Reihenfolge
- **WHEN** alle Schritte in der richtigen Reihenfolge abgeschlossen werden
- **THEN** ist der Zahn geheilt

#### Scenario: Werkzeug absetzen
- **WHEN** das Werkzeug vor Abschluss eines Schritts abgesetzt wird
- **THEN** bleibt der erreichte Fortschritt erhalten

#### Scenario: Falscher Schritt
- **WHEN** am kranken Zahn ein Werkzeug benutzt wird, das gerade nicht dran ist
- **THEN** gibt es keinen Fortschritt und einen freundlichen Hinweis, aber keine Angst

### Requirement: Falsche Anwendung
Ein unangenehmes Werkzeug an Auge, Nase, Haut oder gesundem Zahn MUST eine Abwehrreaktion auslösen: Kopf wegdrehen, Augen oder Mund schließen oder Kopf schütteln. Nach einer Reaktion SHALL eine kurze Schonzeit gelten.

#### Scenario: Bohrer am Auge
- **WHEN** der Bohrer an ein Auge gehalten wird
- **THEN** kneift der Patient die Augen zu, dreht den Kopf weg und die Angst steigt

#### Scenario: Wasser ins Gesicht
- **WHEN** Wasser auf das Gesicht gespritzt wird
- **THEN** schließt der Patient Augen und Mund und es tropft eine Weile

#### Scenario: Kitzeln
- **WHEN** ein weiches Werkzeug die Nase oder Haut berührt
- **THEN** lacht der Patient, ohne dass die Angst steigt

### Requirement: Immer lösbar
Jede Behandlung MUST jederzeit zu Ende geführt werden können. Es gibt kein Verlieren.

#### Scenario: Automatisch spielen
- **WHEN** ein automatischer Spieler nur dem Hilfe-Hinweis folgt
- **THEN** heilt er den Patienten bei jedem getesteten Seed in höchstens fünf Minuten Spielzeit
