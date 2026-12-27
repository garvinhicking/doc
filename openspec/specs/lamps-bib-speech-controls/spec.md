# lamps-bib-speech-controls Specification

## Purpose

Definiert die Praxisraum-Vorbereitung (3 Lampen aus 6 Stilen mit 7 Schaltertypen und Mund-Justierung, wechselndes Lätzchen aus 4 Mustern und 3 Befestigungen) sowie die Sprechblasen-Steuerung mit allen 7 Patienten-Befehlen und autonomen Störaktionen.

## Requirements

### Requirement: Drei Praxis-Lampen aus 6 Stilen mit 7 Schaltertypen und Mund-Justierung
Das System SHALL drei separat steuerbare Lampen (`left`, `top`, `right`) bereitstellen, deren Stil bei jedem Patientenwechsel aus 6 Lampen-Stilen und deren Schalter aus 7 Schaltertypen (`switch`, `push-button`, `knob`, `rotary-dial`, `toggle-lever`, `dimmer-slider`, `pull-cord`) gewählt werden. Jede Lampe MUST eingeschaltet und auf den Mund justiert werden können.

#### Scenario: Patientenwechsel erzeugt frische Lampen-Kombination
- **WHEN** `PracticeRoomState.resetForNewPatient(prng)` für zwei aufeinanderfolgende Patienten aufgerufen wird
- **THEN** besitzen alle 3 Lampen gültige Stile aus dem 6er-Pool und Schalter aus dem 7er-Pool, starten ausgeschaltet und nicht auf den Mund justiert, und der Lampen-Stil ändert sich beim Patientenwechsel

#### Scenario: Einschalten über alle 7 Schaltertypen inklusive Dimmregler und Ziehleine
- **WHEN** jede der 3 Lampen über ihren jeweiligen Schaltertyp (`activateLampControl` / `setLampBrightness`) aktiviert wird
- **THEN** schaltet die Lampe ein (`isOn === true`, `brightness >= 0.65`), und ein erneutes Betätigen schaltet sie sauber wieder aus

#### Scenario: Justieren aller 3 Lampen auf den Mund schaltet volle Beleuchtung frei
- **WHEN** alle 3 Lampen eingeschaltet sind und per `aimLampAt(slot, point)` innerhalb des kindgerechten Fangradius auf den Mund ausgerichtet werden
- **THEN** markiert jede Lampe `aimedAtMouth === true` und `getTreatmentReadiness()` meldet `lightsOn === true` und `lightsAimed === true`

### Requirement: Wechselndes Lätzchen bei jedem Patienten
Auf der Ablage SHALL bei jedem Patienten ein neues Lätzchen mit wechselndem Muster (`white`, `colorful`, `checkered`, `striped`) und Befestigungsart (`buttons`, `clips`, `elastic`) bereitliegen, das an den Hals des Patienten angelegt werden kann.

#### Scenario: Lätzchen anlegen und beim nächsten Patienten wechseln
- **WHEN** `attachBib()` aufgerufen wird
- **THEN** wechselt `bib.attached` auf `true` und beim nächsten `resetForNewPatient()` liegt wieder ein unangelegtes Lätzchen (`attached === false`) mit neu ausgewählter Kombination bereit

### Requirement: Sprechblasen-Steuerung mit 7 Aktionen und autonomem Störverhalten
Das System SHALL die 7 Sprechblasen-Befehle (`open-mouth`, `tongue-in`, `tongue-out`, `swallow`, `close-mouth`, `close-eyes`, `reassure`) unterstützen. Während der Behandlung SHALL der Patient gelegentlich von selbst den Mund schließen oder die Zunge bewegen, sodass der Spieler per „Aaah machen“ bzw. „Zunge rein“ die Behandlung fortsetzen muss.

#### Scenario: Alle 7 Sprechblasen-Befehle verändern den Patientenzustand korrekt
- **WHEN** die 7 Kommandos nacheinander auf `applySpeechCommand(cmd)` angewendet werden
- **THEN** öffnet/schließt sich der Mund, fährt die Zunge ein/aus, senkt `swallow` den Sabberstand, schließen sich die Augen bei `close-eyes` und senkt `reassure` die Angst (`anxiety`) sowie beruhigt den Patienten

#### Scenario: Autonomes Störverhalten erfordert erneutes „Aaah machen“
- **WHEN** die Simulation bei offenem Mund über den Stör-Cooldown hinaus fortschreitet (`tick`)
- **THEN** schließt der Patient deterministisch den Mund oder streckt die Zunge hervor, `getTreatmentReadiness().canTreatTeeth` wird `false` (bei geschlossenem Mund), und ein erneuter Aufruf von `open-mouth` stellt die Behandlungsbereitschaft sofort wieder her
