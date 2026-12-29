# Design

## Context

Alle Kliniken teilen sich einen Kern, der eine Handvoll Handgriffe kennt. Verletzungen sind Daten. Bisher gibt es keinen Handgriff für „etwas Verborgenes finden“ und keinen für „nicht zu schnell“.

## Goals / Non-Goals

**Goals:** Sechs Untersuchungen mit möglichst wenig neuer Regel. Nichts tut weh, nichts geht schief.

**Non-Goals:** Medizinische Genauigkeit über die Reihenfolge hinaus.

## Decisions

- **Neuer Handgriff `seek`:** Unter mehreren Stellen ist eine richtig. Der Kern meldet, wie nah man ist, und verlangt kurzes Verweilen. Er dient dem Tasten, dem Schallkopf und mit `strict` dem Treffen der sichtbaren Ader. Daneben ist kein Schaden, nur ein Kichern.
- **`slow` beim Ziehen:** Der Kolben folgt dem Finger höchstens mit fester Geschwindigkeit und bleibt stehen, wenn man loslässt. Zu schnelles Ziehen bringt also nichts, bestraft aber auch nicht.
- **Alles andere mit vorhandenen Handgriffen:** kreisen, tippen, im Grünen loslassen, einsetzen, nachfahren, schieben.
- **Reihenfolge wie in echt:** Stauband vor der Nadel lösen, danach drücken. Beim EKG sitzen die Farben an den echten Seiten (rot rechts, gelb links, grün und schwarz unten).
- **Kein Blut zu sehen:** Im Kolben ist bunter Saft, wie bisher im Röhrchen.
- **EKG an eigener Stelle `heart`**, weil `chest` dem Notfall gehört.

## Risks / Trade-offs

- [Die Ader ist auf dem Handy schwer zu treffen] → Spitze und Finger zählen beide, Browsertest auf Handygröße.
