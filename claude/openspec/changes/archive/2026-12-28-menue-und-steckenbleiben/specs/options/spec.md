## ADDED Requirements

### Requirement: Zurück ins Hauptmenü
Während des Spiels MUST in den Optionen ein Knopf ins Hauptmenü führen. Weil der Besuch dabei endet, MUST er erst nach einer Rückfrage wirken. Im Hauptmenü SHALL der zuletzt gespielte Beruf und die Schwierigkeit vorausgewählt sein, beides MUST sich dort ändern lassen. Fotos auf dem Weg ins Album MUST vorher ankommen. Gehen Fotos verloren, MUST die Rückfrage das sagen. Ein Doppeltipp MUST NOT als Antwort gelten.

#### Scenario: Schwierigkeit umstellen
- **WHEN** im Spiel „Hauptmenü“ gewählt und bestätigt wird
- **THEN** erscheint das Startbild mit demselben Beruf, und die Schwierigkeit lässt sich neu wählen

#### Scenario: Aus Versehen getippt
- **WHEN** „Hauptmenü“ nur einmal angetippt und danach „Fertig“ gewählt wird
- **THEN** geht das Spiel an derselben Stelle weiter

#### Scenario: Auf dem Startbild
- **WHEN** die Optionen vom Startbild aus geöffnet werden
- **THEN** ist der Knopf nicht zu sehen
