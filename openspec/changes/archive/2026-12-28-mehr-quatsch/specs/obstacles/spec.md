## MODIFIED Requirements

### Requirement: Hindernisse
Ab dem zweiten Patienten MUST manchmal, aber nicht immer, ein Hindernis vor dem Mund sein: Zigarette, Seifenblasenpfeife, langer Bart, Kaugummiblase, riesiger Lutscher, Quietscheente, Spaghetti, Partytröte, Zuckerwatte-Bart, Riesen-Marshmallow oder Schnorchel.

#### Scenario: Vielfalt
- **WHEN** viele Patienten erzeugt werden
- **THEN** kommt jedes Hindernis vor, und es gibt auch Patienten ohne Hindernis

#### Scenario: Passend
- **WHEN** ein Patient ein Hindernis hat
- **THEN** haben nur Erwachsene Zigarette oder Pfeife und nur Männer einen langen Bart

#### Scenario: Erster Patient
- **WHEN** das Spiel beginnt
- **THEN** hat der erste Patient kein Hindernis

## ADDED Requirements

### Requirement: Zuckerwatte
Der Zuckerwatte-Bart MUST sich abziehen lassen und SHALL sich unter Wasser auflösen.

#### Scenario: Wegbrausen
- **WHEN** die Brause lange genug auf die Zuckerwatte gehalten wird
- **THEN** ist sie geschmolzen und der Mund frei
