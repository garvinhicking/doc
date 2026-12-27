# photo-album Specification

## Purpose

Kinder können ihre geheilten Patienten auf dem eigenen Gerät behalten und später wieder ansehen.

## Requirements

### Requirement: Freiwillig behalten
Fotos MUST NOT ohne ausdrückliche Wahl gespeichert werden. An der Praxis-Wand MUST ein Knopf das Behalten ein- und ausschalten. Eingeschaltet SHALL er die Fotos der laufenden Runde und alle weiteren behalten, auch in späteren Runden. Er MUST das Behalten erst als eingeschaltet zeigen, wenn die Fotos gespeichert sind.

#### Scenario: Voreinstellung
- **WHEN** niemand den Knopf angetippt hat
- **THEN** wird kein Foto gespeichert

#### Scenario: Einschalten
- **WHEN** der Knopf an der Wand angetippt wird
- **THEN** sind die Fotos der Runde im Album, jedes genau einmal

#### Scenario: Ausschalten
- **WHEN** der Knopf noch einmal angetippt wird
- **THEN** kommen keine neuen Fotos dazu, und das Album bleibt erhalten

### Requirement: Privat
Das Album MUST auf dem Gerät bleiben und MUST NOT die Namen der Kinder enthalten.

#### Scenario: Inhalt
- **WHEN** ein Foto behalten wird
- **THEN** werden nur Bild, Hintergrund, Name des Patienten, Behandlungen und Zeitpunkt gespeichert

### Requirement: Album ansehen
Gibt es behaltene Fotos, MUST das Startbild ein Album anbieten, die neuesten zuerst. Antippen eines Fotos SHALL zeigen, was geheilt wurde. Das Album fasst 100 Fotos, danach fallen die ältesten weg, und das Album sagt das.

#### Scenario: Nach dem Neuladen
- **WHEN** das Spiel neu geladen wird
- **THEN** sind die Fotos im Album noch da

#### Scenario: Leer
- **WHEN** es keine behaltenen Fotos gibt
- **THEN** fehlt der Album-Knopf

### Requirement: Album leeren
Das Album MUST sich nach einer Nachfrage vollständig leeren lassen. Die Nachfrage MUST nach kurzer Zeit und bei jedem anderen Antippen verfallen. Leeren MUST auch das Behalten ausschalten.

#### Scenario: Aus Versehen
- **WHEN** „Album leeren“ einmal angetippt wird
- **THEN** fragt der Knopf nach und nichts ist gelöscht

#### Scenario: Nachfrage verfällt
- **WHEN** nach der Nachfrage ein Foto angetippt wird
- **THEN** fragt der Knopf beim nächsten Antippen erneut

### Requirement: Ohne Speicher spielbar
Ist auf dem Gerät kein Speicher verfügbar, MUST das Spiel normal laufen und der Knopf sagen, dass es hier nicht geht.

#### Scenario: Speicher gesperrt
- **WHEN** der Browser das Speichern verweigert
- **THEN** zeigt der Knopf das an und es gibt keinen Absturz
