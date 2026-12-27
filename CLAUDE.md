# Zahnarztspiel — Projekt-Leitfaden

Dieses Projekt wird **strikt Spec-Driven mit OpenSpec** entwickelt.

## Verbindliche Regeln

1. **OpenSpec ist Single Source of Truth**
   - Alle System-Spezifikationen liegen unter `openspec/specs/`.
   - Jedes Feature und jede Änderung wird als eigener Change unter `openspec/changes/<change-name>/` (`proposal.md`, `design.md`, `specs/`, `tasks.md`) geplant, umgesetzt, validiert (`openspec validate --all`) und anschließend archiviert.
   - Kein Feature-Code ohne vorherige OpenSpec-Spezifikation.

2. **Sprachregelung**
   - Arbeitssprache, Spezifikationen, Reviews und Kommunikation: **Deutsch**.
   - Gesamter Quellcode (Bezeichner, Typen, Kommentare, Tests, Commit-Nachrichten): **Englisch**.

3. **Architektur-Grundregel**
   - Strikte Trennung zwischen **Headless-Spiellogik** (`src/core/`, reines TypeScript ohne DOM-, Browser- oder Renderer-Abhängigkeiten) und **Renderer / Audio / UI** (`src/renderer/`, `src/audio/`, `src/app/`).
   - Alle Spielregeln müssen deterministisch, schnell und algorithmisch per Fixtures testbar sein (`npm test`).

4. **Modell- & Review-Workflow**
   - Standard-Implementierung: **Opus** (bzw. Hauptmodell in alternativen Umgebungen).
   - Nach jedem Feature-Change: **1 bis maximal 3 Review-Runden** durch **Sonnet** (bzw. Review-Subagent) mit Fokus auf *Bedienbarkeit, Spielspaß, Zahnarztrelevanz, Detailverliebtheit* sowie Architektur & Testabdeckung. Feedback wird durch **Opus** umgesetzt.
   - Testausführung: **Haiku** (bzw. schneller Test-Runner-Subagent); Testanalyse: **Sonnet**.
   - Komplexe Recherche / Detailaufgaben: **Fable** (bzw. Deep-Research-Subagent).
