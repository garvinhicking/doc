# Feinschliff

## Why

Alle Inhalte sind da. Jetzt soll das Spiel auch auf langsameren Tablets flüssig laufen, lange Runden aushalten und sich sauber beenden lassen.

## What Changes

- Auflösung passt sich an, wenn dadurch die Bildrate steigt
- Bildschirm bleibt beim Spielen wach
- Feierabend-Knopf an der Praxis-Wand beendet die Runde
- Dauertest über viele Patienten, Prüfung auf Warnungen im Browser
- README mit Start und Bedienung

Nicht dabei: neue Inhalte, Speichern, Offline-Betrieb.

## Capabilities

### New Capabilities

- `performance`: Bildrate, Ausdauer, wacher Bildschirm

### Modified Capabilities

- `game-round`: Runde beenden
- `treatment`: Wackelzahn nur bei Kindern
- `help-and-progress`: Hilfe hat Vorrang vor Zahnfakten
- `tools`: Ablageschild reagiert nur auf kurzes Antippen

## Impact

App-Hülle, Praxis-Wand, Tests. Im Spielkern ändert sich nur die Verteilung der Probleme.
