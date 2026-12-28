# Design

## Context

Vier Berufe stehen noch aus: Unfallchirurg, HNO, Hautarzt, Augen-Werkstatt. Sie teilen Ablauf und Handgriffe. Salon und Bauchpraxis haben je einen eigenen Kern, das viermal zu wiederholen wäre teuer und fehleranfällig.

## Goals / Non-Goals

**Goals:** ein gemeinsamer, rechnerisch geprüfter Kern; ein neuer Beruf besteht aus Daten und Bildern; je Beruf ein eigenes Highlight.

**Non-Goals:** Umbau der drei vorhandenen Berufe.

## Decisions

- **`src/core/clinic.ts` kennt nur Handgriffe, keine Berufe.** Beschwerden sind Daten: Stelle, Schritte, Orte, Mengen. Alternative je Beruf ein Kern wie bei der Bauchpraxis: mehr Freiheit, aber viermal dieselben Fehler.
- **Höchstens eine Beschwerde je Körperstelle.** So ist immer klar, was ein Handgriff meint.
- **`nextMove` nennt den nächsten Schritt**, Hilfe und Testspieler teilen ihn wie in den anderen Berufen.
- **Bewegungen werden als Strecke ausgewertet**, nicht als Punkte. Schnelle Finger überspringen nichts.
- **Leiste je Stelle** statt Blättern: höchstens acht Werkzeuge, dadurch auf dem Handy groß genug.
- **Darstellung über eine Schnittstelle `ClinicArt`**: Rahmen, Zettel, Leiste, Hand und Wechsel sind gemeinsam, Körper und Werkzeuge zeichnet der Beruf.
- **Eilfall als gewöhnliche Beschwerde** mit eigener Stelle, die sich vordrängt.

## Risks / Trade-offs

- [Berufe fühlen sich gleich an] → eigene Bilder, Texte und je ein Highlight, das es sonst nirgends gibt
- [Notfall könnte ängstigen] → theatralisch gespielt, Vögelchen um den Kopf, gelingt immer
- [Berufswahl wird voll] → zweizeilige Auswahl, geprüft auf dem kleinsten Handy
