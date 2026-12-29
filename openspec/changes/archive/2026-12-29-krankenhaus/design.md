# Design

## Context

Jeder Beruf hat einen eigenen Kern mit eigenem Wartezimmer. Außer dem Zahnarzt, dessen Spiel immer da ist, wird ein Beruf erst beim Start angelegt. Sein erster Patient entsteht im Kern selbst.

## Goals / Non-Goals

**Goals:** Das Krankenhaus benutzt die vorhandenen Berufe unverändert und weiß nur, wer wartet und wohin.

**Non-Goals:** Ein gemeinsamer Patient für alle Berufe.

## Decisions

- **Eigener kleiner Kern `src/core/hospital.ts`.** Er hält fünf Karten aus Arzt und Gast und nutzt `Seats`. Er entscheidet über die Verteilung der Ärzte, prüft gespeicherte Karten und kennt keine Darstellung.
- **Neue Gäste macht der Kern des jeweiligen Berufs** (`newcomer`), damit Aussehen und Beschwerden denselben Regeln folgen. Dafür genügt ein kurz angelegter Kern.
- **`admit` nimmt einen Gast als nächsten Patienten an.** Es benutzt dieselbe Prüfung wie das gespeicherte Wartezimmer.
- **Verlassen über den Rahmen:** Ein Beruf ruft statt seines Wartezimmers `leave` auf. Gewechselt wird erst zu Beginn des nächsten Bildes, sonst verschwände der Beruf mitten in seiner eigenen Arbeit.
- **Erkennungszeichen** zeichnet das Wartezimmer über der Figur, je Arzt eines: Zahntuch, Grummelbauch, Kopfverband, Triefnase, Punkte, Riesenbrille, verrutschtes Gesicht. So gelten sie für alle Köpfe und Spaßfiguren.
- **Arztsymbole** sind die SVG-Bilder des Startbilds, einmal in Texturen gewandelt. So gibt es sie nur an einer Stelle.
- **Startbild:** zwei große Knöpfe, darunter die Leiste. Eingeklappt ist sie auch für Tastatur und Vorlesen weg.

- **Keine Härtefälle und Stammgäste vom Zahnarzt im Krankenhaus.** Jeder Gast entsteht wie ein früher Patient. Das passt, weil hier jeder Besuch ein neuer Beruf ist und kurz bleiben soll.

## Risks / Trade-offs

- [Fünf Leute sind auf schmalen Bildschirmen eng] → Figuren werden kleiner, Prüfung mit Bildschirmfotos auf Tablet und Handy.
- [Das Startbild ist auf kleinen Handys schon voll] → Der vorhandene Test auf Überlappung läuft auch mit aufgeklappter Leiste.
