# difficulty Specification

## Purpose

Kinder von sieben bis zwölf Jahren können selbst wählen, wie viel das Spiel ihnen beim Finden der Werkzeuge abnimmt.

## Requirements

### Requirement: Auswahl auf dem Startbild
Das Startbild MUST „Sehr leicht“, „Leicht“ und „Knifflig“ anbieten, mit einer kurzen Erklärung. Beim ersten Mal ist „Leicht“ vorgewählt, danach die letzte Wahl. Die Wahl gilt für die Runde, auch zu zweit, bis sie in den Optionen geändert wird.

#### Scenario: Knifflig wählen
- **WHEN** „Knifflig“ angetippt und das Spiel gestartet wird
- **THEN** läuft die Runde knifflig

### Requirement: Tablett kommt von selbst
Bei „Sehr leicht“ und „Leicht“ MUST nach einem fertigen Schritt und zu Beginn der Behandlung das Tablett mit dem nächsten nötigen Werkzeug von selbst erscheinen, sobald kein Werkzeug gedrückt wird. Wer selbst blättert, MUST NOT zurückgeholt werden.

#### Scenario: Schritt fertig
- **WHEN** ein Schritt fertig ist, das nächste Werkzeug woanders liegt und der Finger abhebt
- **THEN** erscheint das passende Tablett

#### Scenario: Selbst blättern
- **WHEN** ein Kind danach selbst weiterblättert
- **THEN** bleibt das gewählte Tablett liegen

### Requirement: Selbst suchen
Bei „Knifflig“ MUST das Tablett nur durch Blättern oder durch einen neuen Patienten wechseln.

#### Scenario: Schritt fertig bei Knifflig
- **WHEN** ein Schritt fertig ist
- **THEN** bleibt das Tablett liegen

### Requirement: Nur was gebraucht wird
Bei „Sehr leicht“ MUST in jedem Beruf nur das Gerät zu sehen sein, das der nächste Schritt braucht, dazu das in der Hand. Verlangt der nächste Schritt kein Gerät, MUST NOT eines angeboten werden. Die Geräte SHALL groß und ohne Namen erscheinen, Blättern entfällt. Beim Zahnarzt SHALL zusätzlich Schlürfi immer da sein.

#### Scenario: Nächster Schritt mit Gerät
- **WHEN** bei „Sehr leicht“ ein Schritt mit einem Gerät ansteht
- **THEN** liegt genau dieses Gerät bereit, ohne Namen

#### Scenario: Nächster Schritt ohne Gerät
- **WHEN** zuerst der Mund aufgehen oder der Finger etwas tun muss
- **THEN** liegt kein weiteres Gerät bereit

#### Scenario: Immer lösbar
- **WHEN** nur mit den gezeigten Geräten der Hilfe gefolgt wird
- **THEN** lässt sich jede Aufgabe lösen

### Requirement: Ruhiger Patient
Bei „Sehr leicht“ MUST NOT der Mund von selbst zugehen oder die Zunge von selbst herauskommen, bevor eine halbe Minute seit der letzten Anweisung oder Unruhe vergangen ist.

#### Scenario: Gerät wechseln
- **WHEN** nach „Aaah machen“ eine halbe Minute lang Geräte gewechselt werden
- **THEN** bleibt der Mund offen und die Zunge drin

### Requirement: Leiste so groß wie nötig
Bei „Sehr leicht“ MUST die Werkzeugleiste nur so groß sein wie die Geräte und leeren Plätze darin. Ist nichts darin, MUST sie verschwinden, und an ihrer Stelle MUST NOT etwas auf Tippen reagieren.

#### Scenario: Kein Gerät nötig
- **WHEN** zuerst „Aaah machen“ dran ist
- **THEN** ist keine Leiste zu sehen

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
