# Proposal: Session, Spielerwechsel & Praxis-Wand (`session-and-gallery`)

## Why
Kinder spielen das Zahnarztspiel entweder allein oder abwechselnd zu zweit an einem Gerät und möchten ihre geheilten Patienten stolz an einer bunten Praxis-Wand sammeln. Außerdem soll im Startmenü optional ein kleiner Eltern-Schalter bereitstehen, um Erwachsenen-Extras (wie Zigarette/Seifenblasen-Pfeife) ein- oder auszuschalten.

## What Changes
- **Headless Session- & Galerie-Modell (`src/core/session.ts`)**:
  - 1- oder 2-Spieler-Konfiguration inkl. bereinigter Namenseingabe mit kindgerechten Fallbacks (`"Zahnarzt 1"`, `"Zahnarzt 2"`), eindeutigen Spielerfarben (`#ff4d6d` und `#00bbf9`) und optionalem Flag `allowAdultExtras` (Standard: `true`).
  - Deterministischer Rundenwechsel nach jeder geheilten Figur: Bei 2 Spielern wechselt der aktive Spieler automatisch und löst den `handoff`-Bildschirm mit großem Spieler-Banner aus.
  - Schwierigkeits-Skalierung (sanft ansteigender Patienten-Index pro laufender Praxis-Runde).
  - **Praxis-Wand (`PracticeWall`)**: Speichert für jeden geheilten Patienten einen Polaroid-Eintrag (Patienten-Name/Typ, Hintergrundfarbe, Charakter-Snapshot-Metadaten, heilender Spieler + Spielerfarbe, Stempel/Note, leicht schiefer Comic-Drehwinkel).
- **Comic-Startmenü, Handoff-Overlay & Praxis-Wand-UI (`src/app/overlays.ts` + `src/styles/main.css`)**:
  - Knallbuntes, kindgerechtes Comic-Overlay (große Buttons >= 64px) für „Wie viele Spieler?“ (`1 Spieler` / `2 Spieler`), Namensfelder bei 2 Spielern, dezenter Eltern-Toggle („Erwachsenen-Extras“), Spielerwechsel-Banner („Jetzt ist <Name> dran!“) und jederzeit öffenbare Polaroid-Praxis-Wand mit Spieler-Farbrahmen & Zähler.
- **Unit- & Funktionaltests (`tests/core/session.test.ts`)**:
  - Vollständige deterministische Abdeckung von 1-/2-Spieler-Start, Namens-Trimming/Fallbacks, Wechsel-Zyklus, Eltern-Toggle, Polaroid-Aufzeichnung und Galerie-Öffnen/Schließen.
