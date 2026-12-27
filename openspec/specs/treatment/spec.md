# treatment Specification

## Purpose

Regelt, welche Zahnprobleme ein Patient hat und in welcher Reihenfolge welche Werkzeuge sie heilen.

## Requirements

### Requirement: Behandlungsziel
Jeder Patient MUST drei bis fünf Zähne mit Problemen haben, zufällig verteilt auf Ober- und Unterkiefer und an verschiedenen Zähnen. Sie werden beim ersten Öffnen des Mundes sichtbar.

#### Scenario: Gültige Verteilung
- **WHEN** Patienten für viele Seeds erzeugt werden
- **THEN** hat jeder drei bis fünf Probleme an verschiedenen Zähnen beide Kiefer und beide Problemarten kommen vor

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

### Requirement: Belag behandeln
Zahnbelag MUST mit dieser Kette geheilt werden: bürsten, ausspülen.

#### Scenario: Belag entfernen
- **WHEN** erst gebürstet und dann ausgespült wird
- **THEN** ist der Zahn geheilt

### Requirement: Nachsicht beim Zielen
Kranke Zähne SHALL die Werkzeugspitze anziehen. Kurzes Abrutschen und Weiterhalten nach einem fertigen Schritt MUST NOT bestraft oder bemängelt werden.

#### Scenario: Finger direkt auf dem Zahn
- **WHEN** der Finger statt der Werkzeugspitze auf der Mitte eines kranken Zahns liegt
- **THEN** wird dieser Zahn behandelt

#### Scenario: Weiterhalten nach Erfolg
- **WHEN** ein Schritt fertig ist und das Werkzeug weiter am Zahn bleibt
- **THEN** kommt kein Fehlerhinweis

#### Scenario: Abrutschen
- **WHEN** der Bohrer kurz auf einen gesunden Nachbarzahn rutscht
- **THEN** gibt es keine Abwehrreaktion

### Requirement: Nasse Zähne
Fließender Speichel MUST Trocknen und Füllen an unteren Zähnen verlangsamen, aber nicht verhindern.

#### Scenario: Sabber stört
- **WHEN** ein unterer Zahn bei fließendem Speichel getrocknet wird
- **THEN** geht es langsamer als nach dem Schlucken und das Spiel weist darauf hin

### Requirement: Wissen nebenbei
Nach jedem geheilten Zahn SHALL ein kurzer, wahrer Satz zur Zahngesundheit erscheinen.

#### Scenario: Zahn geheilt
- **WHEN** ein Zahn geheilt ist
- **THEN** erscheint ein anderer Satz als beim Zahn davor

### Requirement: Flucht der Keime
Ist ein Loch ausgebohrt, SHALL der Keim sichtbar fliehen, auf wechselnde Art.

#### Scenario: Keim verliert sein Loch
- **WHEN** der Bohrschritt endet
- **THEN** flieht der Keim anders als beim vorigen Mal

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
