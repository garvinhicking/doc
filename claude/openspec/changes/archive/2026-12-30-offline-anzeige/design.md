# Design

- **Nie zuerst löschen:** „Alles neu laden“ sucht eine neue Fassung. Gibt es eine, wird sie vollständig gespeichert und dann aktiv. Sonst holt der Service Worker jede Datei erneut und ersetzt sie erst nach erfolgreicher Antwort. Bricht das Netz ab, bleibt das Spiel offline spielbar.
- **Ein Weg für alles:** `save(all)` im Service Worker dient der Einrichtung, dem Nachladen fehlender Dateien und dem Knopf. Eine abgebrochene Einrichtung macht dort weiter, wo sie war.
- **Prüfen statt annehmen:** „Bereit für offline“ erscheint erst, wenn der Service Worker jede Datei im Speicher gefunden hat.
- **Dauerhafter Speicher:** Die Bitte kommt nach dem Speichern. Die meisten Browser entscheiden still, Firefox fragt nach. Eine Ablehnung ändert nichts am Spiel.
- **Ohne HTTPS:** Es gibt keinen Service Worker. Der Knopf lädt dann die Dateien am Browser-Zwischenspeicher vorbei.
