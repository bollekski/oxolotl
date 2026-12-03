---
type: story
blocked_by: [release-1/020-work-core/030-check-structure, release-1/020-work-core/060-todos-and-debts, release-1/020-work-core/070-work-root, release-1/025-rqm-cutover/030-debt-read-hook]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# rqm-Projekt mit migrate ins Format von oxolotl heben

## Goal
`oxo migrate` hebt ein Projekt im Format von `rqm` einmalig ins Format von oxolotl, und danach meldet `oxo check` 0 Fehler.

## Context
Changes: `src/logic/rqm-migration.contract/index.ts`, `src/logic/rqm-migration/index.ts`, `src/host/cli/main.ts`, `src/host/cli/migrate.ts`, `docs/cli-json.md`, `skills/oxolotl/SKILL.md`, `test/cli/migrate.test.ts`, `test/fixtures/rqm-legacy/`

Alles neu außer `main.ts`, `docs/cli-json.md` und `SKILL.md`.

Altes Format: `rqm help` und die Format-Regel, die `rqm` mitbringt. Abbildung (Spec, eigene Entscheidungen):

- `status:` fällt in jeder Datei weg, auch beim Todo (erledigt heißt `done:` gesetzt).
- Story oder Bug mit mindestens einem Häkchen: `built: <HEAD>` und `verified: <HEAD> rqm-migration`; jedes offene Kriterium bekommt darunter `- unmet: offen bei der Migration aus rqm`.
- `triage:` wird `disposition:`.
- Schuld unter `debt/`: Zeile `Size: S|M|L` aus dem Body wird `size`; dazu `area: code`, `state: open`, `trigger: read` mit `paths`, ohne `paths` `trigger: review`.
- `blocked_by` auf ein Feature mit `archive:` ohne Units fällt weg, weil es in oxolotl nie fertig würde.
- `reqs/HISTORY.md` zieht nach `docs/requirements-history.md`.
- Der Link `.claude/rules/debt` wird gelöscht; der Hook aus `030-debt-read-hook` übernimmt.
- `archive`, `review`, `skill`, `prototype` und unbekannte Schlüssel bleiben.
- Bricht bei uncommitteten Änderungen ab. Committet nicht selbst.

## Acceptance criteria
- [x] Über `test/fixtures/rqm-legacy` erzeugt `migrate` die Abbildung aus dem Kontext, ein Snapshot-Test hält das Ergebnis fest
- [x] Danach meldet `check` über dem Fixture 0 Fehler, und `status` zeigt fertige Stories als `verified`, angefangene als `unmet`
- [x] `migrate --dry-run` nennt jede Änderung je Datei und schreibt nichts
- [x] Ein zweiter Lauf ändert nichts
- [x] Bei uncommitteten Änderungen endet `migrate` mit Exit 1 und nennt den Grund
- [x] In einem Worktree dieses Repos meldet `check` nach `migrate` 0 Fehler
- [x] `skills/oxolotl/SKILL.md` nennt den Befehl
- [x] `npm run verify` läuft grün

## Addendum

2026-11-24, Review: Contract und Implementierung heißen `src/logic/migration.contract/` (`PlanMigration`, `LegacyProject`, `MigrationError`) und `src/logic/migration.rqm/`, weil ein Contract nach AGENTS.md eine Fähigkeit nennt und das Format nur im Implementierungsordner steht. `docs/components.md` führt die Komponente.
