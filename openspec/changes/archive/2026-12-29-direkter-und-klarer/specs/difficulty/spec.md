## REMOVED Requirements

### Requirement: Zahnfleisch zeigt den Zahn
**Reason**: Das leuchtende Zahnfleisch sah aus wie ein Mond über dem Zahn.
**Migration**: Ersetzt durch „Umriss zeigt den Zahn“.

## ADDED Requirements

### Requirement: Umriss zeigt den Zahn
Bei „Sehr leicht“ MUST beim Zahnarzt der Umriss des ganzen Zahns pulsierend leuchten, an dem der nächste Schritt ansteht. Der Umriss MUST zur Form des Zahns passen und mitgehen, wenn dieser sich dreht oder verschiebt; fehlt der Zahn, leuchtet der Umriss seiner Stelle. Es MUST immer höchstens ein Zahn leuchten, und zwar derselbe, den auch das Fragezeichen zeigt. Verlangt der nächste Schritt keinen einzelnen Zahn, MUST NOT ein Umriss leuchten.

#### Scenario: Mehrere kranke Zähne
- **WHEN** bei „Sehr leicht“ der Mund offen ist und mehrere Zähne krank sind
- **THEN** leuchtet nur der Umriss des Zahns, der gerade dran ist

#### Scenario: Zahn geheilt
- **WHEN** dieser Zahn geheilt ist und ein weiterer Zahn dran ist
- **THEN** leuchtet der Umriss des weiteren Zahns

#### Scenario: Etwas anderes zuerst
- **WHEN** zuerst eine Anweisung, eine Lampe oder ein Hindernis im Mund dran ist
- **THEN** leuchtet kein Umriss

#### Scenario: Zunge, Lippen oder ganzer Mund
- **WHEN** der nächste Schritt Zunge, Lippen oder alle Zähne zusammen betrifft
- **THEN** leuchtet kein Umriss

#### Scenario: Unter der Lupe
- **WHEN** die Lupe oder der Zahnspiegel offen ist
- **THEN** leuchtet kein Umriss

#### Scenario: Andere Stufe
- **WHEN** in den Optionen auf „Leicht“ oder „Knifflig“ umgestellt wird
- **THEN** hört das Leuchten sofort auf
