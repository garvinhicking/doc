# wrinkle-chase Specification

## Purpose

Beschreibt das Minispiel Falten-Flucht, bei dem freche Falten durch das Gesicht eines Mopses gejagt werden.

## Requirements

### Requirement: Schlussspiel
Nach der letzten Aufgabe eines Besuchs MUST ein Schlussspiel folgen, beim ersten Besuch die Falten-Flucht. Sie SHALL etwa 45 Sekunden dauern und MUST immer mit mindestens einem Stern enden.

#### Scenario: Nichts getan
- **WHEN** niemand streicht
- **THEN** endet die Falten-Flucht trotzdem mit einem Stern

### Requirement: Falten treiben
Streichen MUST eine Falte in Streichrichtung vor sich herschieben. Wird sie hinter ein Ohr geschoben, MUST sie zählen und verschwinden. Schnelle Finger MUST genauso wirken wie langsame.

#### Scenario: Hinters Ohr
- **WHEN** eine Falte über den Rand hinter dem Ohr geschoben wird
- **THEN** gibt es Punkte, und eine neue Falte taucht auf

### Requirement: Falten ploppen weg
Wird eine Falte nur gedrückt statt gestrichen, MUST sie verschwinden und an einer anderen Stelle wieder auftauchen. Das MUST NOT Punkte kosten.

#### Scenario: Draufgedrückt
- **WHEN** eine Falte angetippt wird, ohne zu streichen
- **THEN** ploppt sie an einer anderen Stelle des Gesichts wieder auf

### Requirement: Falten zusammenschieben
Treffen sich zwei Falten beim Schieben, MUST daraus eine größere werden, höchstens dreifach. Sie MUST mehr zählen als ihre Teile einzeln. Losgelassene Falten SHALL langsam an ihren Platz zurückrutschen.

#### Scenario: Doppelfalte
- **WHEN** eine Falte in eine andere geschoben und dann hinters Ohr gebracht wird
- **THEN** gibt es mehr Punkte als für beide einzeln

### Requirement: Mehrere Finger
Mehrere Finger gleichzeitig MUST zählen, damit zwei Kinder zusammen spielen können.

#### Scenario: Zwei Seiten
- **WHEN** zwei Finger zwei verschiedene Falten schieben
- **THEN** bewegen sich beide

### Requirement: Sir Knautsch will sie zurück
Das Gesicht MUST einem Mops gehören, nicht einem Menschen. Am Ende MUST er alle Falten zurückbekommen und sich darüber freuen.

#### Scenario: Ende
- **WHEN** die Zeit um ist
- **THEN** ploppen alle Falten zurück, und Sir Knautsch ist zufrieden

### Requirement: Zufall
Der Ablauf MUST aus einem Zufallswert entstehen und mit demselben Wert und denselben Eingaben gleich sein.

#### Scenario: Gleicher Wert
- **WHEN** zwei Spiele mit gleichem Wert und gleichen Eingaben laufen
- **THEN** sind sie zu jedem Zeitpunkt gleich
