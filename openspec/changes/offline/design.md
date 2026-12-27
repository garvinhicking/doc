# Design

- Ein kleines Vite-Plugin schreibt nach dem Bauen `sw.js` mit der Liste aller Dateien und einem Prüfwert daraus. Eine Bibliothek ist dafür nicht nötig.
- Die Startseite kommt zuerst aus dem Netz und nur ersatzweise aus dem Speicher, damit neue Fassungen sofort erscheinen. Alle anderen Dateien tragen einen Prüfwert im Namen und kommen zuerst aus dem Speicher.
- Browser erlauben das nur über HTTPS oder `localhost`. Sonst läuft das Spiel wie bisher, nur ohne Speicher.
- Die Symbole sind fertige PNG-Dateien in `public/`, gezeichnet aus dem Maskottchen (`scripts/icons.mjs`).
