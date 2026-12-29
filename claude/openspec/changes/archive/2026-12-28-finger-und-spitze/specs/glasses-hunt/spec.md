## ADDED Requirements

### Requirement: Finger auf der Brille
Bei Berührung MUST eine Brille, die schon in der Lupe zu sehen war, auch dann gefunden werden, wenn der Finger kurz auf ihr ruht. Brillen, die noch nicht zu sehen waren, MUST NOT durch den Finger gefunden werden.

#### Scenario: Gesehen und angefasst
- **WHEN** eine Brille in der Lupe war und danach der Finger auf ihr ruht
- **THEN** ist sie gefunden

#### Scenario: Noch nie gesehen
- **WHEN** der Finger zufällig auf einer unentdeckten Brille ruht
- **THEN** geschieht nichts
