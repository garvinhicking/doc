# treatment Specification

## Purpose

Regelt, welche Zahnprobleme ein Patient hat und in welcher Reihenfolge welche Werkzeuge sie heilen.

## Requirements

### Requirement: Behandlungsziel
Jeder Patient MUST drei bis fünf verschiedene Probleme an verschiedenen Stellen haben, darunter mindestens je einen Zahn oben und unten. Sie werden beim ersten Öffnen des Mundes sichtbar. Der erste Patient eines Spiels SHALL Loch, Belag und ein weiteres leichtes Problem haben.

#### Scenario: Gültige Verteilung
- **WHEN** Patienten für viele Seeds erzeugt werden
- **THEN** hat jeder drei bis fünf verschiedene Probleme an verschiedenen Stellen und beide Kiefer kommen vor

#### Scenario: Abwechslung
- **WHEN** viele Patienten nacheinander behandelt werden
- **THEN** kommt jedes Problem vor

### Requirement: Loch behandeln
Ein Loch MUST mit dieser Kette geheilt werden: bohren, ausspülen, trocknen, Füllung einsetzen. Jeder Schritt braucht Zeit am Zahn.

#### Scenario: Richtige Reihenfolge
- **WHEN** alle Schritte in der richtigen Reihenfolge abgeschlossen werden
- **THEN** ist der Zahn geheilt

#### Scenario: Werkzeug absetzen
- **WHEN** das Werkzeug vor Abschluss eines Schritts abgesetzt wird
- **THEN** bleibt der erreichte Fortschritt erhalten

#### Scenario: Falscher Schritt
- **WHEN** am kranken Zahn ein Werkzeug benutzt wird, das gerade nicht dran ist
- **THEN** gibt es keinen Fortschritt und einen freundlichen Hinweis, aber keine Angst

### Requirement: Belag behandeln
Zahnbelag MUST mit dieser Kette geheilt werden: schäumende Zahncreme, bürsten, ausspülen.

#### Scenario: Belag entfernen
- **WHEN** erst eingeschäumt, dann gebürstet und dann ausgespült wird
- **THEN** ist der Zahn geheilt

### Requirement: Nachsicht beim Zielen
Kranke Zähne SHALL die Werkzeugspitze anziehen. Kurzes Abrutschen und Weiterhalten nach einem fertigen Schritt MUST NOT bestraft oder bemängelt werden.

#### Scenario: Finger direkt auf dem Zahn
- **WHEN** der Finger statt der Werkzeugspitze auf der Mitte eines kranken Zahns liegt
- **THEN** wird dieser Zahn behandelt

#### Scenario: Weiterhalten nach Erfolg
- **WHEN** ein Schritt fertig ist und das Werkzeug weiter am Zahn bleibt
- **THEN** kommt kein Fehlerhinweis

#### Scenario: Abrutschen
- **WHEN** der Bohrer kurz auf einen gesunden Nachbarzahn rutscht
- **THEN** gibt es keine Abwehrreaktion

### Requirement: Nasse Zähne
Fließender Speichel MUST Trocknen und Füllen an unteren Zähnen verlangsamen, aber nicht verhindern.

#### Scenario: Sabber stört
- **WHEN** ein unterer Zahn bei fließendem Speichel getrocknet wird
- **THEN** geht es langsamer als nach dem Schlucken und das Spiel weist darauf hin

### Requirement: Wissen nebenbei
Nach jedem geheilten Zahn SHALL ein kurzer, wahrer Satz zur Zahngesundheit erscheinen.

#### Scenario: Zahn geheilt
- **WHEN** ein Zahn geheilt ist
- **THEN** erscheint ein anderer Satz als beim Zahn davor

### Requirement: Flucht der Keime
Ist ein Loch ausgebohrt, SHALL der Keim sichtbar fliehen, auf wechselnde Art.

#### Scenario: Keim verliert sein Loch
- **WHEN** der Bohrschritt endet
- **THEN** flieht der Keim anders als beim vorigen Mal

### Requirement: Falsche Anwendung
Ein unangenehmes Werkzeug an Auge, Nase, Haut oder gesundem Zahn MUST eine Abwehrreaktion auslösen: Kopf wegdrehen, Augen oder Mund schließen oder Kopf schütteln. Nach einer Reaktion SHALL eine kurze Schonzeit gelten.

