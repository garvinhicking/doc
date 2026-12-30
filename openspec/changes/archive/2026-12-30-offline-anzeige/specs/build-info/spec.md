# Spec Delta

## ADDED Requirements

### Requirement: Alles neu laden
Die Änderungsliste MUST oben einen Knopf „Alles neu laden“ haben. Er MUST alle Dateien des Spiels frisch vom Server holen, dabei den Fortschritt zeigen und danach das Spiel neu starten. Sammelheft, Album und Optionen MUST erhalten bleiben. Ohne Netz MUST die gespeicherte Fassung erhalten bleiben und ein Hinweis erscheinen.

#### Scenario: Mit Netz
- **WHEN** „Alles neu laden“ angetippt wird
- **THEN** werden alle Dateien neu geladen, und das Startbild der neuesten Fassung erscheint

#### Scenario: Weitergespielt
- **WHEN** die Liste geschlossen wird, während noch geladen wird
- **THEN** startet das Spiel nicht neu, und die neuen Dateien gelten ab dem nächsten Start

#### Scenario: Ohne Netz
- **WHEN** der Knopf ohne Internet angetippt wird
- **THEN** erscheint ein Hinweis, und das Spiel startet weiterhin ohne Internet
