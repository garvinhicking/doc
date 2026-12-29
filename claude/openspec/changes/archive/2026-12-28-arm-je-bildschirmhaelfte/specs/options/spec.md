## REMOVED Requirements

### Requirement: Arm von rechts
**Reason**: Der Arm richtet sich in beiden Bildschirmhälften nach dem Werkzeug.
**Migration**: Ersetzt durch „Arm je Bildschirmhälfte“.

## ADDED Requirements

### Requirement: Arm je Bildschirmhälfte
Arbeitet das Werkzeug in der linken Bildschirmhälfte, MUST der linke Arm von links kommen, in der rechten der rechte von rechts, bei jedem Handversatz und in jeder Bedienungsart. Um die Mitte herum SHALL er nicht hin und her springen.

#### Scenario: Von links nach rechts
- **WHEN** das Werkzeug bei einem beliebigen Handversatz aus der linken in die rechte Bildschirmhälfte wandert
- **THEN** wechselt der Arm vom linken zum rechten

#### Scenario: Zittern in der Mitte
- **WHEN** das Werkzeug sich in der Mitte nur wenig hin und her bewegt
- **THEN** bleibt der Arm auf seiner Seite
