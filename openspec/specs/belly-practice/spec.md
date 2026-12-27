# belly-practice Specification

## Purpose

Beschreibt die Praxis des Gastroenterologen: welche Bauchprobleme es gibt, wie sie untersucht und behandelt werden und wie es danach ins Rennen geht.

## Requirements

### Requirement: Bauchprobleme
Jeder Patient MUST mit ein bis drei Bauchproblemen kommen, die sich nicht widersprechen. Zur Auswahl SHALL mindestens stehen: Blähbauch, verschluckter Gegenstand, Sodbrennen, Verstopfung und Bauchgrummeln. Zwei Patienten nacheinander MUST sich unterscheiden.

#### Scenario: Neuer Patient
- **WHEN** ein Patient kommt
- **THEN** nennt er seine Beschwerden auf lustige Weise, und jede ist behandelbar

### Requirement: Untersuchen
Das Stethoskop MUST je nach Stelle am Bauch andere Geräusche hören lassen und zeigen, wo das Problem sitzt. Das Röntgenbild MUST Verschlucktes sichtbar machen.

#### Scenario: Spielfigur verschluckt
- **WHEN** der Bauch mit verschlucktem Gegenstand geröntgt wird
- **THEN** ist der Gegenstand im Magen zu erkennen

### Requirement: Behandeln
Jedes Problem MUST mit eigenen Handgriffen zu lösen sein: Pupse herausmassieren und messen, Verschlucktes mit der Angel holen, Magensäure mit Schaum löschen, Verstopfung mit Pflaumen und Bauchkreisen lösen, Grummeln mit der Wärmflasche beruhigen. Falsche Werkzeuge MUST NOT schaden und SHALL witzige Reaktionen auslösen.

#### Scenario: Blähbauch
- **WHEN** der Bauch im Uhrzeigersinn massiert wird
- **THEN** entweichen Pupse, das Messgerät schlägt aus und der Bauch wird flacher

#### Scenario: Immer lösbar
- **WHEN** Schritt für Schritt der Hilfe gefolgt wird
- **THEN** sind alle Probleme gelöst

### Requirement: Rennen als Höhepunkt
Sind alle Bauchprobleme gelöst, MUST die Kamerafahrt „Ass Zero“ folgen. Vor dem Start SHALL eine kurze Vorbereitung stehen: Po-Backen auseinander, Gleitgel, Kameralicht an.

#### Scenario: Letztes Problem gelöst
- **WHEN** das letzte Bauchproblem gelöst ist
- **THEN** beginnt die Vorbereitung und danach das Rennen
