# Design

- Gespeichert werden nur Zähler je Figur und Problem sowie die besten Sterne, unter einem Schlüssel im `localStorage`. Das sind keine Angaben über das Kind, daher ohne Nachfrage. Löschen geht im Heft.
- Die Logik (`book.ts`) bekommt den Speicher übergeben und ist damit ohne Browser prüfbar. Unlesbare oder fremde Werte werden verworfen.
- Die Bilder zeichnet das Spiel beim Öffnen mit denselben Ansichten wie im Spiel, nacheinander, damit das Heft sofort aufgeht. Schatten entstehen per CSS aus demselben Bild.
