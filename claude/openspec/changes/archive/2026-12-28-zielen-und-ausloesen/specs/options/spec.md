## ADDED Requirements

### Requirement: Erst zielen, dann auslösen
Die Optionen MUST einen Schalter „Zielknopf“ haben, der ab Werk aus ist und gemerkt wird. Ist er aus, MUST das Werkzeug wie bisher bei Berührung arbeiten. Ist er an, MUST ein Finger das Werkzeug nur führen, und es MUST genau so lange arbeiten, wie der Zielknopf gedrückt ist. Dann zählt allein die Stelle unter der Spitze, sie SHALL mit einem Fadenkreuz markiert sein. Maus, bloßer Finger, Rennen und Minispiele MUST NOT den Knopf brauchen.

#### Scenario: Ring platzieren
- **WHEN** mit Zielknopf ein Ring über Nase und Ohr geführt wird
- **THEN** wird nichts gestochen, bis der Knopf gedrückt wird, und dann genau an der Spitze

#### Scenario: Zwei Finger
- **WHEN** ein Finger zielt und ein zweiter den Knopf hält, während der erste sich bewegt
- **THEN** arbeitet das Werkzeug die ganze Zeit an der Spitze, bis der Knopf losgelassen wird

#### Scenario: Nacheinander mit einer Hand
- **WHEN** der zielende Finger abhebt und danach den Knopf drückt
- **THEN** ist das Werkzeug liegen geblieben und arbeitet dort

#### Scenario: Ausgeschaltet
- **WHEN** der Schalter aus ist
- **THEN** ist kein Zielknopf zu sehen, und das Werkzeug arbeitet beim Berühren

### Requirement: Platz des Zielknopfs
Der Zielknopf SHALL nur zu sehen sein, solange ein Werkzeug in der Hand ist und gebraucht werden kann. Er MUST sich an einem Griff an jede Stelle des Bildschirms schieben lassen und dort auch nach einem Neuladen liegen. Er MUST NOT die Knöpfe in der Ecke verdecken oder den Bildschirm verlassen. Zweimaliges Antippen des Griffs SHALL ihn zurücklegen. Verschieben MUST NOT das Werkzeug auslösen.

#### Scenario: Nach rechts geschoben
- **WHEN** der Knopf am Griff auf die rechte Seite gezogen und die Seite neu geladen wird
- **THEN** liegt er wieder rechts

### Requirement: Handgriff beim Auslösen
Beim Druck auf den Zielknopf MUST jedes Werkzeug sichtbar die Bewegung machen, die zu seiner echten Bedienung passt, auch wenn es nichts trifft. Der Knopf SHALL diesen Handgriff benennen.

#### Scenario: Ohne Treffer
- **WHEN** der Zielknopf mit einem Werkzeug über einer leeren Stelle gedrückt wird
- **THEN** bewegt es sich trotzdem wie beim Arbeiten

### Requirement: Arm von rechts
Arbeitet das Werkzeug in der rechten Bildschirmhälfte, MUST der Arm von rechts kommen, bei jedem Handversatz und in jeder Bedienungsart. Um die Mitte herum SHALL er nicht hin und her springen.

#### Scenario: Handversatz „Rechts“
- **WHEN** „Rechts“ gewählt ist und das Werkzeug aus der linken in die rechte Bildschirmhälfte wandert
- **THEN** wechselt der Arm von links nach rechts
