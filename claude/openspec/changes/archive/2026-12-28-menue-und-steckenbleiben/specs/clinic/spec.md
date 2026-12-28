## MODIFIED Requirements

### Requirement: Handgriffe
Jede Beschwerde MUST aus einer festen Folge von Schritten bestehen. Jeder Schritt SHALL genau einen dieser Handgriffe verlangen: halten, reiben, ziehen, tippen, der Reihe nach tippen, nachfahren, einpassen, drücken und loslassen, im Takt tippen, umkreisen, einstellen oder auswählen. Schnelle Fingerbewegungen MUST genauso zählen wie langsame. Wird mit einem Werkzeug getippt, MUST auch zählen, wenn es bei liegendem Finger auf die Stelle gezogen oder dort gehalten wird.

#### Scenario: Ziehen zu früh losgelassen
- **WHEN** etwas beim Herausziehen losgelassen wird
- **THEN** rutscht es zurück und kann neu gegriffen werden

#### Scenario: Schnell nachgefahren
- **WHEN** eine Linie mit wenigen weit auseinanderliegenden Berührungspunkten nachgefahren wird
- **THEN** zählen alle Stellen, die dazwischen liegen

#### Scenario: Zu fest gedrückt
- **WHEN** beim Drücken das grüne Feld überschritten wird
- **THEN** spritzt es, und der Schritt ist trotzdem geschafft

#### Scenario: Werkzeug aufs Ziel gezogen
- **WHEN** ein Werkzeug zum Tippen in einer Bewegung von der Leiste nacheinander über alle Stellen gezogen wird
- **THEN** zählt jede Stelle, ohne dass der Finger abhebt

#### Scenario: Werkzeug draufgehalten
- **WHEN** eine Stelle mehrere Male angetippt werden soll und das Werkzeug dort liegen bleibt
- **THEN** zählt es in ruhigem Takt weiter, bis die Stelle fertig ist

#### Scenario: Werkzeug noch in der Hand
- **WHEN** ein Schritt mit dem bloßen Finger gemacht wird und ein Werkzeug in der Hand ist
- **THEN** arbeitet genau die Stelle unter dem Finger

### Requirement: Schwierigkeit
Bei „Leicht“ SHALL die Leiste nur Werkzeuge zeigen, die für die Stelle gebraucht werden, und der Zettel den nächsten Schritt nennen. Bei „Knifflig“ SHALL die Leiste zusätzliche Werkzeuge enthalten und der Zettel das passende Werkzeug nur auf Wunsch oder beim Steckenbleiben verraten. Ist das richtige Werkzeug in der Hand, MUST auch bei „Knifflig“ zu sehen sein, was damit zu tun ist.

#### Scenario: Knifflige Leiste
- **WHEN** eine Stelle bei „Knifflig“ geöffnet wird
- **THEN** liegen auch Werkzeuge bereit, die hier nicht helfen

#### Scenario: Richtiges Werkzeug bei „Knifflig“
- **WHEN** bei „Knifflig“ das richtige Werkzeug genommen wird
- **THEN** nennt der Zettel den Schritt, und die Stellen sind markiert

## ADDED Requirements

### Requirement: Nicht steckenbleiben
Geht es in der Nahansicht 15 Sekunden lang nicht voran, MUST die Hilfe von selbst erscheinen und Werkzeug und Stelle zeigen. Das SHALL sich wiederholen, solange nichts vorangeht. Wer gerade arbeitet, MUST NOT unterbrochen werden. Bei Rätseln und freier Auswahl MUST NOT diese Hilfe die Lösung verraten.

#### Scenario: Niemand weiß weiter
- **WHEN** eine Stelle offen ist und 15 Sekunden lang kein Fortschritt gelingt
- **THEN** zeigt die Hilfe das richtige Werkzeug und die Stelle
