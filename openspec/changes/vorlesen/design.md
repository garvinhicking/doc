# Design

## Context

Der Hinweiszettel zeigt immer genau einen Text. Er ist die einzige Quelle fürs Vorlesen.

## Goals / Non-Goals

**Goals:** verständlich, nicht nervig, privat.

**Non-Goals:** eigene Sprachaufnahmen, Auswahl der Stimme, andere Sprachen.

## Decisions

- **Web Speech API** des Browsers, weil sie ohne zusätzliche Dateien auskommt.
- **Nur `localService`-Stimmen,** denn Hinweise enthalten zu zweit die Namen der Kinder.
- **Was wann gelesen wird, entscheidet eine reine Klasse** ohne Browser, damit sie sich testen lässt.

## Risks / Trade-offs

- [Klang hängt vom Gerät ab] → abschaltbar, Text bleibt immer sichtbar.
- [Browser melden das Ende manchmal nicht] → nach geschätzter Sprechdauer gilt der Satz als beendet.
