# Design

## Context

Jeder Beruf hat seit dem Frisör einen eigenen Kern und eine eigene Darstellung an derselben Anwendung. Siehe `proposal.md` für die Motivation.

## Goals / Non-Goals

**Goals:** ein rechnerisch prüfbares Rennen; flüssig auf schwachen Tablets; mit einem Daumen fahrbar.

**Non-Goals:** echtes 3D, Physik-Bibliothek.

## Decisions

- **Zwei Kerne, ein Besuch:** Praxis und Rennen sind getrennte Kerne. Ein dünner Ablauf reicht den Patienten vom einen zum anderen. Beide bleiben so für sich prüfbar.
- **Praxis nach dem Muster des Salons:** eine Funktion nennt den nächsten Schritt, Hilfe und Testspieler teilen sie.
- **Strecke als Liste kurzer Stücke** mit Krümmung nach links/rechts und oben/unten, Weite und Abschnitt. Der Kern kennt nur Weg, Lage im Querschnitt und Tempo.
- **Tunnel aus gestaffelten Ringen**, von hinten nach vorn gezeichnet und perspektivisch verkleinert. Das passt zum gezeichneten Stil und braucht keine 3D-Bibliothek. Alternative Shader: schneller, aber ohne Tuschelinien.
- **Freier Weg wird beim Erzeugen gesichert:** Zuerst entsteht eine fahrbare Linie, Hindernisse kommen nur daneben. Ein Testfahrer fährt sie bei vielen Seeds nach.
- **Lenken durch Ziehen** an beliebiger Stelle des Tunnels, Gas, Bremse und Schlinge als große Knöpfe rechts. Tastatur mit Pfeilen geht auch. Der Handversatz spielt hier keine Rolle, weil relativ gelenkt wird.
- **Geist** ist die aufgezeichnete Lage der ersten Fahrt, keine zweite Simulation.
- **Zusammenstöße blinken in der Helligkeit höchstens dreimal pro Sekunde**, damit niemand durch Flackern gefährdet wird.

## Risks / Trade-offs

- [Viele Ringe kosten Zeit auf schwachen Geräten] → feste Zahl an Ringen, Formen werden wiederverwendet statt neu gebaut
- [Umfang ist doppelt so groß wie ein reines Rennen] → erst das Rennen, dann die Praxis; das Rennen ist auch allein spielbar
- [Schwindel] → „Weniger wackeln“, außerdem bleibt die Mitte des Bildes ruhig
- [Zwei Minuten werden eintönig] → vier Abschnitte mit eigenem Aussehen und steigendem Tempo
