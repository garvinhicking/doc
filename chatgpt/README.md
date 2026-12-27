# Zahnzirkus

Spielbarer Prototyp für ein oder zwei Kinder am selben Gerät. Im Wartezimmer eine Figur wählen, jede Lampe einmal zum Einschalten antippen. Zum Ausrichten die Lampe zum Mund ziehen oder erneut antippen. Das Lätzchen anlegen, den Verschluss am Hals antippen und „Aaah machen“ drücken. Das Fragezeichen zeigt das nächste Ziel und Werkzeug. Ein kurzes Tippen startet die Aktion automatisch. Beim Ziehen das Werkzeug auf dem Ziel halten. Die Praxiswand bleibt bis zum Ende der Runde im Speicher.

## Entwicklung

Für Node.js 22.12 oder neuer mit npm. Die Installation verwendet die eingecheckte Sperrdatei.

```sh
npm ci --legacy-peer-deps
npm run dev
```

- `npm test` startet die schnellen Headless-Tests.
- `npm run smoke` spielt einen Zweipersonenfall in vier Fenstergrößen durch. Chromium wird unter `/usr/bin/chromium` oder dem Pfad aus `CHROMIUM` erwartet.
- `npm run spec` prüft alle OpenSpec-Artefakte streng.
- `npm run standalone` erzeugt neben dem Web-Build die offline spielbare Datei `dist/Zahnzirkus.html`.
- `docker build -t zahnzirkus .` und `docker run --rm -p 8080:80 zahnzirkus` stellen den Web-Build unter Port 8080 bereit.

Die [Spezifikationen](openspec/specs/) beschreiben den Prototyp. Die [Planung](openspec/roadmap.md) hält die weiteren Aufgaben für die Zeit nach der gestalterischen Abnahme fest.

## Lizenz

Spielcode und eigene SVG-Illustrationen stehen unter GPL-3.0-or-later. Lilita One und Nunito stehen unter der SIL Open Font License 1.1. Die Lizenztexte liegen unter `public/licenses/`.
