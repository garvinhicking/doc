# mouth-commands Specification

## Purpose

Der Spieler spricht über eine Sprechblase mit dem Patienten und sorgt dafür, dass die Zähne erreichbar bleiben.

## Requirements

### Requirement: Sieben Anweisungen
Während der Behandlung MUST es die Anweisungen "Aaah machen", "Zunge rein", "Zunge raus", "Schlucken", "Mund zu", "Augen zu" und "Alles ist gut" geben, jede mit eindeutigem Symbol und kurzem Text.

#### Scenario: Ausführen
- **WHEN** eine Anweisung gegeben wird
- **THEN** führt der Patient die Handlung innerhalb einer Sekunde sichtbar aus

#### Scenario: Zunge bei geschlossenem Mund
- **WHEN** "Zunge raus" bei geschlossenem Mund angewiesen wird
- **THEN** öffnet der Patient den Mund und streckt die Zunge heraus

### Requirement: Mund auf als Voraussetzung
Zähne MUST nur bei offenem Mund behandelbar sein. Eine herausgestreckte Zunge MUST die unteren Zähne verdecken.

#### Scenario: Mund zu
- **WHEN** ein Werkzeug bei geschlossenem Mund angesetzt wird
- **THEN** gibt es keinen Behandlungsfortschritt

#### Scenario: Zunge im Weg
- **WHEN** die Zunge herausgestreckt ist und ein unterer Zahn behandelt wird
- **THEN** gibt es keinen Fortschritt, bis die Zunge wieder drin ist

### Requirement: Unruhe
Der Patient SHALL in zufälligen Abständen den Mund schließen oder die Zunge herausstrecken. Je größer die Angst, desto häufiger. Bereits erreichter Fortschritt MUST erhalten bleiben.

#### Scenario: Mund geht zu
- **WHEN** der Patient unruhig wird und den Mund schließt
- **THEN** bleibt der Fortschritt erhalten und "Aaah machen" setzt die Behandlung fort

#### Scenario: Angst macht unruhig
- **WHEN** die Unruhe über viele Seeds bei hoher und niedriger Angst gemessen wird
- **THEN** tritt sie bei hoher Angst deutlich häufiger auf

#### Scenario: Faire Pause
- **WHEN** eine Anweisung gerade befolgt wurde
- **THEN** wird der Patient mindestens vier Sekunden lang nicht unruhig

### Requirement: Zunge von der Seite
Die Knöpfe „Zunge rein“ und „Zunge raus“ MUST den Mund von der Seite zeigen, mit der Zunge drinnen oder draußen, und sich auf den ersten Blick von „Aaah machen“ unterscheiden.

#### Scenario: Knöpfe vergleichen
- **WHEN** die Anweisungen zu sehen sind
- **THEN** ist bei „Zunge raus“ die Zunge vor den Lippen zu sehen und bei „Zunge rein“ dahinter
