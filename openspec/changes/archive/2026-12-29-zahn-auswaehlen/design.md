# Design

## Context

Der Kern kennt mit `examined` schon einen Zahn, der Vorrang vor der eigenen Auswahl hat (`spotNow`). Gesetzt wird er bisher durch Antippen mit bloßer Hand und im Zahnspiegel. Die Liste schließt sich bei jedem Antippen.

## Goals / Non-Goals

**Goals:** Eine einzige Quelle für „dran“, damit Liste, Gerät, Hilfe und Zahnfleisch nie auseinanderlaufen.

**Non-Goals:** Neue Reihenfolge ohne Wahl.

## Decisions

- **Befehl `choose` setzt `examined`.** Ein zweites Feld müsste überall mitgeprüft werden. Wer danach mit dem passenden Gerät an einem anderen Zahn arbeitet, hat damit wie bisher diesen gewählt.
- **Der Kern prüft, was wählbar ist** (`choosable`): Stufe, offene Krankheit, Lupe und Spiegel zu, Abschluss erst zuletzt.
- **Die Liste kennt ihre Zeilen** (`rowAt`). Die Eingabe meldet nur den Ort, die Anwendung entscheidet zwischen Wählen und Schließen.
- **Funkeln:** eigene Ebene über dem Papier, goldener Rand mit wandernden Sternchen, je Bild neu gezeichnet. Die Zeilen selbst werden weiter nur bei Änderungen gebaut.

## Risks / Trade-offs

- [Kinder tippen zum Schließen auf die Liste] → Zähler und Papierrand schließen weiterhin.
