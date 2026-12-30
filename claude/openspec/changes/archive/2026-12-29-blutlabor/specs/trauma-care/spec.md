# Spec Delta

## ADDED Requirements

### Requirement: Labortisch
Am Tisch neben dem Patienten MUST es vier Aufgaben geben: Fett-Taxis (schleudern, dann nach Größe einparken), Blutsenkung (Uhr vordrehen, dann ablesen, wie weit die Zellen gesunken sind), Blutzucker (Hände waschen, Streifen einstecken, Tropfen auftupfen, warten) und Teststreifen (eintauchen, warten, Farben vergleichen). Sie MUST NOT Werte als gut oder schlecht bewerten.

#### Scenario: Blutzucker
- **WHEN** der Finger noch klebrig von Marmelade ist
- **THEN** muss er zuerst gewaschen werden

#### Scenario: Blutsenkung
- **WHEN** die Uhr vorgedreht wird
- **THEN** sinken die Zellen langsam nach unten

## MODIFIED Requirements

### Requirement: Unfälle
Jeder Patient MUST einen lustigen Unfallhergang nennen. Es SHALL mindestens diese Verletzungen geben: Knochenbruch, Schnittwunde, Kaktusstacheln, Verbrennung, Muskelriss, Beule, ausgekugelte Schulter, Finger in der Flasche. Dazu SHALL es Blutabnehmen, Reflexprüfung, Blutdruck, Ultraschall, EKG, Sauerstoffmessung und CT geben, am Labortisch Fett-Taxis, Blutsenkung, Blutzucker und Teststreifen. Darstellungen MUST NOT Blut oder offene Wunden zeigen.

#### Scenario: Neuer Patient
- **WHEN** ein Patient hereinkommt
- **THEN** erzählt er, was passiert ist, und die verletzten Stellen sind zu sehen
