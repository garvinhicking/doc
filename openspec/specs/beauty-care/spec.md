# beauty-care Specification

## Purpose

Beschreibt Wünsche, Missgeschicke und Werkzeuge des Schönheitschirurgen samt Ton und Leitplanken.

## Requirements

### Requirement: Aufgaben
Es SHALL mindestens geben: Nasen-Tausch, Ohren nach Wahl, Popo-Kinn, verrutschtes Gesicht, festgefrorene Grimasse, Augenbrauen-Flucht, Zurück zum Original, Gesicht straffen, Narbe sowie Enthaaren von Achseln, Beinen, Armen und Monobraue. Jede Aufgabe MUST für sich allein lösbar sein.

#### Scenario: Neue Kundschaft
- **WHEN** jemand in die Praxis kommt
- **THEN** nennt er einen Quatschwunsch oder ein Missgeschick, und die passende Stelle fällt auf

### Requirement: Das Gesicht verändert sich
Was gewählt oder umgebaut wurde, MUST in Übersicht und Fest zu sehen sein, bis der Besuch endet.

#### Scenario: Rüssel
- **WHEN** beim Nasen-Tausch der Rüssel gewählt und eingesetzt wurde
- **THEN** feiert die Kundschaft mit Rüssel

#### Scenario: Nächster Besuch
- **WHEN** der nächste Besuch beginnt
- **THEN** hat die neue Kundschaft ihr eigenes, unverändertes Gesicht

### Requirement: Teile nach Wahl
Beim Nasen-Tausch und bei den Ohren MUST es je vier alberne Teile zur Wahl geben. Alte Teile SHALL sich ohne Wunde abdrehen lassen wie ein Schraubdeckel.

#### Scenario: Nase wählen
- **WHEN** die alte Nase abgedreht ist
- **THEN** stehen vier neue Nasen zur Wahl, darunter Rüssel und Steckdose

### Requirement: Gesicht straffen
Beim Straffen MUST die Haut hinter die Ohren gezogen, mit dem Falten-Tacker befestigt, der Überschuss zur Schleife gebunden und das Ergebnis durch Lachen geprüft werden. Je stärker gezogen wird, desto höher MUST Brauen und Mundwinkel rutschen. Zu starker Zug MUST NOT den Schritt verhindern.

#### Scenario: Fester gezogen
- **WHEN** der Zug zunimmt
- **THEN** wandern Brauen und Mundwinkel sichtbar nach oben

#### Scenario: Zu straff
- **WHEN** der Zug das grüne Feld überschreitet
- **THEN** schnalzt die Haut mit einem Knall zurück und hält danach trotzdem

### Requirement: Tackern ohne Vorbild
Der Falten-Tacker MUST als übergroßes Quatschgerät erscheinen und sichtbar nur gummiartige Haut greifen, ohne Blut, Wunde oder Schmerz. Danach MUST der Zettel sagen, dass echte Tacker nur für Papier sind.

#### Scenario: Geschafft
- **WHEN** das Gesicht gestrafft ist
- **THEN** steht auf dem Zettel, dass echte Tacker nur für Papier sind

### Requirement: Enthaaren
Beim Enthaaren MUST erst Wachs aufgetragen, dann ein Streifen angedrückt und dann abgezogen werden. Wird der Streifen zu früh losgelassen, SHALL er zurückschnappen und am Arzt kleben. Haare MUST NOT als eklig oder falsch gelten.

#### Scenario: Zu zaghaft
- **WHEN** der Streifen beim Abziehen zu früh losgelassen wird
- **THEN** klebt er wieder fest, ein Spruch kommt, und es kann neu gezogen werden

#### Scenario: Monobraue
- **WHEN** der Streifen in der Mitte der Monobraue abgezogen ist
- **THEN** hat die Kundschaft bis zum Ende des Besuchs zwei Brauen

### Requirement: Narben
Eine Narbe MUST erst eingecremt und massiert werden. Danach MUST die Wahl zwischen Aufhellen und mindestens drei Verzierungen bestehen, alle Ergebnisse MUST gleich gut sein. Das Spiel SHALL sagen, dass Narben verblassen, aber bleiben dürfen, und dass sie Sonnenschutz brauchen.

#### Scenario: Verzieren
- **WHEN** die Verzierung „Blitz“ gewählt wird
- **THEN** ist der Blitz bis zum Ende des Besuchs zu sehen

#### Scenario: Aufhellen
- **WHEN** Aufhellen gewählt wird
- **THEN** ist die Narbe blass, aber noch zu erkennen

### Requirement: Ironischer Ton
Texte MUST ironisch sein dürfen, aber nur über Schönheitswahn, Preise, Werbung und den Arzt. Kein Text MUST einen Körper, ein Gewicht, ein Alter oder eine Hautfarbe abwerten oder ein Ergebnis schöner als das vorige nennen. Jeder Witz SHALL auch ohne die Anspielung verständlich bleiben.

#### Scenario: Alle Texte
- **WHEN** alle Texte des Berufs geprüft werden
- **THEN** enthält keiner ein Wort aus der Sperrliste, etwa „hässlich“, „fett“, „abnehmen“ oder „Makel“

### Requirement: Nur für Erwachsene
Gesicht straffen und Enthaaren MUST nur bei erwachsener Kundschaft vorkommen. Kinder SHALL nur Quatschwünsche, Missgeschicke und Narben haben.

#### Scenario: Kind als Kundschaft
- **WHEN** ein Kind in die Praxis kommt
- **THEN** ist keine Aufgabe zum Straffen oder Enthaaren dabei

### Requirement: Wechselnde Schlussspiele
Hat der Beruf mehrere Schlussspiele, MUST nach jedem Besuch genau eines folgen. Wurde noch keines gespielt, SHALL es die Falten-Flucht sein. Ein gerade gespieltes MUST erst wiederkommen, wenn die meisten anderen dran waren, und nie zweimal nacheinander.

#### Scenario: Zweiter Besuch
- **WHEN** der zweite Besuch endet
- **THEN** folgt ein anderes Schlussspiel als nach dem ersten

#### Scenario: Einzeln üben
- **WHEN** ein Schlussspiel in „Alle Puzzles“ geöffnet wird
- **THEN** beginnt genau dieses
