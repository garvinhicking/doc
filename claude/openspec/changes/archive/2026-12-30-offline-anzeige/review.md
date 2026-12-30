# Review

## Runde 1 (Sonnet, dazu Sichtprüfung der Bilder)

| Nr. | Befund | Ergebnis |
|---|---|---|
| 1 | Ohne HTTPS scheitert „Alles neu laden“ an verschwundenen alten Dateien, gerade nach einer Veröffentlichung | Umgesetzt: Nur die Seite selbst muss antworten; Browsertest |
| 2 | Neustart mitten im Spiel, wenn die Liste vorher geschlossen wird | Umgesetzt: Neustart nur bei offener Liste; Browsertest |
| 3 | Feste Frist von 60 s bricht bei langsamem Netz ab; alter Service Worker lässt die Anzeige springen | Umgesetzt: Frist zählt ab der letzten Datei, Warten auf die neue Fassung |
| 4 | Verbietet der Browser das Speichern, wird ein Netzfehler gemeldet | Umgesetzt: „Nur mit Internet spielbar“, Knopf lädt ohne Service Worker |
| 5 | Holpriger Hinweis nach gescheitertem Speichern | Umgesetzt |
| 6 | Weiße Schrift auf hellem Grund kaum lesbar | Umgesetzt: dunkle Schrift |
