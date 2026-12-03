---
type: feature
---
# Umstieg von rqm

## Goal
Ein Projekt, das seine Arbeit bisher mit `rqm` geführt hat, führt sie mit der CLI von oxolotl weiter, ohne `rqm` und ohne Verlust.

## Spec

Geschrieben am 2026-11-24 auf Wunsch des Nutzers ohne Fragerunde: „schnellstmöglich weg von
rqm“. Grundlage: `docs/domain-model.md`, Feature `release-1/020-work-core`, `rqm help`
(Vorgänger aus dem Repo `requirements`).

### Problem

Die Projekte des Nutzers führen ihre Arbeit in `reqs/` im Format von `rqm`, auch oxolotl
selbst. `020-work-core` liest und prüft nur und setzt `built` und `verified`. Den Agenten
fehlen danach zwei Fähigkeiten, die sie täglich mit `rqm` nutzen: Todos anlegen und erledigen
und Schulden beim Lesen einer Datei erhalten. Außerdem passt das alte
Format nicht zum Domain Model: `status:` ist dort abgeleitet und wird nicht geschrieben, ein
Häkchen ohne `verified` ist ein Fehler, `triage` heißt `disposition`, und eine Schuld trägt
`trigger`, `size` und `state` im Frontmatter.

### Lösung

Zwei Fähigkeiten schließen die Lücke, und `oxo migrate` hebt ein `rqm`-Projekt einmalig ins
Format von oxolotl. Das Layout bleibt: ID ist der Pfad ohne `.md`.

### Anforderungen

- `oxo todo add|done|list` legt Todos an, erledigt sie und listet die offenen, auch über alle Projekte unter einem Ordner.
- Ein Agent bekommt beim Lesen einer Datei die offenen Schulden mit `trigger: read`, deren `paths` passen; der erste Adapter ist der für Claude Code.
- `oxo migrate` hebt ein `rqm`-Projekt ins Format von oxolotl, danach meldet `check` 0 Fehler.
- Der Skill `oxolotl` nennt jeden neuen Befehl.

### Eigene Entscheidungen

- `new`, `mv`, `rm`, `path`, `finish` und `archive` übernimmt oxolotl nicht. Der Agent
  schreibt, verschiebt und löscht die Dateien selbst, `check` findet verwaiste `blocked_by`; die
  ID ist der Pfad; `finish` ersetzen `built` und `verified`; Historie kommt aus Git.
- `todo add` behält die Signatur von `rqm` (`-s`, `--due`, `--when`, Arbeit auf stdin), damit
  Skills nur den Befehlsnamen tauschen.
- Schulden erreichen den Agenten über einen Read-Hook je Agent statt über den Link
  `.claude/rules/debt`, weil das neue Frontmatter der Schuld die paths-Regel stört. Der erste
  Adapter ist Claude Code; Codex, agy und die übrigen Trigger bleiben im Feature `debt-triggers`.
- Migration einer Story oder eines Bugs mit mindestens einem Häkchen: `built` und
  `verified: <HEAD> rqm-migration`. Alle Häkchen ergeben delivery `verified`, offene Kriterien
  bekommen `- unmet: offen bei der Migration aus rqm` und ergeben `unmet`.

### Testentscheidungen

- Höchste Naht ist die CLI über Fixture-Projekte, wie in `020-work-core`.
- `migrate` läuft zusätzlich über eine Kopie dieses Repos; dort muss `check` 0 Fehler melden.

### Nicht im Umfang

- Die Migration der übrigen Projekte des Nutzers und das Umstellen seiner Skills; das tun deren
  Repos.
- Read-Hooks für Codex und agy, Trigger `plan`, `merge`, `release`, `review`.
- Eine Darstellung archivierter Features; `archive:` wird durchgereicht.

## Addendum

2026-11-24, Entscheidung des Nutzers: `design-pull` entfällt. Entwürfe zeichnet der Nutzer und legt
sie unter `docs/designs/<story-id>/` ab (`.claude/rules/ui-drafts.md`); ein Befehl, der aus einem
Design-Werkzeug kopiert, bände oxolotl an dieses Werkzeug (`AGENTS.md`, „Technology
neutrality“).

## State

CLI: `oxo todo add|done|list`, `oxo debts --path <file>` and `oxo migrate [--dry-run]` in `src/host/cli/main.ts` (commands keyed by two words, `optionSpecs`); rendering in `src/host/cli/todo.ts`, `src/host/cli/debts.ts` (`projectFileOf`) and `src/host/cli/migrate.ts` (`plannedChanges` checks a clean tree, reads the `.md` files and plans deleting the link `.claude/rules/debt`; `applyChanges` writes).
Migration: `PlanMigration`, `LegacyProject`, `FileChange`, `Edit`, `MigrationError` in `src/logic/migration.contract/index.ts`; `planRqmMigration` in `src/logic/migration.rqm/index.ts` is pure, line-preserving frontmatter edits in `src/logic/migration.rqm/source.ts`.
Logic: `Work.todos()`, `addTodo(request, now)`, `markDone(id, now)` in `src/logic/work/todos.ts`; `Work.readDebts(file)` with `ReadDebt` in `src/logic/work.contract/index.ts`, implemented by `readDebtsOf` in `src/logic/work/debts.ts`.
Store: `WorkStore.todos()`, `addTodo(NewTodo)`, `Fact` in `src/data/work-store.contract/index.ts`; `StoredDebt.body` parsed in `src/data/work-store.markdown/debt.ts`.
Read hook: `src/host/read-hooks/claude-code.ts`, bin `oxo-read-hook-claude-code` (`readHookBinOf` in `src/cross-cutting/product.model/`), PostToolUse on Read, exit 0 on any failure.
JSON contract of the commands: `docs/cli-json.md`; skill `skills/oxolotl/SKILL.md` lists them and the settings entry of the hook.
Tests: `test/cli/todo.test.ts`, `test/cli/debts.test.ts`, `test/read-hooks/claude-code.test.ts` over copies of `test/fixtures/basic`; `test/cli/migrate.test.ts` over committed copies of `test/fixtures/rqm-legacy` (snapshots `migrate.rqm-legacy.*`) and over a git worktree of this repository.
