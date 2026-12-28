## ADDED Requirements

### Requirement: Saubere Zähne zum Schluss
Sind alle Probleme geheilt, MUST als letzter Schritt der ganze Mund gesäubert werden. Leicht verfärbte Zähne MUST geputzt, stark verfärbte gebleicht werden. Kinder MUST NOT gebleicht werden. Danach MUST jeder Zahn außer Goldzähnen weiß sein, und erst dann wird gefeiert.

#### Scenario: Leicht verfärbt
- **WHEN** der letzte kranke Zahn geheilt ist und die Zähne nur leicht verfärbt sind
- **THEN** verlangt das Spiel die Bürste für alle Zähne

#### Scenario: Stark verfärbt
- **WHEN** der letzte kranke Zahn eines Erwachsenen mit stark verfärbten Zähnen geheilt ist
- **THEN** verlangt das Spiel die Bleaching-Lampe

#### Scenario: Übung
- **WHEN** in „Alle Puzzles“ ein anderes Zahnproblem geheilt ist
- **THEN** ist die Übung ohne diesen Schritt geschafft
