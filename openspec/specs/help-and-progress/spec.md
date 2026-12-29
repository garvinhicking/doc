# help-and-progress Specification

## Purpose

Zeigt Kindern jederzeit, wie weit sie sind und was als Nächstes zu tun ist.

## Requirements

### Requirement: Prozentanzeige
Während ein Schritt Zeit am Zahn braucht, MUST der Fortschritt in Prozent am Zahn angezeigt werden.

#### Scenario: Fortschritt
- **WHEN** das richtige Werkzeug am Zahn arbeitet
- **THEN** steigt die Anzeige stetig von 0 auf 100 Prozent

### Requirement: Zähler
Eine Anzeige MUST die Zahl der noch zu behandelnden Zähne nennen. Zähler, Hilfe und Optionen SHALL klein nebeneinander in der oberen Ecke stehen; solange dort Lampen hängen, darunter.

#### Scenario: Zahn fertig
- **WHEN** ein Zahn geheilt ist
- **THEN** sinkt die Zahl um eins

### Requirement: Hilfe-Knopf
Ein Fragezeichen-Knopf MUST den nächsten sinnvollen Schritt zeigen: das Ziel und, wenn nötig, das Werkzeug oder die Anweisung blinken einige Sekunden lang.

#### Scenario: Falsches Werkzeug in der Hand
- **WHEN** Hilfe angetippt wird und ein anderes Werkzeug gebraucht wird
- **THEN** blinken der Zahn und das passende Werkzeug

#### Scenario: Mund zu
- **WHEN** Hilfe bei geschlossenem Mund angetippt wird
- **THEN** blinkt die Anweisung "Aaah machen"

#### Scenario: Lampen
- **WHEN** Hilfe in der Lampenphase angetippt wird
- **THEN** blinkt eine Lampe, die noch aus oder nicht ausgerichtet ist

### Requirement: Problem beim Namen nennen
Die Anleitung SHALL bei „Leicht“ das gerade zu behandelnde Problem in kindgerechten Worten nennen, zusammen mit dem nächsten Werkzeug. Bei „Knifflig“ nennt sie beides nach dem Antippen der Hilfe.

#### Scenario: Nächster Schritt
- **WHEN** bei „Leicht“ der nächste Schritt an einem kranken Zahn ansteht
- **THEN** nennt die Anleitung Problem und Werkzeug

#### Scenario: Hilfe bei Knifflig
- **WHEN** bei „Knifflig“ die Hilfe angetippt wird
- **THEN** nennt die Anleitung Problem und Werkzeug, solange sie blinkt

### Requirement: Kurze Wege
Ist noch kein Problem begonnen, SHALL die Hilfe zuerst eines vorschlagen, das mit dem offenen Tablett beginnt.

#### Scenario: Passendes Tablett offen
- **WHEN** das offene Tablett das erste Werkzeug für ein Problem enthält
- **THEN** schlägt die Hilfe dieses Problem vor, statt zum Blättern aufzufordern

### Requirement: Hilfe hat Vorrang
Wird Hilfe angefordert, MUST der Text sofort den nächsten Schritt nennen, auch wenn gerade ein Zahnfakt zu lesen ist.

#### Scenario: Fakt steht noch da
- **WHEN** direkt nach einer Heilung das Fragezeichen angetippt wird
- **THEN** ersetzt die Anleitung den Zahnfakt

### Requirement: Symbol auf dem Zettel
Steht in einem Besuch ein nächster Schritt an, MUST der Zettel neben dem Text immer ein Bild davon zeigen: das Gerät, die Anweisung, die Blickrichtung, die Lampe, das Lätzchen oder einen Finger. Nennt der Zettel bei „Knifflig“ die Lösung nicht, MUST dort ein Fragezeichen stehen, bis Hilfe angetippt wird. In Rennen und Minispielen gibt es kein Symbol.

#### Scenario: Gerät
- **WHEN** als Nächstes gebohrt werden muss
- **THEN** zeigt der Zettel den Bohrer, auch während dort gerade etwas anderes zu lesen ist

