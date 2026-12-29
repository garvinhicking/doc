# Ein neues Hindernis für das Rettungsraumschiff

Jeder Ordner in `plugins/space` ist ein Hindernis. Er wird beim Kompilieren geprüft und eingebaut. Am Code musst du nichts ändern.

## Schritt für Schritt

Beispiel: eine Weltraum-Gurke.

**1. Vorlage kopieren**

```bash
cp -r plugins/space/_vorlage plugins/space/gurke
```

```
plugins/space/gurke/
  figure.svg    das Bild
  meta.json     die Angaben dazu
```

Der Ordnername ist die Kennung: nur Kleinbuchstaben, Ziffern und Bindestriche.

**2. Bild ersetzen**

Speichere deine eigene Zeichnung als `figure.svg`. Der Dateiname ist egal, es muss aber genau eine SVG-Datei im Ordner liegen. So sieht eine einfache aus:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120">
  <path d="M10 60 Q40 15 110 20 Q175 25 190 60 Q175 95 110 100 Q40 105 10 60 Z"
        fill="#5fc04a" stroke="#1d1033" stroke-width="7"/>
  <circle cx="50" cy="52" r="13" fill="#ffffff" stroke="#1d1033" stroke-width="4"/>
  <circle cx="46" cy="53" r="5" fill="#1d1033"/>
</svg>
```

**3. `meta.json` anpassen**

```json
{
  "name": "die Weltraum-Gurke",
  "width": 180,
  "still": false
}
```

| Angabe | Pflicht | Bedeutung |
|---|---|---|
| `name` | ja | Mit Artikel, höchstens 45 Zeichen. Im Spiel steht dann: „Rums! Das war die Weltraum-Gurke.“ |
| `width` | nein | Breite im Spiel, 90 bis 260. Ohne Angabe wird das Bild auf höchstens 180 × 170 eingepasst |
| `still` | nein | `true`: schwebt ruhig. `false` oder weggelassen: wackelt und wippt |

**4. Ansehen**

```bash
npm run dev
```

Im Hauptmenü den Stern antippen, dann „…“ und „Rettungsraumschiff“. Speicherst du eine Datei im Ordner, lädt die Seite neu.

**5. Prüfen und bauen**

```bash
npx vitest run tests/render/ride-art.test.ts
npm run build
```

## Regeln für das Bild

- Blick nach **links**, dem Raumschiff entgegen.
- `<svg>` braucht `xmlns="http://www.w3.org/2000/svg"`.
- Die `viewBox` ist Pflicht, ihre Größe ist beliebig. Ihre Unterkante ist der Boden der Spur, also möglichst wenig leerer Rand.
- Fertig skaliert darf es höchstens 240 hoch sein.
- Einfache Formen (`path`, `circle`, `ellipse`, `rect`, `polygon`, `polyline`, `line`, `g`) zeichnet das Spiel als Vektoren.
- Enthält die Datei mehr, etwa Text, Verläufe, Filter, Muster, `transform` oder `<style>`, zeichnet sie der Browser als Bild. Das passiert von selbst.
- **Animation:** `animation:` in einem `<style>` der Datei läuft im Spiel mit, gezeigt wird die erste Sekunde, in acht Einzelbildern vor und zurück. Lange, langsame Bewegungen sieht man daher nur im Ansatz. Verstanden wird nur die Kurzform `animation: name 2s …`. Bei „Weniger wackeln“ steht sie still. `<animate>` läuft nicht.
- **Nicht erlaubt:** eingebettete Bilder (PNG, JPG), Skripte, `foreignObject`, Verweise auf andere Dateien oder Adressen.

Zum Stil passen kräftige Konturen in `#1d1033`, ein Auge größer als das andere und nichts ganz gerade. Für den Schatten liegt unter der hellen Fläche dieselbe Form etwas größer und dunkler.

### Aus Inkscape

1. Alles markieren.
2. Text mit „Pfad → Objekt in Pfad umwandeln“, sonst hängt er von der Schrift auf dem Gerät ab.
3. „Dokumenteinstellungen → Seitengröße an Inhalt anpassen“.
4. Als „Einfaches SVG“ speichern.

## Wenn der Build abbricht

Die Meldung nennt Ordner und Ursache:

| Meldung | Lösung |
|---|---|
| `meta.json ist kein gültiges JSON` | Meist fehlt ein Anführungszeichen, oder hinter der letzten Angabe steht ein Komma |
| `meta.json kennt „…“ nicht` | Tippfehler, erlaubt sind nur `name`, `width`, `still` |
| `„script“ ist nicht erlaubt` (oder `image`, `onload` …) | Dieses Element aus der Datei entfernen |
| `Verweise auf andere Dateien … sind nicht erlaubt` | Alles muss in der einen SVG-Datei stecken |
| `Die viewBox fehlt oder ist unvollständig` | `viewBox="0 0 Breite Höhe"` in `<svg>` ergänzen |
| `Das Bild wird … hoch` | `width` verkleinern oder weglassen |

## Gut zu wissen

- **Pausieren:** Ordner mit `_` vorn werden übersprungen, zum Beispiel `_gurke`. **Entfernen:** Ordner löschen.
- **Vorhandenes austauschen:** Heißt der Ordner wie ein eingebautes Hindernis, ersetzt dein Bild das alte. Eingebaut sind `mars`, `star`, `wormhole`, `camper`, `santa`, `liberty`, `toaster`, `teapot`, `ufo`, `scooter`, `comet`, `vacuum`, `fridge`.
- **Anzahl:** Es dürfen beliebig viele sein. In einer Fahrt kommen etwa 20 bis 45 Hindernisse, keines doppelt, bevor alle da waren.
- **Beispiele:** `moon`, `donut` und `satellite` sind echte Hindernisse aus dem Spiel zum Abgucken.
- **Rechte:** Das Projekt ist Open Source. Nimm nur Bilder, die du selbst gezeichnet hast oder weitergeben darfst.
