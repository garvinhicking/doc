# Augen-Werkstatt (Optiker und Augenarzt)

## Why

Brillen verwandeln Gesichter sofort. Das passt zu den schrägen Köpfen des Spiels, und Kinder erleben, wie sich unscharfes Sehen anfühlt.

## What Changes

- Neuer Beruf „Augen-Werkstatt“ in der Berufswahl, der Optiker und Augenarzt vereint
- **Sehtest:** Die Kundschaft sieht unscharf, das Kind auch. Gläser vor dem Auge wechseln, bis die Tafel mit lustigen Bildern scharf ist, für jedes Auge einzeln
- **Messen:** Augenabstand mit dem Lineal, Augendruck mit einem Luftstoß („Pfft!“), Blick in den Augenhintergrund mit der Spaltlampe, Farbtest mit Punktebildern, Pupillen mit der Taschenlampe
- **Brille bauen:** Form, Farbe, Bügel und Verzierung wählen, Gläser schleifen und einsetzen, Bügel biegen, bis nichts mehr rutscht
- **Glasstärken:** Starke Gläser machen die Augen sichtbar größer oder kleiner
- **Augenfarben:** farbige Kontaktlinsen, auch Katzenauge, Spirale und Regenbogen
- **Weitere Ideen:** Brille putzen, Wimper aus dem Auge spülen, Sonnenbrille tönen, Augenklappe für faule Augen verzieren, verlorene Brille suchen, während die Kundschaft gegen Wände läuft

## Capabilities

### New Capabilities

- `optics-care`: Sehtest, Messgeräte, Augenpflege und Brillenbau
- `glasses-hunt`: Minispiel Brillen-Alarm als Höhepunkt jedes Besuchs

### Modified Capabilities

- `professions`: siebter Beruf zur Wahl

## Impact

Untersuchungen und Brillenbau laufen auf dem gemeinsamen Kern `clinic`, der Kopf kommt aus dem Frisörsalon. Die Unschärfe wird als Doppelbild gezeichnet, ohne Bildfilter, damit sie auf schwachen Tablets flüssig bleibt.

Entschieden: Der Beruf heißt „Augen-Werkstatt“, weil Augendruck und Augenhintergrund eher Sache der Augenärztin sind.

Nicht enthalten: Anprobe mit der Kamera des Geräts, Augenoperationen.
