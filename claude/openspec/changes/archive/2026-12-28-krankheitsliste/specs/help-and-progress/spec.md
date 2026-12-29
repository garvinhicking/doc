## ADDED Requirements

### Requirement: Liste der Krankheiten
Antippen des Zahnzählers MUST eine Liste aller Krankheiten des Patienten öffnen, je mit Art, betroffenem Zahn und den nötigen Werkzeugen der Reihe nach. Erledigte Krankheiten und erledigte Schritte MUST abgehakt sein. Der Zahn und das Werkzeug, die gerade dran sind, MUST hervorgehoben sein. Die Liste SHALL beim Arbeiten offen bleiben und mitlaufen, bis sie oder der Zähler angetippt wird. Sie MUST NOT Zähne oder Bedienfelder an ihrem üblichen Platz verdecken und SHALL unter der großen Lupe ausgeblendet sein.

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