#### Scenario: Bohrer am Auge
- **WHEN** der Bohrer an ein Auge gehalten wird
- **THEN** kneift der Patient die Augen zu, dreht den Kopf weg und die Angst steigt

#### Scenario: Wasser ins Gesicht
- **WHEN** Wasser auf das Gesicht gespritzt wird
- **THEN** schließt der Patient Augen und Mund und es tropft eine Weile

#### Scenario: Kitzeln
- **WHEN** ein weiches Werkzeug die Nase oder Haut berührt
- **THEN** lacht der Patient, ohne dass die Angst steigt

### Requirement: Immer lösbar
Jede Behandlung MUST jederzeit zu Ende geführt werden können. Es gibt kein Verlieren.

#### Scenario: Automatisch spielen
- **WHEN** ein automatischer Spieler nur dem Hilfe-Hinweis folgt
- **THEN** heilt er den Patienten bei jedem getesteten Seed in höchstens sieben Minuten Spielzeit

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
Eine Zahnlücke MUST mit dieser Kette geheilt werden: Kleber auftragen, Brücke als Minispiel zusammensetzen.

#### Scenario: Lücke schließen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Essensrest
Ein Essensrest zwischen den Zähnen MUST mit dieser Kette geheilt werden: mit dem Zieher herausholen, mit Zahnseide nachputzen.

#### Scenario: Rest entfernen
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Wackelzahn
Ein Wackelzahn MUST mit dieser Kette geheilt werden: mit Zahnseide herausziehen, antibakteriell spülen. Er MUST nur bei Kindern vorkommen, denn nur Milchzähne wachsen nach.

#### Scenario: Neuer Zahn kommt
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

#### Scenario: Erwachsene
- **WHEN** ein Erwachsener kommt
- **THEN** hat er keinen Wackelzahn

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
Ein schräger Zahn MUST mit dieser Kette geheilt werden: mit der Weitungszange Platz schaffen, Zahnspange als Minispiel mit Gummis einsetzen.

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

### Requirement: Blaubeerflecken
Ein Zahn mit Blaubeerflecken MUST mit dieser Kette sauber werden: abbrausen, einschäumen, putzen. Das Spiel MUST NOT Blaubeeren als ungesund darstellen.

#### Scenario: Wieder weiß
- **WHEN** alle Schritte in dieser Reihenfolge abgeschlossen werden
- **THEN** ist das Problem geheilt

### Requirement: Zeit für jeden Schritt
Jeder Schritt MUST lange genug dauern, um seine Wirkung zu erleben: Bohren, Füllen, Kratzen und Bürsten etwa eine Viertelminute, alles Übrige etwa fünf bis zehn Sekunden. Die Dauer MUST in allen Stufen gleich sein.

#### Scenario: Sehr leicht
- **WHEN** derselbe Schritt bei „Sehr leicht“ und bei „Leicht“ gleich gut ausgeführt wird
- **THEN** dauert er gleich lang

### Requirement: Spröde Lippen sehen aus wie Haut
Spröde und trockene Stellen MUST genau auf den Lippen liegen, bei offenem und geschlossenem Mund und jeder Stimmung, und wie blasse, lose Haut aussehen.

#### Scenario: Mund geht auf
- **WHEN** der Mund mit spröden Lippen auf- oder zugeht
- **THEN** wandern die Hautfetzen mit den Lippen mit

### Requirement: Besondere Zahnprobleme
Diese Probleme lustiger Patienten MUST mit festen Ketten geheilt werden. Möhre: herausziehen, bürsten. Gräte: herausziehen, spülen. Eiszapfen: auftauen. Holzzahn: ziehen, Kleber, Goldkrone. Eckzahn: abspülen, Kleber, neue Spitze eindrehen.

#### Scenario: Eiszapfen
- **WHEN** der Eiszapfen ganz aufgetaut ist
- **THEN** ist der Zahn geheilt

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

### Requirement: Der Biss klemmt
Ein Zahn, der beim Zubeißen zuerst anstößt, MUST mit der Bissprobe geheilt werden.

#### Scenario: Geheilt
- **WHEN** die Bissprobe geschafft ist
- **THEN** ist der Zahn gesund
