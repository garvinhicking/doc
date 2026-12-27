## Context
Das Spiel muss reproduzierbar und ohne Browser prüfbar sein.
## Decisions
Vite baut TypeScript. Reine Zustandsübergänge erhalten Seed und Zeitwerte explizit. SVG, Pointer Events und Web Audio sitzen ausschließlich im Browseradapter.
## Risks
Kleine Displays und Touch-Gesten im Browser zusätzlich funktional prüfen.
