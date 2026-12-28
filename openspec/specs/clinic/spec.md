# clinic Specification

## Purpose

Beschreibt, was alle Berufe mit Körperstellen teilen: Übersicht, Nahansicht, Handgriffe, Hilfe, Besuche und Eilfälle.

## Requirements

### Requirement: Übersicht und Nahansicht
Der Patient MUST zuerst als Ganzes zu sehen sein. Körperstellen mit offener Beschwerde SHALL auffallen. Antippen einer solchen Stelle MUST sie groß heranholen, ein Knopf MUST zurückführen. Ist die Stelle versorgt, SHALL die Übersicht von selbst zurückkehren.

#### Scenario: Stelle antippen
- **WHEN** in der Übersicht eine Stelle mit offener Beschwerde angetippt wird
- **THEN** erscheint sie in Nahansicht mit den passenden Werkzeugen

#### Scenario: Zurück ohne Verlust
- **WHEN** eine halb versorgte Stelle verlassen und wieder geöffnet wird
- **THEN** geht die Behandlung beim selben Schritt weiter

### Requirement: Handgriffe
Jede Beschwerde MUST aus einer festen Folge von Schritten bestehen. Jeder Schritt SHALL genau einen dieser Handgriffe verlangen: halten, reiben, ziehen, tippen, der Reihe nach tippen, nachfahren, einpassen, drücken und loslassen, im Takt tippen, umkreisen, einstellen oder auswählen. Schnelle Fingerbewegungen MUST genauso zählen wie langsame.

#### Scenario: Ziehen zu früh losgelassen
- **WHEN** etwas beim Herausziehen losgelassen wird
- **THEN** rutscht es zurück und kann neu gegriffen werden

#### Scenario: Schnell nachgefahren
- **WHEN** eine Linie mit wenigen weit auseinanderliegenden Berührungspunkten nachgefahren wird
- **THEN** zählen alle Stellen, die dazwischen liegen

#### Scenario: Zu fest gedrückt
- **WHEN** beim Drücken das grüne Feld überschritten wird
- **THEN** spritzt es, und der Schritt ist trotzdem geschafft

### Requirement: Nicht verlieren
Jede Beschwerde MUST lösbar bleiben. Falsche Werkzeuge MUST NOT schaden und SHALL witzige Reaktionen auslösen. Werkzeuge, die ein Schritt nicht braucht, MUST NOT den Schritt blockieren, wenn er mit dem bloßen Finger gemacht wird.

#### Scenario: Immer lösbar
- **WHEN** Schritt für Schritt der Hilfe gefolgt wird
- **THEN** sind bei jedem Zufallswert alle Beschwerden gelöst

### Requirement: Schwierigkeit
Bei „Leicht“ SHALL die Leiste nur Werkzeuge zeigen, die für die Stelle gebraucht werden, und der Zettel den nächsten Schritt nennen. Bei „Knifflig“ SHALL die Leiste zusätzliche Werkzeuge enthalten und der Zettel nur auf Wunsch helfen.

#### Scenario: Knifflige Leiste
- **WHEN** eine Stelle bei „Knifflig“ geöffnet wird
- **THEN** liegen auch Werkzeuge bereit, die hier nicht helfen

### Requirement: Besuche
Ein Besuch MUST ein bis drei Beschwerden an verschiedenen Körperstellen haben. Zwei Besuche nacheinander MUST NOT dieselben Beschwerden haben. Nach der letzten Beschwerde SHALL der Patient feiern, danach MUST der nächste Besuch auf Knopfdruck beginnen.

#### Scenario: Alles versorgt
- **WHEN** die letzte Beschwerde gelöst ist
- **THEN** feiert der Patient, und ein Knopf ruft den nächsten herein

### Requirement: Zu zweit
Zu zweit MUST das Spiel nach jedem Besuch den nächsten Namen ausrufen und erst nach einer Berührung weitergehen.

#### Scenario: Zweiter Besuch zu zweit
- **WHEN** nach dem ersten Besuch der nächste Patient gerufen wird
- **THEN** erscheint der Name des zweiten Kindes und das Spiel wartet

### Requirement: Eilfall
Ein Beruf MAY einen Eilfall haben. Er SHALL selten mitten in einer Behandlung eintreten, höchstens einmal je Besuch. Er MUST angekündigt werden, bevor die Nahansicht wechselt, und Vorrang haben. Danach MUST die unterbrochene Behandlung an derselben Stelle weitergehen.

#### Scenario: Eilfall während der Behandlung
- **WHEN** ein Eilfall eintritt und gelöst wird
- **THEN** kehrt das Spiel zur unterbrochenen Stelle mit gleichem Fortschritt zurück

### Requirement: Erraten
Ein Schritt MAY verlangen, unter mehreren Bildern das richtige zu erraten, über eine oder mehrere Runden. Ein falsches Bild MUST NOT schaden, und der Hinweis SHALL wiederholt werden. Die Hilfe MUST das richtige Bild zeigen.

#### Scenario: Falsch geraten
- **WHEN** ein falsches Bild angetippt wird
- **THEN** bleibt die Runde offen, und der Hinweis kommt noch einmal
