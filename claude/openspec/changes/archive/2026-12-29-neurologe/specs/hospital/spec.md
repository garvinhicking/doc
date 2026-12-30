# Spec Delta

## MODIFIED Requirements

### Requirement: Großes Wartezimmer
Das Krankenhaus MUST mit einem Wartezimmer mit fünf Leuten beginnen, die zu fünf verschiedenen Leuten vom Fach wollen: Zahnarzt, Frisör, Bauchdoktor, Unfallchirurg, HNO, Hautarzt, Augen-Werkstatt, Schönheitschirurg oder Neurologe.

#### Scenario: Beginn
- **WHEN** „Krankenhaus“ gewählt und eine Spielerzahl angetippt wird
- **THEN** warten fünf Leute, und keine zwei wollen zum selben Arzt

#### Scenario: Hereinholen
- **WHEN** jemand angetippt wird
- **THEN** beginnt beim passenden Arzt der Besuch genau dieser Person mit genau diesen Beschwerden

#### Scenario: Zum Frisör
- **WHEN** jemand mit explodierter Frisur hereingeholt wird
- **THEN** beginnt der Besuch im Salon mit genau den Wünschen dieser Person, und danach geht es zurück ins große Wartezimmer
