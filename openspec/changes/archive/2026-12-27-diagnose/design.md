# Design

- Der Kern entscheidet mit `isSecret(state, tooth)`, ob verraten werden darf. Die Darstellung wählt danach nur den Text.
- Geheim ist ein Schritt bei „Knifflig“, solange keine Hilfe blinkt, höchstens ein falsches Werkzeug probiert wurde, das richtige nicht in der Hand liegt und der Schritt nicht begonnen ist.
- Der untersuchte Zahn (`examined`) hat Vorrang bei Hilfe und Anleitung, bis ein anderer Zahn behandelt wird.
- Ein eigenes Kommando `examine` statt eines unsichtbaren Werkzeugs: Der Finger ohne Werkzeug tat bisher nichts.
