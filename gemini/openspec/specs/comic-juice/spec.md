# comic-juice Specification

## Purpose

Spezifiziert das deterministische Comic-Onomatopoesie-Popup-System, das bildwiederholraten-unabhängige Squash-&-Stretch-Bounce des Patienten sowie die validierte Live-Polaroid-Schnappschuss-Aufnahme für die Praxis-Wand.

## Requirements

### Requirement: Deterministische Comic-Onomatopoesie-Popups
Die Headless-Engine SHALL bei prägnanten Spielereignissen (Heilung, Goldzahn, Behandlungsschritt, Hindernis-Entfernung, Lampen-Bereitschaft, Lätzchen, Löwenbrüllen, Katzenschnurren und Streich-/Fehlanwendungen) deterministische Comic-Lautmalerei-Popups erzeugen, deren Lebenszyklus, `easeOutBack`-Skalierung, Transparenz und Obergrenze (`MAX_ACTIVE_POPUPS`) vollständig in `src/core/comicPopups.ts` simuliert werden.

#### Scenario: Heilung erzeugt Comic-Popup und blendet deterministisch aus
- **WHEN** ein Zahn erfolgreich geheilt wird und anschließend `tick(dtMs)` über mehr als die Popup-Lebensdauer fortschreitet
- **THEN** entsteht ein sichtbares Comic-Popup am behandelten Element, steigt mit elastischer Pop-In-Skalierung sanft auf und wird nach Ablauf seiner Lebensdauer vollständig entfernt

#### Scenario: 120Hz-Drag-Entprellung und Obergrenze
- **WHEN** innerhalb von 100 ms zahlreiche Fehlanwendungen oder Aktionen in schneller Folge eintreten
- **THEN** verhindert das Cooldown-Debouncing Popup-Spam und die Anzahl gleichzeitig aktiver Popups überschreitet niemals `MAX_ACTIVE_POPUPS`

### Requirement: Federndes Squash-&-Stretch-Gesichts-Bounce
Der `PatientController` SHALL eine bildwiederholraten-unabhängige `bounceEnergy` (`0..1`) im `FaceAnimationState` bereitstellen, die bei Heilungen, Brüllen, Lätzchen-Anlegen oder Schreckreaktionen ausgelöst wird und deterministisch auf `0` abklingt, sodass der Kopf im Ruhezustand unverzerrt (`scale = 1`) bleibt.

#### Scenario: Bounce klingt bei 60Hz und 120Hz identisch ab
- **WHEN** `triggerBounce(1)` ausgelöst wird und einmal mit `16.666ms`-Schritten (60Hz) sowie einmal mit `8.333ms`-Schritten (120Hz) jeweils 600 ms simuliert werden
- **THEN** klingt `bounceEnergy` in beiden Fällen identisch gegen `0` ab

### Requirement: Live-Polaroid-Schnappschuss für die Praxis-Wand
`SessionManager` und `GameEngine` SHALL es erlauben, einem frisch angelegten `PolaroidEntry` nachträglich eine validierte Bild-Data-URL (`png`, `jpeg` oder `webp`) über `attachPolaroidThumbnail(polaroidId, dataUrl)` anzuheften, sodass die Praxis-Wand das echte geheilte Patienten-Porträt anzeigt und unsichere URLs abweist.

#### Scenario: Gültige Bild-Data-URL wird gespeichert, unsichere URL abgewiesen
- **WHEN** `attachPolaroidThumbnail(id, 'data:image/jpeg;base64,...')` aufgerufen wird
- **THEN** wird `thumbnailDataUrl` am passenden Polaroid gespeichert und ein Event ausgelöst, während `javascript:`- oder fremde URLs abgelehnt werden
