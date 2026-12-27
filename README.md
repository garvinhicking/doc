# Dr. Wackelzahn

Ein verrücktes Zahnarztspiel für Kinder von 7 bis 12 Jahren. Es läuft im Browser, am besten auf einem Tablet im Querformat.

## Starten

Voraussetzung ist Node.js 24.

```bash
npm ci
npm run build
npm run preview
```

Danach ist das Spiel unter `http://localhost:4173` erreichbar. Für ein Tablet im selben Netz gilt die Adresse des Rechners statt `localhost`. Vollbild und wacher Bildschirm hängen vom Browser ab, der wache Bildschirm braucht außerhalb von `localhost` eine HTTPS-Adresse.

Über HTTPS oder `localhost` startet das Spiel nach dem ersten Besuch auch ohne Internet. Auf dem iPhone oder iPad: Teilen, dann „Zum Home-Bildschirm“, dann läuft es ohne Browserleiste. Am besten gleich am Anfang: Die App vom Home-Bildschirm hat meist einen eigenen Speicher, Sammelheft und Album fangen dort leer an.

Der Ordner `dist/` lässt sich auf jeden Webserver kopieren.

## So wird gespielt

1. Eine oder zwei Personen wählen. Zu zweit wechselt ihr euch nach jedem Patienten ab.
2. Alle drei Lampen einschalten und auf den Mund ziehen, dann das Lätzchen umhängen.
3. „Aaah machen!“ antippen, Werkzeug vom Tablett nehmen und den kranken Zahn behandeln.
4. Steckt etwas im Mund, zieh es heraus. Mit den Pfeilen durch die vier Tabletts blättern, Keimlupe, Sabbersauger, Spülbrause und Trockner liegen immer bereit. Bei heiklen Handgriffen öffnet sich die große Lupe. Das Fragezeichen zeigt den nächsten Schritt.
5. Sind alle Zähne gesund, gibt es ein Fest und ein Foto für die Praxis-Wand. Tippt es an, um die Patientenakte zu sehen.
6. „Feierabend“ an der Praxis-Wand beendet die Runde. Danach sind die Fotos weg, ebenso beim Neuladen der Seite. Wer an der Wand „Fotos behalten?“ antippt, findet sie später im Album auf dem Startbild. Das Album liegt nur auf dem Gerät und enthält keine Namen der Kinder. Manche Browser löschen gespeicherte Daten, wenn eine Seite lange nicht geöffnet wird, dann ist auch das Album leer.

In den Optionen (Zahnrad) stehen Ton und Vollbild. Dort legt auch „Handversatz“ fest, auf welcher Seite des Fingers das Instrument arbeitet, damit nichts verdeckt ist.

Die Bedienfelder lassen sich am kleinen Griff oben links verschieben. Zweimal schnell auf den Griff tippen stellt sie zurück.

Das Sammelheft auf dem Startbild zeigt, welche Figuren und Probleme ihr schon entdeckt habt.

Verlieren kann man nicht. Falsche Werkzeuge lohnen sich trotzdem.

## Entwickeln

```bash
npm run dev      # Entwicklungsserver
npm run check    # Typen, Tests und Browsertest gleichzeitig
```

Der Browsertest braucht einmalig `npx playwright install chromium`.

Das Projekt entsteht strikt spec-driven mit [OpenSpec](https://github.com/Fission-AI/OpenSpec). Anforderungen stehen in `openspec/specs/`, Änderungen beginnen in `openspec/changes/`. Die Spiellogik in `src/core` kennt weder Browser noch Grafik.

Zum Ausprobieren: `?debug&seed=5&guise=pirate&obstacle=duck&problems=cavity,stuck`.

## Lizenz

MIT, siehe `LICENSE`. Schriften: Bangers und Baloo 2 (SIL Open Font License).

## Vorlesen

Gibt es auf dem Gerät eine deutsche Vorlesestimme, liest das Spiel die Hinweise vor. Antippen des Hinweiszettels wiederholt den Text, in den Optionen lässt sich das Vorlesen abschalten. Online-Stimmen werden nie benutzt, damit kein Text und kein Name das Gerät verlässt.
