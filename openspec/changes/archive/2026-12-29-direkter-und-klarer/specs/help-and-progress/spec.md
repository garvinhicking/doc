## MODIFIED Requirements

### Requirement: Zahn aus der Liste wählen
Bei „Sehr leicht“ MUST Antippen einer Zeile, die noch nicht geheilt ist, deren Zahn zum aktiven machen. Hilfe, bereitliegendes Gerät und leuchtender Zahnumriss MUST sich danach richten. Schon Geleistetes an anderen Zähnen MUST erhalten bleiben. Der Abschluss mit allen Zähnen MUST NOT wählbar sein, solange etwas anderes offen ist.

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
