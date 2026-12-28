# Schönheitschirurg

## Why

Ein Schönheitschirurg erlaubt, was kein anderer Beruf kann: Gesichter umbauen. Das ist kurios, sieht sofort anders aus und lässt sich so ironisch erzählen, dass auch Erwachsene schmunzeln.

## What Changes

- Neuer Beruf „Schönheitschirurg“ in der Berufswahl, Praxis „Dr. Knautsch“
- **Quatschwünsche:** Nasen-Tausch, Ohren nach Wahl, Popo-Kinn
- **Missgeschicke:** verrutschtes Gesicht, festgefrorene Grimasse, Augenbrauen-Flucht, Zurück zum Original (alles vom Billig-Doktor wieder abziehen)
- **Gesicht straffen:** Haut nach hinten ziehen, mit dem riesigen Falten-Tacker feststecken, Überschuss zur Schleife binden, Belastungstest durch Lachen
- **Enthaaren:** Achseln, Beine, Arme und Monobraue mit Wachs und Streifen
- **Narben:** eincremen, massieren, dann aufhellen oder als Blitz, Piratenkarte oder Reißverschluss verzieren
- **Falten-Flucht** als Schlussspiel: Falten im Gesicht von Mops „Sir Knautsch“ hinter die Ohren treiben. Am Ende will er sie zurück
- Ton: ironisch und trocken. Zielscheibe sind Schönheitswahn, Preise und der eitle Arzt, nie der Körper eines Menschen
- Einträge in „Alle Puzzles“: alle 13 Aufgaben einzeln (`nose`, `ears`, `chin`, `slipped`, `grimace`, `brows`, `original`, `lift`, `armpits`, `legs`, `arms`, `monobrow`, `scar`) und die Falten-Flucht

## Capabilities

### New Capabilities

- `beauty-care`: Wünsche, Missgeschicke, Werkzeuge, Ton und Leitplanken des Schönheitschirurgen
- `wrinkle-chase`: Minispiel Falten-Flucht

### Modified Capabilities

- `professions`: achter Beruf zur Wahl

## Impact

Die Aufgaben laufen auf dem gemeinsamen Kern `clinic`, die Falten-Flucht bekommt einen kleinen eigenen Kern. Neu ist, dass eine Behandlung das gezeichnete Gesicht verändert. Betroffen sind außerdem Startbild, Klänge, „Alle Puzzles“, README, TODO und der Browsertest.

Nicht enthalten: Körperpumpe (`koerperpumpe`), weitere Schlussspiele (`knautsch-minispiele`), Schminke und Schmuck (Salon), Tattoos (Hautarzt), krumme Nasenscheidewand (HNO), Sammelheft und Album für diesen Beruf. Ausgeschlossen bleiben Brust-OPs, hellere Haut und abstehende Ohren als Makel.
