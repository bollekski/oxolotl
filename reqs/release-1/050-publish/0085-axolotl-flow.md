---
type: story
blocked_by: [release-1/040-story-run/bugs/fix-round-without-change]
review: required
built: f54611bde775b271e465eb9e730b39ae8cc31fbf
verified: 5a142bc93d7097aca49448dad19a6f0397e8a017 review
---
# Runs, CLI und Skill einfach genug für ein Axolotl

## Goal
Der Nutzer startet, verfolgt und beendet einen Run, ohne dessen Mechanik zu kennen, und CLI, Skill `oxolotl` und Koordinator-Brief erklären einen Run mit denselben wenigen Begriffen.

## Context
Prinzip: `north-star.md`, „Simple enough for an axolotl in use too“; `AGENTS.md`, Abschnitt „Axolotl“.

Anlass: Run `run_e738c0c3fd43` am 2026-11-25. Kriterium 3 von `008-runs-call-plugin-cli` konnte nur ein Live-Lauf mit dem Nutzer belegen. Trotzdem liefen zwei Fix-Runden ohne Code-Änderung. `oxo run defer` lehnte ab, solange eine Fix-Runde lief. Der Nutzer musste Fix-Runden, Limits und Task-IDs verstehen, um zu entscheiden.

Der Bug `release-1/040-story-run/bugs/fix-round-without-change` beseitigt Fix-Runden ohne Wirkung. Diese Story baut auf ihm auf.

Changes: `src/logic/pipeline/coordinator-brief.ts`, `src/logic/pipeline/plan.ts`, `src/host/cli/run.ts`, `src/host/cli/texts/`, `skills/oxolotl/SKILL.md`, `docs/cli-json.md`.

## Acceptance criteria
- [x] `oxo run defer <id>` schiebt ein Item in jedem Zustand eines Runs auf, auch während einer Fix-Runde.
  - evidence: test/cli/run.test.ts schiebt während einer laufenden Fix-Runde auf; test/logic/run-defer.test.ts prüft den Start vor einem Urteil, eine fehlgeschlagene und eine offene Aufgabe nach einem Urteil. src/logic/pipeline/defer.ts prüft die Position des Runs nicht mehr.
- [x] Jede Frage, die der Brief den Koordinator an den Nutzer stellen lässt, nennt den Titel des Items, das offene Kriterium und die Antworten, ohne Fix-Runde, Limit, Pipeline oder Task-ID.
  - evidence: src/logic/pipeline/coordinator-brief.ts: jede Nutzerfrage nennt Titel des Items, offene Kriterien und Antworten und hält die Run-Mechanik heraus; test/logic/run-start.test.ts prüft das.
- [x] Der Koordinator-Brief eines Runs mit drei Items hat höchstens halb so viele Zeilen wie der Brief von `run_e738c0c3fd43`.
  - evidence: test/logic/run-start.test.ts: Brief mit drei Items hat 10 Zeilen (1815 Zeichen); der Renderer vor f54611b rendert denselben Run in 30 Zeilen (2280 Zeichen), der Renderer von run_e738c0c3fd43 (710a575) braucht für ein Item 21 Zeilen.
- [x] Der Skill `oxolotl` benennt einen Run mit den Begriffen der CLI-Hilfe und verweist für Befehle und Flags auf `oxo --help`, statt sie zu wiederholen.
  - evidence: skills/oxolotl/SKILL.md, Abschnitt Runs, verwendet Run, Item, Coordinator, Verify, Defer und End Report wie oxo run --help und verweist für Befehle und Flags auf oxo --help.
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify auf 4927edb: Editor-Build, tsc, Biome und 1125 Tests in 90 Dateien grün.
