# Design

- **Flugbahn ohne Renderer:** `src/core/drop.ts` rechnet Fall, Aufprall, Drehung und Verformung. Das Startbild setzt daraus nur die Transformation eines SVG.
- **Verformung:** Eine Feder, die jeder Aufprall anstößt. Gestaucht wird immer senkrecht zum Boden, unabhängig von der Drehung.
- **Ton erst nach Berührung:** Browser verbieten Ton vor der ersten Berührung. Die Aufnahme wartet dann im angehaltenen Audio-Kontext und startet mit der ersten Berührung; dabei fällt noch eine Frucht.
- **Nicht durcheinander:** Solange eine Aufnahme läuft, wartet das Vorlesen und die Musik tritt zurück. Die Aufnahme zum Schluss beginnt nach dem Tusch.
- **Neue Aufnahmen:** Jede `.m4a` in den beiden Ordnern gehört automatisch dazu. Im fertigen Spiel heißen die Dateien `voice-…`, ohne Leerzeichen. Leise Aufnahmen werden beim Abspielen angehoben, die Lautstärken liegen weit auseinander.
