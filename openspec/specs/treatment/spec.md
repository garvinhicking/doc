# treatment Specification

## Purpose

Ein kompletter erster Fall verbindet Mundpflege und spielerisches Ausprobieren.

## Requirements

### Requirement: Instrumente
Bürste, Zahnpasta, Brause, Sauger und Fremdkörperzieher MÜSSEN (SHALL) per Tippen und Ziehen funktionieren.

#### Scenario: Instrumente im Spiel
- **WHEN** ein Gerät gewählt wird
- **THEN** bleibt sein Platz zum Zurücklegen frei und nur bei Benutzung erscheinen animierte Hand, Geräusch und Effekt

### Requirement: Behandlung
Zahnzahl, Prozentanzeige und Hilfe MÜSSEN (SHALL) dem Fall folgen.

#### Scenario: Behandlung im Spiel
- **WHEN** das Fragezeichen gedrückt wird
- **THEN** blinken das offene Ziel und das nächste Werkzeug, Teilfortschritt bleibt erhalten

### Requirement: Unfug
Fehler MÜSSEN (SHALL) ohne Verletzung oder Niederlage spielerische Reaktionen auslösen.

#### Scenario: Unfug im Spiel
- **WHEN** Wasser ins Gesicht kommt oder wiederholt falsch behandelt wird
- **THEN** tropft Wasser beziehungsweise schließt die Figur den Mund und lässt sich beruhigen

### Requirement: Jubel
Die Figur MUSS (SHALL) für jeden geheilten Zahn Freude zeigen.

#### Scenario: Jubel im Spiel
- **WHEN** alle Aufgaben erfüllt sind
- **THEN** erscheinen Konfetti, Discokugel, strahlende Zähne und jubelnde Arme genau einmal pro Fall
