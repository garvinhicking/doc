# Spec Delta

## MODIFIED Requirements

### Requirement: Hilfe einschalten
Die Optionen MUST einen Schalter „Hilfe“ haben, der ab Werk aus ist. Ist er an, SHALL in jedem Beruf ständig zu sehen sein, was das Fragezeichen zeigt. Bei Rätseln und freier Auswahl MUST NOT die Lösung verraten werden, sie kommt nur auf „?“. Ist er aus, MUST Hilfe nur nach dem Antippen von „?“ erscheinen, nie nach Ablauf einer Zeit. In Rennen und Minispielen gilt weiter nur das Fragezeichen. Das leuchtende Zahnfleisch bei „Sehr leicht“ MUST unabhängig vom Schalter zu sehen sein.

#### Scenario: Ausgeschaltet
- **WHEN** der Schalter aus ist und lange nichts geschieht
- **THEN** erscheint keine Hilfe

#### Scenario: Eingeschaltet
- **WHEN** der Schalter an ist
- **THEN** sind nächstes Werkzeug und nächste Stelle ohne Antippen markiert, auch nach jedem Schritt

#### Scenario: Wieder ausgeschaltet
- **WHEN** der Schalter mitten im Besuch ausgeschaltet wird
- **THEN** verschwindet die Hilfe sofort

#### Scenario: Sehr leicht ohne Hilfe
- **WHEN** der Schalter aus ist und bei „Sehr leicht“ ein Zahn dran ist
- **THEN** leuchtet dessen Zahnfleisch, ohne dass „?“ angetippt wurde
