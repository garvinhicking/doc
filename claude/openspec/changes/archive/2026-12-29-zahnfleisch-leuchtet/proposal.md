# Zahnfleisch leuchtet

## Why

Bei „Sehr leicht“ liegt zwar das richtige Gerät bereit, aber bei mehreren kranken Zähnen ist nicht zu sehen, welcher gerade dran ist. Bisher verrät das nur das Fragezeichen.

## What Changes

- Bei „Sehr leicht“ leuchtet beim Zahnarzt das Zahnfleisch am Zahn, der gerade dran ist: über oberen, unter unteren Zähnen
- Das Leuchten pulsiert langsam und wandert mit dem nächsten Schritt zum nächsten Zahn
- Es ist immer höchstens eine Stelle hervorgehoben
- Das Leuchten kommt ohne Fragezeichen und unabhängig vom Schalter „Hilfe“

## Capabilities

### New Capabilities

Keine.

### Modified Capabilities

- `difficulty`: Bei „Sehr leicht“ zeigt das Zahnfleisch, welcher Zahn dran ist
- `options`: Der ausgeschaltete Schalter „Hilfe“ unterdrückt dieses Leuchten nicht

## Impact

Betroffen sind der Zahnarzt-Kern (eine Abfrage), die Zeichnung des Mundes und ihre Tests. Welcher Zahn als Nächstes dran ist, ändert sich nicht. Keine neuen Abhängigkeiten.

Nicht enthalten: „Leicht“ und „Knifflig“, andere Berufe, ein eigenes Leuchten für Zunge, Lippen oder den ganzen Mund, Änderungen am Fragezeichen. Es entsteht kein Minispiel und keine Aktion, also auch kein Eintrag in „Alle Puzzles“.
