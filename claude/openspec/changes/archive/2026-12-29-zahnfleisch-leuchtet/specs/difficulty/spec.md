# Spec Delta

## ADDED Requirements

### Requirement: Zahnfleisch zeigt den Zahn
Bei „Sehr leicht“ MUST beim Zahnarzt das Zahnfleisch an dem Zahn pulsierend leuchten, an dem der nächste Schritt ansteht, bei oberen Zähnen darüber, bei unteren darunter. Es MUST immer höchstens eine Stelle leuchten, und zwar am selben Zahn, den auch das Fragezeichen zeigt. Verlangt der nächste Schritt keinen einzelnen Zahn, MUST NOT Zahnfleisch leuchten.

#### Scenario: Mehrere kranke Zähne
- **WHEN** bei „Sehr leicht“ der Mund offen ist und mehrere Zähne krank sind
- **THEN** leuchtet das Zahnfleisch nur an dem Zahn, der gerade dran ist

#### Scenario: Zahn geheilt
- **WHEN** dieser Zahn geheilt ist und ein weiterer Zahn dran ist
- **THEN** leuchtet das Zahnfleisch an dem weiteren Zahn

#### Scenario: Etwas anderes zuerst
- **WHEN** zuerst eine Anweisung, eine Lampe oder ein Hindernis im Mund dran ist
- **THEN** leuchtet kein Zahnfleisch

#### Scenario: Zunge, Lippen oder ganzer Mund
- **WHEN** der nächste Schritt Zunge, Lippen oder alle Zähne zusammen betrifft
- **THEN** leuchtet kein Zahnfleisch

#### Scenario: Unter der Lupe
- **WHEN** die Lupe oder der Zahnspiegel offen ist
- **THEN** leuchtet kein Zahnfleisch

#### Scenario: Andere Stufe
- **WHEN** in den Optionen auf „Leicht“ oder „Knifflig“ umgestellt wird
- **THEN** hört das Leuchten sofort auf
