## MODIFIED Requirements

### Requirement: Behandlungsziel
Jeder Patient MUST drei bis fünf verschiedene Probleme an verschiedenen Stellen haben, darunter mindestens je einen Zahn oben und unten. Sie werden beim ersten Öffnen des Mundes sichtbar. Der erste Patient eines Spiels SHALL Loch, Belag und ein weiteres leichtes Problem haben.

#### Scenario: Gültige Verteilung
- **WHEN** Patienten für viele Seeds erzeugt werden
- **THEN** hat jeder drei bis fünf verschiedene Probleme an verschiedenen Stellen und beide Kiefer kommen vor

#### Scenario: Abwechslung
- **WHEN** viele Patienten nacheinander behandelt werden
- **THEN** kommt jedes Problem vor

### Requirement: Belag behandeln
Zahnbelag MUST mit dieser Kette geheilt werden: schäumende Zahncreme, bürsten, ausspülen.

#### Scenario: Belag entfernen
- **WHEN** erst eingeschäumt, dann gebürstet und dann ausgespült wird
- **THEN** ist der Zahn geheilt

## ADDED Requirements

### Requirement: Fauler Zahn
Ein fauler Zahn MUST mit dieser Kette geheilt werden: betäuben, mit der Zahnzange ziehen, antibakteriell spülen, Ersatzzahn einsetzen.

#### Scenario: Zahn ersetzen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Abgebrochener Zahn
Ein abgebrochener Zahn MUST mit dieser Kette geheilt werden: trocknen, Kleber auftragen, Krone aufsetzen.

#### Scenario: Krönen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Zahnlücke
Eine Zahnlücke MUST mit dieser Kette geheilt werden: Kleber auftragen, Brücke einsetzen.

#### Scenario: Lücke schließen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Essensrest
Ein Essensrest zwischen den Zähnen MUST mit dieser Kette geheilt werden: mit dem Zieher herausholen, mit Zahnseide nachputzen.

#### Scenario: Rest entfernen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Wackelzahn
Ein Wackelzahn MUST mit dieser Kette geheilt werden: mit Zahnseide herausziehen, antibakteriell spülen.

#### Scenario: Neuer Zahn kommt
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Zahnfleischentzündung
Entzündetes Zahnfleisch MUST mit dieser Kette geheilt werden: mit dem Kratzer reinigen, antibakteriell spülen.

#### Scenario: Zahnfleisch beruhigen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Zahnstein
Zahnstein MUST mit dieser Kette geheilt werden: abkratzen, Zahncreme auftragen, bürsten.

#### Scenario: Zahnstein entfernen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Wurzelentzündung
Eine Wurzelentzündung MUST mit dieser Kette geheilt werden: röntgen, betäuben, bohren, ausspülen, abdichten.

#### Scenario: Wurzel retten
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Schräger Zahn
Ein schräger Zahn MUST mit dieser Kette geheilt werden: mit der Weitungszange Platz schaffen, Zahnspange einsetzen.

#### Scenario: Zahn gerade rücken
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Trockene Lippen
Trockene Lippen MUST mit dieser Kette geheilt werden: Mundcreme auftragen.

#### Scenario: Eincremen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Spröde Lippen
Spröde Lippen MUST mit dieser Kette geheilt werden: Hautfetzen abbürsten, Mundcreme auftragen.

#### Scenario: Glätten
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Belegte Zunge
Eine belegte Zunge MUST bei herausgestreckter Zunge mit Zungenreiniger und Spülbrause geheilt werden.

#### Scenario: Zunge im Mund
- **WHEN** Hilfe angefordert wird, die Zunge dran ist und noch im Mund liegt
- **THEN** zeigt sie auf die Anweisung "Zunge raus"

#### Scenario: Zunge reinigen
- **WHEN** die herausgestreckte Zunge gereinigt und abgespült wird
- **THEN** ist sie geheilt

### Requirement: Lippen bei jeder Mundstellung
Lippen MUST bei offenem und geschlossenem Mund behandelt werden können. Ein passendes Werkzeug auf den Lippen MUST NOT kitzeln oder erschrecken.

#### Scenario: Mund zu
- **WHEN** Mundcreme bei geschlossenem Mund auf trockene Lippen kommt
- **THEN** steigt der Fortschritt

### Requirement: Betäubung wirkt
Nach einer Spritze am richtigen Zahn SHALL unangenehmes Werkzeug an kranken Zähnen eine Weile keine Angst machen.

#### Scenario: Betäubt ziehen
- **WHEN** nach der Betäubung der Zahn gezogen wird
- **THEN** steigt die Angst nicht

### Requirement: Röntgenbild
Beim Röntgen MUST ein großes Röntgenbild neben dem Kopf erscheinen und bis zur Betäubung sichtbar bleiben.

#### Scenario: Bild ansehen
- **WHEN** das Röntgen abgeschlossen ist
- **THEN** bleibt das Bild mit der entzündeten Wurzel hängen, bis die Spritze gewirkt hat

### Requirement: Lippen und Zähne unterscheiden
Bei offenem Mund MUST nur der Lippenrand als Lippe gelten. Der Finger auf einem Zahn SHALL den Zahn treffen.

#### Scenario: Zahn bei kranken Lippen
- **WHEN** die Lippen die Bürste brauchen und der Finger auf einem Zahn liegt
- **THEN** wird nicht die Lippe behandelt
