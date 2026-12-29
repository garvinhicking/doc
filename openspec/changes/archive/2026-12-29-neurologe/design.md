# Design

## Context

Kliniken bestehen aus Daten und Zeichnungen, Schlussspiele aus einem eigenen Kern und einem gemeinsamen Rahmen.

## Goals / Non-Goals

**Goals:** Alles schmerzfrei und ohne Zeitdruck. Das Schlussspiel ist auch ohne Ton lösbar.

**Non-Goals:** Echte Hirnkarte.

## Decisions

- **Handgriff `balance`:** Die Figur schwankt in einem langsamen Wind, der Finger hält dagegen. Fortschritt gibt es nur im Gleichgewicht, Umfallen gibt es nicht.
- **Kern des Schlussspiels `src/core/recall.ts`:** Schrauben lösen, dann zwei Stellen aufdecken. Falsche Paare schließen sich nach kurzer Zeit von selbst, ein Tipp auf eine dritte Stelle schließt sie sofort. Sterne nach Fehlversuchen, mindestens einer. Ein Fehlversuch zählt nur, wenn die Lösung schon zu sehen war.
- **Vorrat ohne Wiederholung:** Bilder und Töne werden erst wieder verwendet, wenn der Vorrat durch ist.
- **Töne haben ein Bild** ihres Instruments, damit das Spiel ohne Ton geht.
- **Vorbild aus der Wirklichkeit:** Bei Operationen am wachen Gehirn wecken sanfte Reize manchmal Erinnerungen, und das Gehirn selbst spürt keinen Schmerz. Der Merksatz sagt auch, dass das nur Chirurgen dürfen.
- **Kein Blut, kein Schnitt:** Der Schädel hat einen Deckel mit Schrauben, wie eine Keksdose, und bekommt ihn am Ende wieder auf.

## Risks / Trade-offs

- [Ein offener Kopf kann gruseln] → Deckel, Dampf und ein Gehirn mit Gesicht statt Anatomie.
- [Neun Berufe auf kleinen Handys] → Der Test auf Überlappung läuft auf allen Größen.