#### Scenario: Anweisung
- **WHEN** der Mund zuerst aufgehen muss
- **THEN** zeigt der Zettel das Bild des Knopfs „Aaah machen“

#### Scenario: Knifflig
- **WHEN** bei „Knifflig“ noch nicht verraten ist, was hilft
- **THEN** zeigt der Zettel ein Fragezeichen

### Requirement: Liste der Krankheiten
Antippen des Zahnzählers MUST eine Liste aller Krankheiten des Patienten öffnen, je mit Art, betroffenem Zahn und den nötigen Werkzeugen der Reihe nach. Erledigte Krankheiten und Schritte MUST abgehakt sein. Der Zahn und das Werkzeug, die gerade dran sind, MUST hervorgehoben sein.

#### Scenario: Öffnen und schließen
- **WHEN** der Zahnzähler angetippt wird
- **THEN** erscheint die Liste, und beim nächsten Antippen verschwindet sie

#### Scenario: Behandlung mit mehreren Schritten
- **WHEN** ein Loch gebohrt ist und als Nächstes gespült werden muss
- **THEN** ist der Bohrer abgehakt, die Spülbrause hervorgehoben und der Zahn markiert

#### Scenario: Krankheit geheilt
- **WHEN** der letzte Schritt an einem Zahn fertig ist
- **THEN** ist die ganze Zeile abgehakt, und die nächste Krankheit ist hervorgehoben

#### Scenario: Knifflig
- **WHEN** bei „Knifflig“ eine Krankheit noch nicht entdeckt ist
- **THEN** zeigt ihre Zeile Fragezeichen statt Art, Zahn und Werkzeugen

### Requirement: Liste beim Arbeiten
Die Liste SHALL beim Arbeiten offen bleiben und mitlaufen, bis sie oder der Zähler angetippt wird. Bei „Sehr leicht“ MUST NOT das Antippen einer Zeile sie schließen. Sie MUST NOT Zähne oder Bedienfelder an ihrem üblichen Platz verdecken und SHALL unter der großen Lupe ausgeblendet sein.

#### Scenario: Weiterarbeiten
- **WHEN** die Liste offen ist und ein Schritt am Zahn fertig wird
- **THEN** bleibt sie offen und zeigt den nächsten Schritt

#### Scenario: Große Lupe
- **WHEN** sich bei offener Liste die große Lupe öffnet
- **THEN** ist die Liste so lange nicht zu sehen

### Requirement: Zahn aus der Liste wählen
Bei „Sehr leicht“ MUST Antippen einer Zeile, die noch nicht geheilt ist, deren Zahn zum aktiven machen. Hilfe, bereitliegendes Gerät und leuchtendes Zahnfleisch MUST sich danach richten. Schon Geleistetes an anderen Zähnen MUST erhalten bleiben. Der Abschluss mit allen Zähnen MUST NOT wählbar sein, solange etwas anderes offen ist.

#### Scenario: Anderen Zahn wählen
- **WHEN** bei „Sehr leicht“ die Zeile eines anderen kranken Zahns angetippt wird
- **THEN** ist dieser Zahn dran, und das Gerät für seinen nächsten Schritt liegt bereit

#### Scenario: Mittendrin wechseln
- **WHEN** ein Zahn halb behandelt ist und ein anderer gewählt wird
- **THEN** geht es später am ersten Zahn mit demselben Schritt weiter

#### Scenario: Geheilte Zeile
- **WHEN** eine abgehakte Zeile angetippt wird
- **THEN** bleibt der aktive Zahn derselbe, und die Liste bleibt offen

#### Scenario: Andere Stufe
- **WHEN** bei „Leicht“ oder „Knifflig“ eine Zeile angetippt wird
- **THEN** schließt sich die Liste wie bisher

### Requirement: Funkelnder Rand
Bei „Sehr leicht“ MUST genau die Zeile des aktiven Zahns einen funkelnden Rand haben. Mit „Weniger wackeln“ SHALL das Funkeln stehen, der Rand bleibt.

#### Scenario: Auswahl wandert
- **WHEN** ein anderer Zahn aktiv wird
- **THEN** wandert der funkelnde Rand zu dessen Zeile
