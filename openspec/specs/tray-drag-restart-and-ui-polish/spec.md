# tray-drag-restart-and-ui-polish Specification

## Purpose

Spezifiziert das direkte 1-Zug-Ziehen von Werkzeugen vom Tablett auf den Mund, den sauberen Session-Neustart (`GameEngine.restartToSetup()`) über HUD & Praxis-Wand sowie das UI-Polishing.

## Requirements

### Requirement: Sauberer Session-Neustart aus jeder Spielphase
`GameEngine.restartToSetup()` SHALL aus jeder aktiven Spielphase (`handoff`, `playing`, `victory`, `gallery`) deterministisch in die `'setup'`-Phase zurückkehren und dabei aktives Werkzeug, Sieges-Animation, aktive Popups sowie Pointer-Zustand vollständig zurücksetzen.

#### Scenario: Neustart setzt aktives Werkzeug, Popups und Sieges-Zustand zurück
- **WHEN** `engine.restartToSetup()` während `'playing'` oder `'victory'` mit aktivem Werkzeug aufgerufen wird
- **THEN** wechselt die Phase auf `'setup'`, `activeToolId` ist `null`, `popups` ist leer und `victory.active` ist `false`
