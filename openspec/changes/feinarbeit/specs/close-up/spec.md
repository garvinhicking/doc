# Spec Delta

## Purpose

Heikle Handgriffe werden groß und punktgenau gespielt und üben Gründlichkeit, Feingefühl und Geduld.

## ADDED Requirements

### Requirement: Lupe öffnen
Setzt ein Kind bei einem heiklen Schritt das richtige Werkzeug an den Zahn, MUST sich die Lupe öffnen. Weglegen oder Tauschen des Werkzeugs MUST sie schließen, die geleistete Arbeit bleibt erhalten. Der Patient SHALL solange stillhalten.

#### Scenario: Öffnen
- **WHEN** der Bohrer an ein Loch gehalten wird
- **THEN** öffnet sich die Lupe für diesen Zahn

#### Scenario: Unterbrechen
- **WHEN** das Werkzeug mitten in der Arbeit weggelegt und später wieder angesetzt wird
- **THEN** geht es mit derselben Fläche weiter

### Requirement: Punktgenaue Fläche
Die Zahnfläche MUST aus kleinen Feldern bestehen. Nur Felder unter der Werkzeugspitze werden bearbeitet. Fertig ist der Schritt erst, wenn die ganze Fläche bearbeitet ist, bei „Leicht“ mit etwas Nachsicht.

#### Scenario: Nur eine Stelle
- **WHEN** die Bürste kurz an einer Stelle reibt
- **THEN** ist diese Stelle sauber und der Rest noch belegt

#### Scenario: Reste
- **WHEN** nur noch wenig Belag übrig ist
- **THEN** machen die Reste auf sich aufmerksam

### Requirement: Feingefühl beim Bohren
Der Bohrer MUST bei Dauerbetrieb heiß werden und dann pausieren, bis er abgekühlt ist. Keime im Loch SHALL vor der Spitze fliehen. Bohren im gesunden Zahn gilt als Patzer.

#### Scenario: Zu lange gebohrt
- **WHEN** der Bohrer ohne Pause läuft
- **THEN** wird er heiß, ruht und arbeitet nach dem Abkühlen weiter

### Requirement: Füllen ohne Kleckern
Die Füllung MUST in jedes Feld des Lochs. Wer an einer vollen Stelle bleibt oder daneben spritzt, kleckert, und das gilt als Patzer.

#### Scenario: Zu lange an einer Stelle
- **WHEN** die Füllung lange an derselben vollen Stelle bleibt
- **THEN** kleckert es

### Requirement: Keimjagd
Mit der Keim-Lupe MUST jeder schädliche Keim so lange angeleuchtet werden, bis er verschwindet. Hastige Bewegungen SHALL Keime aufscheuchen, losgelassene Keime erholen sich. Nützliche Bakterien mit Herz dürfen nicht länger angeleuchtet werden.

#### Scenario: Geduldig leuchten
- **WHEN** der Lichtpunkt ruhig auf einem Keim bleibt
- **THEN** schrumpft er und verschwindet

#### Scenario: Nützliche Bakterie
- **WHEN** eine nützliche Bakterie länger angeleuchtet wird
- **THEN** beschwert sie sich und bleibt da

### Requirement: Röntgenstelle suchen
Beim Röntgen MUST die entzündete Stelle durch Bewegen gefunden und kurz ruhig gehalten werden. Ein Signal SHALL schneller werden, je näher die Spitze ist.

#### Scenario: Gefunden
- **WHEN** die Spitze ruhig auf der entzündeten Stelle bleibt
- **THEN** ist die Aufnahme fertig

### Requirement: Ruhige Spritze
Beim Betäuben MUST die Spitze in einem langsam wandernden Kreis bleiben.

#### Scenario: Aus dem Kreis
- **WHEN** die Spitze den Kreis verlässt
- **THEN** ruht der Fortschritt, bis sie wieder im Kreis ist

### Requirement: Sterne statt Strafe
Nach jeder Feinarbeit MUST es ein bis drei Sterne geben, je nach Zahl der Patzer. Patzer MUST NOT den Fortschritt verringern oder Angst machen.

#### Scenario: Ohne Patzer
- **WHEN** eine Feinarbeit ohne Patzer endet
- **THEN** gibt es drei Sterne

### Requirement: Unsichtbare Keime
Unsichtbare Keime MUST mit Keim-Lupe und Spülwasser geheilt werden.

#### Scenario: Keime besiegen
- **WHEN** alle Keime verschwunden sind und gespült wurde
- **THEN** ist der Zahn geheilt
