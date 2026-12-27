# Proposal: Spaßfiguren & Mund-Hindernisse (`special-patients-and-obstacles`)

## Why
Überraschende tierische und fantastische Spaßfiguren mit verrückten Spezialeffekten sowie witzige Mund-Hindernisse (Lutscher, Kaugummi-Blase, langer Bart, Seifenblasen-Pfeife, Party-Tröte, Spaghetti-Nudel usw.) verleihen dem Zahnarztspiel seinen unverwechselbaren *Day-of-the-Tentacle*/*Sam-&-Max*-Humor und hohen Wiederspielwert.

## What Changes
- **Alle 11 Spaßfiguren & Charakter-Spezialeffekte (`src/core/specialPatients.ts`)**:
  - `superhero` (bunte Maske), `rabbit` (riesige Schneidezähne + Möhren-Stücke), `lion` (Brüllen beim „Aaah machen“ lässt alle 3 Lampen wackeln!), `dog` (hechelt häufig mit heraushängender Zunge → öfter „Zunge rein“ nötig), `cat` (schnurrt zufrieden bei „Alles gut!“ + Fischgräte zwischen den Zähnen), `yeti` (Eiszapfen an den Zähnen zum Abtauen), `dinosaur` (extra-spitze Zähne + quer eingeklemmter Comic-Knochen), `sloth` (Super-Zeitlupe + nickt schläfrig fast ein), `meerkat` (schaut nervös nach links/rechts + schnüffelt am Werkzeug), `pirate` (wünscht sich explizit einen Goldzahn), `vampire` (abgebrochener spitzer Eckzahn).
  - Gemischer Patienten-Pool im `GameEngine`: zufällige Mischung aus den 4 Grundfiguren und den 11 Spaßfiguren.
- **Alle Mund-Hindernisse (`src/core/obstacles.ts`)**:
  - Erwachsenen-Extras (`cigarette`, `bubble-pipe`) erscheinen ausschließlich bei erwachsenen Figuren und nur wenn `session.allowAdultExtras === true`.
  - Allgemeine Spaß-Hindernisse: `long-beard` (langer Bart über dem Mund, abzurasiert), `bubblegum` (Kaugummi-Blase), `giant-lollipop` (riesiger Lutscher), `party-horn` (trötet beim Wegnehmen), `endless-spaghetti` (lange Spaghetti-Nudel), `cotton-candy-beard` (klebriger Zuckerwatte-Bart), `marshmallow` (Riesen-Marshmallow).
  - Entfernen per Drag/Tap (bei `long-beard` über Rasierer oder Rasier-Drag), blockiert das vollständige Öffnen bzw. die Zahnbehandlung bis das Hindernis weg ist.
- **Comic-2D-Renderer-Erweiterung (`src/renderer/patientRenderer.ts`)**:
  - Zeichnet alle 11 Spaßfiguren mit markanten Comic-Features (Löwenmähne, Hasenohren, Hunde-Schlappohren, Katzenohren & Schnurrhaare, Yeti-Hörner & zotteliges Fell, Dino-Schuppen & Zacken, Faultier-Augenringe, Erdmännchen-Spitznase + hin- und herwandernde Augen, Superhelden-Maske, Piratenhut & Augenklappe, Vampir-Kragen & spitze Ohren) sowie alle Mund-Hindernisse (inkl. aufsteigender Seifenblasen bei `bubble-pipe`!).
- **Deterministische Unit- & Funktionaltests (`tests/core/specialPatients.test.ts`)**:
  - Prüft alle 11 Spaßfiguren, jeden einzelnen Spezialeffekt (Löwen-Lampenwackeln, Hunde-Hecheln, Katzen-Schnurren, Faultier-Zeitlupe & Einnicken, Erdmännchen-Blickwechsel, Piraten-Goldzahn-Wunsch, Vampir-Eckzahn, Yeti-Eiszapfen, Hase-Möhren, Dino-Knochen), alle Mund-Hindernisse sowie den Eltern-Toggle (`allowAdultExtras: false`).
