# Design

## Context

Die Buildnummer ist die Zahl der Commits und stand bisher als reiner Text auf dem Startbild.

## Goals / Non-Goals

**Goals:** Verständlich für Kinder und Eltern. **Non-Goals:** Vollständigkeit.

## Decisions

- **Gepflegte Liste in `src/app/changelog.ts`** statt Commit-Texten, die für Entwickler geschrieben sind.
- **Ein Eintrag gilt ab seinem Build** bis zum nächsten. So findet jede Fassung ihren Eintrag.

## Risks / Trade-offs

- [Der Eintrag wird vergessen] → Regel in `openspec/config.yaml`.
