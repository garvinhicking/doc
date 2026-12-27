# game-architecture Specification

## Purpose

Legt die Architektur-Grundregel fest: Die Spiellogik läuft ohne Browser und ohne Darstellung, ist reproduzierbar und dadurch schnell und algorithmisch testbar.

## Requirements

### Requirement: Headless Spielkern
Die gesamte Spiellogik MUST ohne Browser, Grafik, Klang und Systemuhr lauffähig sein. Der Kern MUST NOT von Darstellung, Klang oder App-Hülle abhängen.

#### Scenario: Kern ohne Browser
- **WHEN** eine Spielrunde in einer Umgebung ohne Browser gestartet und fortgeschrieben wird
- **THEN** läuft sie fehlerfrei

#### Scenario: Verbotene Abhängigkeit
- **WHEN** eine Datei des Kerns Darstellung, Klang, App-Hülle, Browser-Schnittstellen, Systemuhr oder ungesteuerten Zufall verwendet
- **THEN** schlägt die automatische Prüfung fehl

### Requirement: Reproduzierbarer Spielverlauf
Gleicher Seed und gleiche zeitliche Folge von Eingaben MUST zu identischem Spielzustand und identischen Ereignissen führen.

#### Scenario: Wiederholung
- **WHEN** zwei Runden mit demselben Seed dieselben Eingaben zur selben Spielzeit erhalten
- **THEN** sind Zustand und Ereignisse identisch

#### Scenario: Anderer Seed
- **WHEN** viele Runden mit verschiedenen Seeds gestartet werden
- **THEN** unterscheiden sich ihre Zufallsfolgen

### Requirement: Zeit unabhängig von der Bildrate
Der Spielkern MUST in festen Zeitschritten fortschreiten, so dass das Ergebnis nicht von der Bildrate abhängt.

#### Scenario: 60 und 120 Hz
- **WHEN** dieselbe Spielzeit einmal mit 60 und einmal mit 120 Bildern pro Sekunde vergeht
- **THEN** ist der Spielzustand identisch

#### Scenario: Lange Unterbrechung
- **WHEN** die Anwendung nach einer langen Pause im Hintergrund fortgesetzt wird
- **THEN** wird höchstens eine Viertelsekunde Spielzeit auf einmal nachgeholt

### Requirement: Eingaben und Ereignisse als einzige Schnittstelle
Der Spielzustand MUST ausschließlich durch Eingabebefehle und Zeitfortschritt veränderbar sein. Der Kern SHALL wesentliche Vorgänge als Ereignisse melden.

#### Scenario: Ereignis nach Befehl
- **WHEN** ein gültiger Befehl den Spielzustand ändert
- **THEN** meldet der Kern ein passendes Ereignis genau einmal

#### Scenario: Unpassender Befehl
- **WHEN** ein Befehl in der aktuellen Phase nicht erlaubt ist
- **THEN** bleibt der Zustand unverändert
