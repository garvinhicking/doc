# tool-trays Specification

## Purpose

Definiert die 4 umschaltbaren Werkzeug-Tabletts (je 6 Werkzeuge) mit Aktivieren/Leerslot-Zurücklegen, automatischer Tablett-Auswahl beim Fragezeichen-Hinweis sowie die 120Hz-kompatible mitbewegte Comic-Zahnarzt-Hand inklusive übertriebener Detailanimationen.

## Requirements

### Requirement: 4 umschaltbare Werkzeug-Tabletts mit Aktivieren und Leerslot-Zurücklegen
Das System SHALL alle 24 Werkzeuge auf 4 umschaltbaren Tabletts (je genau 6 Werkzeuge) bereitstellen. Das Antippen eines Werkzeugs MUST das Werkzeug aktivieren und seinen Slot als leeren Ablegeplatz hinterlassen; ein erneutes Antippen dieses leeren Slots MUST das Werkzeug zurücklegen.

#### Scenario: Werkzeug aufnehmen, wechseln und in den leeren Slot zurücklegen
- **WHEN** `tapToolSlot('drill')` aufgerufen wird, anschließend `tapToolSlot('toothbrush')` und danach erneut `tapToolSlot('toothbrush')`
- **THEN** ist zunächst `'drill'` aktiv, dann wechselt `activeToolId` auf `'toothbrush'`, und das erneute Antippen des leeren `'toothbrush'`-Slots setzt `activeToolId` zurück auf `null`

#### Scenario: Fragezeichen-Hilfe schaltet automatisch auf das passende Tablett
- **WHEN** Tablett `0` aktiv ist, der nächste offene Befund jedoch `'drill'` (Tablett `2`) benötigt und `engine.requestHint()` aufgerufen wird
- **THEN** wechselt `activeTrayIndex` automatisch auf `2` und der Hint markiert `'drill'`

### Requirement: 120Hz-Drag- und Tap-Bedienung mit aktivem Werkzeug und animierter Hand
Sobald ein Werkzeug aktiv ist, SHALL die Hand-Position allen Pointer-/Touch-Bewegungen (`pointer:move`, `pointer:drag`, `pointer:tap`) folgen, bei Nutzung die Animations-Intensität (`useIntensity`) hochfahren und 120Hz-Drag-Gesten über Zähne, Lippen, Zunge oder Bart proportional zur Reibstrecke (`segmentDistance`) auf die Behandlung anwenden.

#### Scenario: 120Hz-Schrubb-Drag heilt einen Zahn mit aktivem Werkzeug
- **WHEN** ein Patient ein `'cavity'` hat, die Vorbereitung abgeschlossen ist, `'drill'` aktiv aufgenommen wurde und eine 120Hz-Drag-Geste über den betroffenen Zahn gezogen wird
- **THEN** bewegt sich `handPosition` zum Zahn, `useIntensity` steigt auf `> 0.5`, der Bohrschritt schreitet proportional zur Drag-Strecke voran und schließt deterministisch ab
