## Entscheidungen

Vite injiziert Buildnummer und ISO-Datum über globale Konstanten. Ohne gesetzte
Umgebungsvariablen verwendet der lokale Build `dev` und das aktuelle UTC-Datum.
Panelpositionen werden nur für die aktuelle Spielansicht gehalten; ein neuer
Patient setzt die markuppositionsabhängigen Ausgangswerte wieder her.

Ein gemeinsamer Pointer-Handler behandelt ausschließlich Elemente mit
`.panel-handle`. Werkzeug-, Lampen- und Zahninteraktionen bleiben unverändert.

## Risiken

Auf sehr kleinen Displays können verschobene Panels Inhalte überdecken. Der
Handle ist deshalb klein, aber kontrastreich und mit `touch-action: none`
ausgestattet; ein erneuter Ansichtsaufbau stellt die Standardposition wieder her.
