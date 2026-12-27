# Review

Testlauf (Haiku): 416 Tests, Browsertest und alle Spec-Prüfungen grün. Review (Sonnet): Code, Browserproben, nachgestellte Stimme. Echte Geräte standen nicht zur Verfügung.

| Befund | Umsetzung |
| --- | --- |
| Wichtige Hinweise gehen hinter langen Sätzen verloren | Dringende Hinweise unterbrechen, mit Test |
| Stimme bleibt aus, wenn sie spät kommt | Jede Berührung sucht erneut, mit Browsertest |
| Sprechen direkt nach dem Abbrechen | Abbruch nur bei laufender Stimme, danach kurze Pause |
| Problemname wird ständig wiederholt | Nur beim ersten Mal, Kurzzeile beim Werkzeugnehmen bleibt still |
| Texte, die eine Stimme buchstabiert | Laute und gedehnte Wörter bereinigt, Test über alle Texte |
| Zettel beim Fest stumm, Symbol bei Ton aus | Zettel geht auch beim Fest, Symbol verschwindet ohne Ton |

Offen: echte Stimmen auf iPad und Android.
