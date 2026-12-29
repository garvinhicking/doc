# Review

## Runde 1 (Sonnet)

| Nr. | Befund | Ergebnis |
|---|---|---|
| 1 | Ein Hindernis ohne fertiges Bild ist unsichtbar und trifft trotzdem | Umgesetzt: Felsbrocken als Platzhalter, `xmlns` wird im Build geprüft |
| 2 | Bilder werden erst bei der nächsten Fahrt freigegeben | Umgesetzt: gleich nach der Fahrt und beim Verlassen |
| 3 | Nur die erste Sekunde der Animation ist zu sehen | Bewusst so wegen Speicher, steht jetzt in Spec und Anleitung |
| 4 | Erst alle Bilder eines Hindernisses, dann das nächste | Umgesetzt: zuerst je ein Bild, dazwischen Pausen; bei „Weniger wackeln“ nur eines |
| 5 | Safari könnte `decode()` bei SVG ablehnen (Vermutung) | Umgesetzt: wartet auf `onload`. Auf einem echten iPad nicht geprüft |
| 6 | Lücken bei Skripten und Adressen, `url( #a)` fälschlich abgelehnt | Umgesetzt |
