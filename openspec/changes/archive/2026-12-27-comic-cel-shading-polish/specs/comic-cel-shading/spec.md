# comic-cel-shading Specification

## ADDED Requirements

### Requirement: Deterministisches 3-Ton-Cel-Shading-Farbsystem
Der Renderer SHALL für jede 24-Bit-RGB-Grundfarbe über `computeCelTones(baseColor)` konsistente, abgeleitete Cel-Shading-Töne (`base`, `shadow`, `deepShadow`, `highlight`, `rim`) berechnen, sodass alle 2D-Comic-Modelle mit Grundton, Schattenband und Glanzlicht plastisch wirken.

#### Scenario: Korrekte Helligkeits-Ordnung der abgeleiteten Cel-Töne
- **WHEN** `computeCelTones(color)` für typische Haut-, Haar-, Shirt-, Metall- und Hintergrundfarben aufgerufen wird
- **THEN** liegt jeder berechnete Wert im gültigen 24-Bit-RGB-Bereich `[0x000000..0xffffff]` und es gilt `luminance(deepShadow) <= luminance(shadow) <= luminance(base) <= luminance(highlight) <= luminance(rim)`

### Requirement: Organische Bezier-Konturen bei voller Hitbox-Kompatibilität
Alle Gesichts-, Zahn-, Frisuren-, Tier-, Lampen-, Lätzchen- und Hand-Modelle in `src/renderer/` SHALL weiche, abgerundete Bezier-Konturen und 3-Ton-Schattierungen verwenden, ohne die im Headless-Core definierten Hitboxen, Mundhöhlen-Grenzen oder Eingabe-Invarianten zu verändern.

#### Scenario: Vollständige Kompatibilität mit allen bestehenden Headless-Tests
- **WHEN** nach der visuellen Aufwertung des Renderers die gesamte Headless-Test-Suite (`npm test`) und der Architektur-Guard ausgeführt werden
- **THEN** bestehen alle bestehenden Core- und Architektur-Tests unverändert und ohne Performance-Regression
