---
type: feature
blocked_by: [release-1/010-scaffold]
---
# Lauf einer Story

## Goal
Der Nutzer startet den Lauf einer Story, und Orcas Coordinator lässt sie in einem eigenen Worktree nach der Pipeline bauen, verifizieren und bis zu einer Grenze nachbessern.

## Spec

Geschrieben am 2026-11-23 nach fünf Fragerunden und der Abnahme durch den Nutzer. Grundlage:
Epic `release-1`, Umfang Punkt 3, ADR-0006, ADR-0012, `docs/components.md` („Project settings“), `docs/domain-model.md` („Runs“), `docs/orca-facts.md`.

### Problem

Eine Story wird heute von Hand an Agenten gegeben. Der Lauf soll ohne den Nutzer bis zu einer
verifizierten Lieferung kommen, und wer baut, darf nicht verifizieren.

### Lösung

`logic/pipeline` plant den Lauf als Task-Graph aus den Steps der Pipeline und entscheidet nach
jedem verify; `logic/runner.orca` legt Worktree, Run und Tasks in Orca an und startet den
Coordinator. Orca trägt den Lauf (ADR-0012).

### Anforderungen

- `oxolotl.yaml` liefert `language`, `verify` und `principles` für die Briefs; `.oxolotl/pipelines/<name>.yaml` definiert Rollen, Steps und Fix-Runden; ohne Datei gilt die eingebaute Pipeline build, dann verify.
- `check` lehnt eine Pipeline ab, in der ein verify-Step die Rolle eines build- oder fix-Steps trägt.
- `oxo run start <story> [--pipeline <name>] [--json]` legt einen eigenen Orca-Worktree auf eigenem Branch, einen Run und je Step eine Task mit `deps` an und startet den Coordinator; jeder Task-Titel beginnt mit der ID der Story.
- Jeder Brief nennt die Story, ihre `refs`, `principles` und `verify` in der Sprache aus `language`.
- `oxo run advance <story> --from <handle> [--pipeline <name>] [--json]` legt nach einem verify mit delivery `unmet` eine fix- und eine neue verify-Task an, bis die Zahl der Fix-Runden der Pipeline erreicht ist; danach meldet es `limit_reached`.
- Am Limit fragt der Coordinator den Nutzer: Stopp beendet den Lauf, Vertagen schreibt den Endbericht `.oxolotl/runs/<story>.md` in den Lauf-Branch mit offenen Kriterien, `unmet`-Zeilen, Runden und Task-IDs.
- Ein Lauf startet nur für eine Story in der Frontier.
- Ein echter Lauf in Orca bringt eine Story dieses Repos bis `verified`.

### Entscheidungen des Nutzers

- Start aus CLI und Karte über denselben Contract.
- Je Lauf ein eigener Worktree auf eigenem Branch; über den Merge entscheidet der Nutzer.
- Verifier ist Builder heißt: gleiche Rolle.
- Fix-Runden in der Pipeline konfigurierbar; am Limit entscheidet der Nutzer live über Stopp
  oder Vertagen; Vertagen schreibt den Endbericht als Datei in den Lauf-Branch.
- Die Pipeline nennt eine Rolle `coordinator` wie die übrigen, Vorgabe claude.

### Eigene Entscheidungen

- Orcas `ask` läuft vom Worker zum Coordinator. Den Nutzer fragt der Coordinator deshalb in
  seinem eigenen Tab; Orca zeigt ihn dann als `waiting`.
- Die erste Story misst, wie ein Lauf einen Worktree über Orcas CLI anlegt und ob
  `worker-start` die Rechte-Einstellung je Agent übernimmt, und trägt beides in
  `docs/orca-facts.md` ein.
- Die eingebaute Fix-Grenze ist 2 Runden.

### Testentscheidungen

- `logic/pipeline` gegen ein Fake von `runner.contract`: Plan, Fix-Runden, Limit, Rollenprüfung.
- `logic/runner.orca` gegen ein Fake-Binary, das die Aufrufe von Orcas CLI aufzeichnet und
  gemessene Antworten liefert.
- Ein echter Lauf in Orca als letzte Story.

### Nicht im Umfang

- Menschliche Gates in der Pipeline, `offer`, Stufenfreigaben, Merge des Lauf-Branch,
  Debt-Injektion in Briefs, Kostenbericht.

## State

`docs/orca-facts.md`, „Coordinator runs“ und „Run worktrees“: gemessene Orca-Aufrufe und das Verhalten echter Läufe (Coordinator fragt am Limit als Text im eigenen Tab, Task mit gescheitertem Dep bleibt `pending`, `worktree rm` behält Branches mit Commits).
`src/data/project-settings.contract/` und `.yaml/`: `ProjectContext`, `PipelineSettings` aus `.oxolotl/pipelines/*.yaml`. `src/data/run-reports.contract/` und `.git/`: `RunReports.save(story, report)` schreibt und committet `.oxolotl/runs/<story>.md`.
`src/logic/pipeline.contract/`: `Pipeline`, `Runs.start`, `Runs.advance` (`done`, `fix_round`, `round_open`, `limit_reached`), `Runs.defer`, `PipelineError`.
`src/logic/pipeline/`: `runs.ts`, `advance.ts` (`runStateOf`), `defer.ts`, `plan.ts`, `coordinator-brief.ts`, `built-in.ts`, `validate.ts`. `brief.ts` rendert die Briefs über `briefOf` mit `BriefStep` und `inLanguage`. Build und Fix fragen bei unklarem Sollverhalten im Terminal nach und warten auf die Antwort, bevor sie weiterarbeiten oder den Build erfassen.
`src/logic/runner.contract/` und `runner.orca/`: `create`, `startCoordinator`, `runOf`, `addTasks`, `ownHandleInShell`, `RunnerError`.
`src/host/cli/`: `run start`, `run advance`, `run defer` in `main.ts`, Ausgabe in `run.ts`; JSON in `docs/cli-json.md`.
Tests: `test/logic/run-start.test.ts`, `run-advance.test.ts`, `run-defer.test.ts`, `runner-orca.test.ts`, `test/data/run-reports.test.ts`, `test/cli/run.test.ts`, Fake `test/fake-orca/orca`, Fixture `test/fixtures/run/`.
Echte Läufe in Orca: `test/e2e/README.md` (Wegwerf-Projekt, Pipeline mit kleinem Modell, beide Läufe, Aufräumen). Zuletzt grün auf Orca 1.4.272 am 2026-11-24.
