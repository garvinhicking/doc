# misuse-reactions Specification

## Purpose

Definiert alle witzigen Fehlbedienungen und Chaos-Reaktionen im Zahnarztspiel: Schreck- und Abwehrreaktion bei gefährlichen Werkzeugen im Auge, durchnässte tropfende Haare & abgewaschene Schminke/Lipgloss bei Wasserspritzern, Abclipsen von Ohrringen/Kette/Piercings mit Zange sowie Rasieren von Bart und Augenbrauen.

## Requirements

### Requirement: Schreck- und Abwehrreaktion bei Fehlbedienung im Augenbereich
Wenn ein Werkzeug mit `canCausePainOnMisuse` (z. B. `drill`, `syringe`, `pliers`) im Augenbereich des Patienten angewendet wird, MUST der Patient den Kopf wegdrehen, Augen und Mund schließen, den Kopf schütteln (`headShake > 0`) und eine Emotion aus `'angry'`, `'scared'` oder `'sad'` annehmen.

#### Scenario: Bohrer im linken Auge löst vollständige Abwehrreaktion aus
- **WHEN** `drill` im Bereich des linken Auges angewendet wird
- **THEN** dreht der Patient den Kopf nach rechts weg (`headTurnX > 0.5`), schüttelt den Kopf (`headShake >= 0.8`), schließt Augen und Mund, wechselt auf `'angry'`, `'scared'` oder `'sad'` und emittiert `patient:misuse`

### Requirement: Wasserspritzer machen Haare nass und waschen Schminke/Lipgloss ab
Wenn `water-spray` oder `mouthwash` ins Gesicht oder auf die Haare gespritzt wird, MUST das System die Haare durchnässen (`hairWetness = 1`, sodass sie sichtbar tropfen), Augen und Mund schließen und vorhandene Schminke/Lipgloss (`makeupIntegrity`) abtragen.

#### Scenario: Wasser ins Gesicht eines geschminkten Patienten
- **WHEN** `water-spray` mehrfach auf Gesicht/Haare eines Patienten mit `makeupIntegrity = 1` angewendet wird
- **THEN** steigt `hairWetness` auf `1`, Augen und Mund schließen sich und `makeupIntegrity` sinkt bis `0`

### Requirement: Zange clipst Schmuck & Piercings ab und Rasierer rasiert Bart & Augenbrauen
Mit `pliers` (oder `debris-picker`) an Ohrringen, Kette oder Piercing MUST das jeweilige Accessoire abgeclipst werden; mit `shaver` an Bart oder linker/rechter Augenbraue MUST der Bart bzw. die getroffene Augenbraue abrasiert werden.

#### Scenario: Schmuck und Piercing abclipsen sowie Augenbraue und Bart abrasieren
- **WHEN** `pliers` auf Ohrringe, Kette und Piercing sowie `shaver` auf linke Augenbraue und Bart angewendet werden
- **THEN** werden `earringsAttached`, `necklaceAttached`, `piercingAttached` und `leftEyebrowIntact` jeweils `false` und `beardCoverage` sinkt auf `0`
