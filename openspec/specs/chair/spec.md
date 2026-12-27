# chair Specification

## Purpose

Kinder sollen eine Figur vorbereiten und deren Reaktionen entdecken.

## Requirements

### Requirement: Vorbereitung
Drei Lampen links, oben und rechts MÜSSEN (SHALL) schaltbar und auf den Mund ausrichtbar sein.

#### Scenario: Vorbereitung im Spiel
- **WHEN** alle leuchten und zielen
- **THEN** kann das Lätzchen aktiv vom Tablett an den Hals gelegt werden

### Requirement: Kommunikation
Eine Sprechblase MUSS (SHALL) sieben illustrierte Aktionen bieten.

#### Scenario: Kommunikation im Spiel
- **WHEN** Aaah, Zunge rein oder raus, Schlucken, Mund zu, Augen zu oder Alles gut gewählt wird
- **THEN** reagiert die Figur sichtbar und bei geschlossenem Mund pausiert die Behandlung

### Requirement: Persönlichkeit
Mensch und Hase MÜSSEN (SHALL) blinzeln und Gefühle zeigen.

#### Scenario: Persönlichkeit im Spiel
- **WHEN** die Figur öffnet
- **THEN** zoomt die Ansicht und der Hase zeigt große Schneidezähne und ein Möhrenstück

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

### Requirement: Schaltergesten
Die Lampen MÜSSEN (SHALL) Taster, Wippe, Drehknopf, Kippschalter, Dimmer und Ziehleine bieten.

#### Scenario: Schaltergesten im Spiel
- **WHEN** das Kind die ausgeschaltete Lampe passend drückt, wischt, dreht, kippt, schiebt oder herunterzieht
- **THEN** schaltet das Licht mit modellspezifischer Rückmeldung ein, ohne bereits auf den Mund zu zielen

### Requirement: Helligkeit
Der Dimmer MUSS (SHALL) die Schiebedistanz in Helligkeit übersetzen.

#### Scenario: Helligkeit im Spiel
- **WHEN** die Lampe danach ausgerichtet wird
- **THEN** bleibt die Helligkeit bis zum Ausschalten erhalten

### Requirement: Einfache Alternative
Alle Modelle MÜSSEN (SHALL) weiter per Tipp bedienbar sein.

#### Scenario: Einfache Alternative im Spiel
- **WHEN** eine Geste scheitert
- **THEN** zeigt die Hilfe die passende Bewegung und die Tippalternative

### Requirement: Stoffe
Weiß, bunt, kariert und gestreift MÜSSEN (SHALL) auf Tablett und am Hals unterscheidbar sein.

#### Scenario: Stoffe im Spiel
- **WHEN** der nächste Patient erscheint
- **THEN** wechselt der Stoff ohne direkte Wiederholung

### Requirement: Befestigung
Knopf, Klammer und Gummi MÜSSEN (SHALL) mit eigenem Symbol am Hals bedienbar sein.

#### Scenario: Befestigung im Spiel
- **WHEN** das Lätzchen nach dem Licht per Tipp oder Ziehen an den Hals gelegt ist
- **THEN** führt die Hilfe zum Verschluss, erst nach dem Schließen ist Aaah verfügbar
