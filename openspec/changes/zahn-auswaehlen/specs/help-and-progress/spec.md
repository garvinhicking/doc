# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Liste beim Arbeiten
Die Liste SHALL beim Arbeiten offen bleiben und mitlaufen, bis sie oder der Zähler angetippt wird. Bei „Sehr leicht“ MUST NOT das Antippen einer Zeile sie schließen. Sie MUST NOT Zähne oder Bedienfelder an ihrem üblichen Platz verdecken und SHALL unter der großen Lupe ausgeblendet sein.

#### Scenario: Weiterarbeiten
- **WHEN** die Liste offen ist und ein Schritt am Zahn fertig wird
- **THEN** bleibt sie offen und zeigt den nächsten Schritt

#### Scenario: Große Lupe
- **WHEN** sich bei offener Liste die große Lupe öffnet
- **THEN** ist die Liste so lange nicht zu sehen
