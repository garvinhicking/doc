# Spec Delta

## ADDED Requirements

### Requirement: Frucht im Hauptmenü
Immer wenn sich das Hauptmenü öffnet, MUST genau eine Figur von oben hereinfallen, mehrmals aufspringen, sich dabei drehen und verformen und seitlich aus dem Bild verschwinden. Figuren sind Melone, Erdbeere, Kiwi, Banane, Bonbon, Herz und die einzelnen Buchstaben H, M, P, Y, N, G und C, alle mit Augen. Zweimal hintereinander SHALL nicht dieselbe Figur kommen. Sie MUST keine Berührung abfangen. Wünscht das Gerät weniger Bewegung, SHALL sie ausbleiben.

#### Scenario: Flugbahn
- **WHEN** eine Figur auf einem beliebigen Bildschirm im Querformat fällt
- **THEN** springt sie mindestens zweimal auf, wird beim Aufprall flacher und breiter und ist nach höchstens sechs Sekunden seitlich draußen

#### Scenario: Zurück ins Hauptmenü
- **WHEN** ein Spiel verlassen wird
- **THEN** fällt im Hauptmenü wieder eine Figur

#### Scenario: Während des Falls
- **WHEN** ein Knopf hinter der Figur angetippt wird
- **THEN** reagiert er wie immer

### Requirement: Stimme im Hauptmenü
Zur Figur MUST eine zufällige Aufnahme aus `src/audio/Anfang` erklingen. Erlaubt der Browser noch keinen Ton, MUST sie mit der ersten Berührung erklingen, und im Hauptmenü fällt dazu noch eine Figur, falls gerade keine unterwegs ist.

#### Scenario: Erster Besuch
- **WHEN** der Browser Ton erst nach einer Berührung erlaubt
- **THEN** erklingt die Aufnahme bei der ersten Berührung, auch wenn sie das Spiel startet
