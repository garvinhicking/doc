# Spec Delta

## MODIFIED Requirements

### Requirement: Auswahl
Beim Facharzt MUST nach jedem Besuch ein Wartezimmer mit drei verschiedenen Leuten erscheinen. Das Kind MUST durch Antippen wählen, wer drankommt. Der erste Besuch SHALL dort ohne Wartezimmer beginnen.

#### Scenario: Jemanden hereinholen
- **WHEN** jemand im Wartezimmer angetippt wird
- **THEN** beginnt der Besuch genau dieser Person mit genau diesen Beschwerden

#### Scenario: Zu zweit
- **WHEN** zwei Kinder abwechselnd spielen
- **THEN** wählt das Kind, das als Nächstes dran ist, und wird dabei mit Namen angesprochen

#### Scenario: Blaulicht
- **WHEN** beim Unfallchirurgen ein Eilfall gebracht wird
- **THEN** entfällt das Wartezimmer, und der Eilfall kommt sofort
