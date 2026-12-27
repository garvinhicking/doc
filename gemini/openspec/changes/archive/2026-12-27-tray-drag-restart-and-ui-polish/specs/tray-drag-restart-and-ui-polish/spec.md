# tray-drag-restart-and-ui-polish Specification

## ADDED Requirements

### Requirement: Sauberer Session-Neustart aus jeder Spielphase
`GameEngine.restartToSetup()` SHALL aus jeder aktiven Spielphase (`handoff`, `playing`, `victory`, `gallery`) deterministisch in die `'setup'`-Phase zurückkehren und dabei aktives Werkzeug, Sieges-Animation, aktive Popups sowie Pointer-Zustand vollständig zurücksetzen.

#### Scenario: Neustart setzt aktives Werkzeug, Popups und Sieges-Zustand zurück
- **WHEN** `engine.restartToSetup()` während `'playing'` oder `'victory'` mit aktivem Werkzeug aufgerufen wird
- **THEN** wechselt die Phase auf `'setup'`, `activeToolId` ist `null`, `popups` ist leer und `victory.active` ist `false`
