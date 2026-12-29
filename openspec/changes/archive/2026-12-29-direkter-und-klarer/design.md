# Design

## Context

Der Kern des Rennens kannte „Sehr leicht“ nicht, es fuhr sich wie „Leicht“. Der Finger gab eine Kraft vor, keinen Ort. Der Tunnel summierte Kurven ab dem ersten Ring hinter dem Lichtpunkt; bei jedem neuen Ring (etwa fünfmal je Sekunde) sprang dadurch alles Ferne zur Seite.

## Decisions

- **Eigene Rennstufe `simple`** mit halb so vielen Streckenstücken wie `easy`, gleichem Tempo und gleicher Dichte. Ihre wenigen Kurven werden gleichmäßig auf die vier Seiten verteilt. Praxen und andere Spiele behalten ihre zwei Regelstufen; `RaceMode` leitet die Stufe aus Regel und „Sehr leicht“ ab.
- **Neuer Befehl `aim` mit einem Ort statt einer Kraft.** Der Weg des Fingers wird eins zu eins auf den Lichtpunkt übertragen, von dort aus, wo er gerade ist. So springt er beim Auflegen nicht, und der Finger verdeckt ihn nicht. Solange gezielt wird, drücken Kurven nicht, und das Ziel bleibt vor der Wand. Nach dem Loslassen gilt die bisherige Physik. Der Blick folgt dem Licht dort ohne Nachlauf, sonst federt es im Bild zurück; der nötige Fingerweg ergibt sich aus der Projektion und stimmt auch mit „Weniger wackeln“.
- **Kurven als geschlossenes Integral** ab genau der Stelle des Lichtpunkts. Der Verlauf ist damit stetig, egal wo die Ringe liegen. Hindernisse und Wand nutzen dieselbe Funktion.
- **Gezeigter Ort läuft gleichmäßig** mit der Bildzeit und gleicht sich dem Kern an, weil der Kern in festen Schritten rechnet und je Bild mal einen Schritt mehr oder weniger macht.
- **Wand aus einzelnen Vierecken, wo sich Ringe überschneiden.** In Kurven ragt der ferne Ring aus dem nahen heraus; als ein Vieleck gefüllt ergab das falsche Flächen. Dunkelheit hängt am Abstand statt an der Ringnummer. Am Übergang zweier Abschnitte haben beide denselben Ring, sonst klafft dort eine Lücke.
- **Zahnumriss aus derselben Form wie der Zahn**, auf eigener Ebene vor Lippe und Bart, und er macht dessen Drehung und Verschiebung mit. Fehlt der Zahn, leuchtet der Umriss der Stelle, an die er gehört. Die Sonderform für entzündetes Zahnfleisch entfällt, weil ein Umriss nichts verdeckt.

## Risks / Trade-offs

- [Mehr Flächen je Bild] → Einzelne Vierecke nur, wo Ringe sich überschneiden; Bildzeit vorher und nachher messen.
