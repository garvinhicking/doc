## ADDED Requirements

### Requirement: Schwierigkeit in den Optionen
Die Optionen MUST „Sehr leicht“, „Leicht“ und „Knifflig“ anbieten. Die Wahl MUST sofort gelten, auch mitten im Besuch, ohne dass etwas Geleistetes verloren geht, und nach einem Neuladen erhalten bleiben. Startbild und Optionen MUST dieselbe Wahl zeigen. Wie viele Beschwerden oder Wünsche jemand hat, SHALL sich erst beim nächsten Besuch ändern.

#### Scenario: Mitten im Besuch umstellen
- **WHEN** während einer Behandlung in den Optionen eine andere Stufe gewählt wird
- **THEN** geht es an derselben Stelle in der neuen Stufe weiter

#### Scenario: Neu laden
- **WHEN** eine Stufe gewählt und die Seite neu geladen wird
- **THEN** ist sie auf dem Startbild und in den Optionen ausgewählt
