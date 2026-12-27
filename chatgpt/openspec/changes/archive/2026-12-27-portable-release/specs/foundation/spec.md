## ADDED Requirements

### Requirement: Relative Releases
Der Produktionsbuild MUSS (SHALL) alle eigenen JavaScript-, CSS- und Font-Assets relativ zum ausgelieferten HTML-Dokument verlinken.

#### Scenario: GitHub-Pages-Unterpfad
- **WHEN** `dist/index.html` aus einem Unterpfad geöffnet wird
- **THEN** laden CSS, JavaScript und Schriftarten ohne Kenntnis der Domainwurzel

#### Scenario: Offline-Build
- **WHEN** der Offline-Exporter auf den Produktionsbuild angewendet wird
- **THEN** enthält die erzeugte HTML-Datei keine absoluten lokalen Pfade oder Host-URLs
