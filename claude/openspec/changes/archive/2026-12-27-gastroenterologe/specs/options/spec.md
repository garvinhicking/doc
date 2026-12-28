# Spec Delta

## ADDED Requirements

### Requirement: Weniger wackeln
Die Optionen MUST einen Schalter „Weniger wackeln“ haben. Ist er an, MUST das Bild im Rennen ruhiger bleiben: kein Rütteln, kein Drehen, sanftere Schwenks. Strecke und Schwierigkeit MUST gleich bleiben. Wünscht das Gerät weniger Bewegung, SHALL er von Anfang an eingeschaltet sein.

#### Scenario: Eingeschaltet
- **WHEN** „Weniger wackeln“ an ist und der Lichtpunkt anstößt
- **THEN** rüttelt das Bild nicht, und der Zusammenstoß ist trotzdem zu erkennen
