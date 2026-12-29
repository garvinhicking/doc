# Design

## Context

Setzt `schoenheitschirurg` und `koerperpumpe` voraus. Dort entstehen die Liste der Schlussspiele samt Wechsel und die unterscheidbaren Einträge in „Alle Puzzles“. Jedes vorhandene Schlussspiel besteht aus einem Kern ohne Darstellung und einer Szene im gemeinsamen `FinaleFrame`. `Finale.touch` meldet Berührungen ohne Kennung des Fingers und das Loslassen nur für den letzten.

## Goals / Non-Goals

**Goals:** vier unabhängige kleine Kerne; Mehrfingerspiel mit klarer Zuordnung.

**Non-Goals:** gemeinsamer Oberkern für Schlussspiele, echte Weichkörper-Simulation.

## Decisions

- **Finger bekommen eine Kennung.** `Finale` meldet Aufsetzen, Bewegen und Loslassen optional je Finger. Gummigesicht und Spiegel-Schnitt brauchen das, bestehende Schlussspiele bleiben unverändert.
- **Gummigesicht mit acht Griffpunkten und Federn** in `src/core/rubber.ts`. Gezeichnet wird ein eigenes vereinfachtes Gesicht mit Farben und Haaren des Patienten, dessen Umriss und Züge aus den Punkten entstehen. Alternative: `SalonHeadView` als Bild über ein Netz verzerren, das verschmiert die Tuschelinien.
- **Drei Klammern, höchstens vier verlangte Punkte je Form.** So reicht ein Finger: drei klammern, den vierten halten. Ein Test löst jede Form auf diese Weise.
- **Klammern setzen sich von selbst**, wenn ein gezogener Punkt kurz stillgehalten wird, Antippen löst sie. Eine eigene Taste bräuchte einen zweiten Finger.
- **Spiegel-Schnitt mit einer Linie als Höhe-Abstand-Kurve** ab der Mittelachse. Spiegeln ist damit nur ein Vorzeichen, der Vergleich zweier Hälften eine Differenz.
- **Zittern beginnt zufällig früh.** Die Stärke zählt nur Hübe seit Beginn des Zitterns, sonst wäre die Grenze ablesbar und das Wagnis weg.
- **Schlauchboot-Lippen: Grenze wird je Runde vorab gewürfelt**, nicht je Hub. Nur so kann das Warnzeichen ehrlich sein.
- **Nasen-Fließband:** Vorrat enthält immer jede Nase, die gerade auf dem Band bestellt ist. Das macht jede Lage lösbar.
- **Reihenfolge der Umsetzung:** Lippen, Fließband, Spiegel-Schnitt, Gummigesicht, vom einfachsten zum aufwendigsten. Jedes Spiel wird für sich fertig.

## Risks / Trade-offs

- [Vier Spiele, jedes nur halb gut] → einzeln fertigstellen und reviewen, bevor das nächste beginnt
- [Gummigesicht wirkt steif oder kaputt] → Punkte haben Grenzen, Bildschirmfotos der Extremformen
- [Verlorene Punkte bei den Lippen frustrieren] → gesicherte Punkte bleiben, das Davonsausen ist selbst die Belohnung
- [Spiegeln überfordert Siebenjährige] → bei „Leicht“ breite Linie und keine Oliven auf der ersten Maske
