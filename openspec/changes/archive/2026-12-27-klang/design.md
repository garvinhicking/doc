# Design

## Context

Der Klang entsteht mit Web Audio. Ob er gefällt, lässt sich hier nicht hören, nur messen.

## Goals / Non-Goals

**Goals:** eine Tabelle beschreibt alle Werkzeuggeräusche, Musik ist eine reine Funktion von Takt und Stimmung.

**Non-Goals:** Sprachausgabe, Klangdateien, Lautstärkeregler.

## Decisions

- **Schichten mit Schlagwerk:** Jede Schicht ist Ton oder gefiltertes Rauschen, dazu Schwanken und regelmäßige Schläge. So kratzt, tickt oder hämmert ein Werkzeug.
- **Messung statt Gehör:** `OfflineAudioContext` rendert jedes Geräusch. Verglichen werden Spektrum und Rhythmus.
- **Musik wird vorausgeplant**, jeweils ein kurzes Stück vor der Uhr des Klanggeräts, damit Bildruckler sie nicht stören.

## Risks / Trade-offs

- [Messwerte sagen nichts über Geschmack] → das Urteil über den Klang bleibt beim Menschen, die Musik ist abschaltbar.
