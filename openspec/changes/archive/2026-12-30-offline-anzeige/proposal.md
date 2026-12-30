# Offline-Anzeige und „Alles neu laden“

## Why

Das Spiel speichert sich beim ersten Laden für den Betrieb ohne Internet. Man sieht aber nicht, ob das geklappt hat, und kann eine hängende Fassung nicht selbst erneuern.

## What Changes

- Das Startbild zeigt den Fortschritt beim Speichern, danach „Bereit für offline“, oder dass es nicht geht
- Fehlende Dateien werden beim nächsten Start mit Netz nachgeladen
- Das Spiel bittet den Browser, die Daten dauerhaft zu behalten
- Die Änderungsliste bekommt den Knopf „Alles neu laden“ und erklärt den Offline-Stand

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `offline`: Anzeige, Nachladen, dauerhafter Speicher
- `build-info`: Knopf in der Änderungsliste

## Impact

Service Worker (`scripts/offline.ts`), Startbild, Änderungsliste. Nicht dabei: Offline-Betrieb ohne HTTPS (das verbietet der Browser), Löschen von Sammelheft, Album oder Optionen. Kein neues Minispiel, also kein neuer Eintrag in „Alle Puzzles“.
