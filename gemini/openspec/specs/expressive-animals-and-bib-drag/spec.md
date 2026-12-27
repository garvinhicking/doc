# expressive-animals-and-bib-drag Specification

## Purpose

Spezifiziert das sichtbare Lätzchen-Drag-&-Drop (`bib.draggingPosition`) mit Hals-Einrasten und Zurückschnappen sowie artgerechte 3-Ton-Tier-Schnauzen und ausdrucksstarke Comic-Mimik (`tickled`, `angry`, `scared`, `sad`, nasse Haarsträhnen).

## Requirements

### Requirement: Headless Lätzchen-Drag mit Ziel-Einrasten und Zurückschnappen
`PracticeRoomState` SHALL beim Ziehen eines noch nicht angelegten Lätzchens ab `BIB_TRAY_POSITION` die Live-Position in `bib.draggingPosition` verfolgen, das Lätzchen beim Erreichen von `BIB_NECK_POSITION` (Radius ≤ 210 px) dauerhaft anlegen (`attached = true`, `draggingPosition = null`) und bei vorzeitigem Loslassen (`endDrag()`) sauber zurück auf das Tablett schnappen (`draggingPosition = null`, `attached = false`).

#### Scenario: Ziehen bis zum Hals legt das Lätzchen an
- **WHEN** ein Drag am Lätzchen-Tablett startet, über eine Zwischenposition zum Hals (`BIB_NECK_POSITION`) bewegt wird
- **THEN** meldet die Zwischenposition `bib.draggingPosition` nahe dem Finger (`attached = false`) und beim Erreichen des Halses wird `bib.attached = true` sowie `bib.draggingPosition = null`

#### Scenario: Vorzeitiges Loslassen schnappt das Lätzchen zurück
- **WHEN** ein Lätzchen-Drag mitten auf dem Bildschirm über `endDrag()` beendet wird
- **THEN** bleibt `bib.attached = false` und `bib.draggingPosition` wird wieder `null`

### Requirement: Artgerechte Tier-Schnauzen und ausdrucksstarke Comic-Mimik
Der `PatientRenderer` SHALL für tierische Spaßfiguren artgerechte 3-Ton-Comic-Schnauzen oberhalb der Oberlippe sowie überzeichnete Mimik-Ausdrücke (`tickled` Lachaugen, `angry` Stirnfalten & Lider, `scared` zitternde Pupillen, nasse Haar-Strähnen) rendern, ohne die Mundhöhle oder Zahn-Hitboxen zu verdecken.

#### Scenario: Vollständige Kompatibilität mit allen Patienten- und Hitbox-Tests
- **WHEN** alle 11 Spaßfiguren und alle 8 Emotionen simuliert und validiert werden
- **THEN** bleiben alle Mund-, Zahn- und Hindernis-Hitboxen sowie die gesamte Test-Suite unverändert grün
