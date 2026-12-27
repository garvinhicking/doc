## ADDED Requirements

### Requirement: Bewegliche Behandlungslampen
Jeder Fall MUSS (SHALL) drei verschiedene Modelle aus sechs mit eigenem Gehäuse, Gelenk, Bedienelement und Reflektor zeigen.

#### Scenario: Wechsel des Patienten
- **WHEN** ein neuer Fall beginnt
- **THEN** wechselt an allen drei Positionen das Modell und das Licht ist aus

#### Scenario: Auf den Mund zielen
- **WHEN** das Kind eine eingeschaltete Lampe zieht
- **THEN** folgen Kopf und Lichtkegel der Geste und rasten beim Loslassen im Mundbereich ein, außerhalb bleibt der vorherige Zustand erhalten

#### Scenario: Ohne Ziehen spielen
- **WHEN** das Kind dieselbe Lampe dreimal antippt
- **THEN** schaltet sie ein, zielt auf den Mund und geht wieder aus

### Requirement: Comic-Tiefe
Die Szene MUSS (SHALL) mit schrägen Silhouetten, Glanzkanten und mehrstufigen Farbflächen räumlicher wirken.

#### Scenario: Mund geöffnet
- **WHEN** die Kamera heranfährt
- **THEN** bleiben Zähne und Augen erkennbar, die Lampen lassen die Zahnziele frei und Lichtreflexe verdecken keine Gesten
