## Context

Alle Spielkerne kennen ein Werkzeug, das geführt wird, ohne zu arbeiten: So bewegt es die Maus. Der Befehl `pointer` hat dafür `down`.

## Decisions

- Zielen ist `pointer` mit `down: false`, Auslösen `down: true` an derselben Stelle. Kein Kern muss geändert werden.
- Der Knopf gilt für alle Werkzeuge. Eine Liste mit Ausnahmen müssten Kinder lernen.
- Beim Zielen zählt nur die Spitze. Der Finger als zweiter Treffer wäre hier ungenau.
- Hebt der Zielfinger ab, bleibt das Werkzeug liegen. So geht es auch nacheinander mit einer Hand.
- Der Knopf ist ein Element der Seite über dem Bild, wie das Zahnrad. Zwei Finger kommen so unabhängig an, und er passt über alle Berufe.
- Sein Platz wird als Anteil am Bild gespeichert, getrennt nach Handy und Tablet und nach Zahnarzt, Frisör und Praxen, weil dort Verschiedenes frei ist.
- Beim Frisör rückt die Auswahl von Farben und Formen zusammen, damit der Knopf Platz hat.
- Jedes Werkzeug ist einem Handgriff zugeordnet (`src/render/gestures.ts`), von dort kommt auch das Wort auf dem Knopf.
- Arm: Rechts der Mitte immer von rechts, links wie eingestellt. Um die Mitte herum wechselt er träge, damit er nicht flattert.

## Risks / Trade-offs

- Reiben mit gehaltenem Knopf ist anstrengender als ohne. Deshalb ist die Wahl ab Werk aus.
