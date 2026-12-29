# Design

## Context

Vier Kerne (`game`, `salon`, `clinic`, `belly`) füllen bei `invite` je selbst `state.guests` und leeren es bei der Wahl. Gastdaten sind reine Daten. Beim Zahnarzt enthalten sie Zeitpunkte des laufenden Spiels und `Infinity`, was JSON nicht kennt.

## Goals / Non-Goals

**Goals:** Eine gemeinsame Regel für Plätze, ohne Renderer und ohne Browser prüfbar.

**Non-Goals:** Umzug zwischen Versionen mit geändertem Aufbau der Köpfe. Solche Daten werden verworfen.

## Decisions

- **`src/core/seats.ts` mit `Seats<G>`**: drei Plätze, freie sind `null`. `fill` besetzt nur freie, `take` nimmt jemanden heraus, `clear` leert alle. Die Kerne geben nur noch an, wie ein neuer Gast entsteht. `state.guests` bleibt wie bisher nur gefüllt, solange gewählt wird.
- **Kern liefert und liest den Speicherstand** (`waiting`, `seat`), die Anwendung legt ihn unter `wackelzahn.waitingroom` ab, je Beruf.
- **Zahnarzt speichert nur Aussehen, Name, Probleme je Zahn und Hindernis** und baut den Patienten neu auf. So geraten keine alten Zeiten ins Spiel. Die übrigen Berufe speichern Kopf und Beschwerden.
- **Prüfung beim Lesen:** Der Aufbau wird mit einem frisch erzeugten Gast verglichen, Kennungen mit den bekannten. Passt etwas nicht, bleibt der Platz frei. Alternative wäre eine Versionsnummer allein, die man beim Ändern leicht vergisst.
- **„Alle raus!“ im Kern als `everybodyOut`**, damit Spaßfiguren in den Vorrat zurückkehren.
- **Wer bleibt, behält auch seine Albernheit**, solange die Seite offen ist. Neue rutschen von der Seite herein, mit „Weniger wackeln“ sitzen sie einfach da.

- **Beschwerden bleiben auch nach einem Stufenwechsel**, wie sie im Wartezimmer angesagt wurden. Wer mit drei Beschwerden wartet, bringt sie auch bei „Leicht“ mit. Kürzen würde das Versprechen aus der Sprechblase brechen.

## Risks / Trade-offs

- [Zwei offene Fenster überschreiben sich] → Der letzte Stand gilt, beide sind gültig.
