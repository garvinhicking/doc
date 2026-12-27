# Design

## Context

Der Kern aus `fundament` kennt nur Start und Zeit. Dieser Change füllt ihn mit dem ersten vollständigen Spielablauf. Motivation siehe proposal.md.

## Goals / Non-Goals

**Goals:** Inhalte als Daten, damit spätere Changes Werkzeuge und Probleme ergänzen, ohne Regeln umzubauen. Treffererkennung im Kern, damit sie ohne Bildschirm testbar ist.

**Non-Goals:** endgültige Klänge, Varianten von Lampen und Lätzchen.

## Decisions

- **Szenenkoordinaten gehören dem Kern.** Ursprung ist oben in der Bildschirmmitte, Höhe 1000. `geometry.ts` liefert Zahn-, Augen- und Nasenpositionen aus Mundöffnung und Kopfhaltung. Der Renderer benutzt dieselben Funktionen, dadurch passen Bild und Treffer immer zusammen.
- **Behandlungsketten als Tabelle** (`content.ts`): je Problem eine Liste aus Werkzeug und Dauer. Werkzeuge tragen Eigenschaften wie "unangenehm", "nass" oder "weich", aus denen die Reaktionen folgen.
- **Kontakt mit Verweildauer.** Eine Abwehrreaktion kommt erst nach kurzem Verweilen, damit das Hinziehen vom Tablett über das Kinn nicht bestraft wird.
- **`nextStep(state)`** berechnet den nächsten sinnvollen Schritt. Hilfe-Knopf und automatischer Testspieler nutzen dieselbe Funktion. So beweist der Test zugleich, dass die Hilfe immer zum Ziel führt.
- **Tuschelinien als Flächen.** Konturen entstehen aus einem versetzten Umriss mit richtungsabhängiger Breite. Das ergibt den handgezeichneten Look, den gleichmäßige Striche nicht haben. Schatten sind harte zweite Farbflächen ohne Verlauf.
- **Sprechblase, Zähler und Knöpfe im Canvas**, damit alles einen Stil und eine Skalierung hat.
- **Eingabe:** Pointer Events mit `getCoalescedEvents()`; bei Touch liegt die Werkzeugspitze 70 Einheiten über dem Finger.

## Risks / Trade-offs

- [Neuaufbau der Mundgrafik bei jeder Bewegung kostet Zeit] → nur bei geänderter Öffnung neu zeichnen, wenige hundert Punkte.
- [Unruhe kann nerven] → Schonzeit, erhaltener Fortschritt und witzige Darstellung.
