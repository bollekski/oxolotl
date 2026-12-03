---
type: story
blocked_by: [release-1/020-work-core/060-todos-and-debts, release-1/020-work-core/070-work-root, release-1/020-work-core/090-agent-skill]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Todos über die CLI anlegen, erledigen und listen

## Goal
Ein Agent legt mit `oxo todo add` ein Todo an, erledigt es mit `todo done` und listet offene Todos eines Projekts oder aller Projekte unter einem Ordner mit `todo list`.

## Context
Changes: `src/logic/work.contract/index.ts`, `src/logic/work/index.ts`, `src/data/work-store.contract/index.ts`, `src/data/work-store.markdown/index.ts`, `src/host/cli/main.ts`, `src/host/cli/todo.ts`, `docs/cli-json.md`, `skills/oxolotl/SKILL.md`, `test/cli/todo.test.ts`

Neu ist `src/host/cli/todo.ts`; die übrigen Dateien legt `020-work-core` an.

- Signatur wie `rqm` (Spec, eigene Entscheidung): `todo add -s <source> [--due JJJJ-MM-TT] [--when <ereignis>]`, erste stdin-Zeile ist der Titel, weitere Zeilen der Body. `--when` ohne `--due` setzt `due` auf heute plus 182 Tage. `todo done <id>` setzt `done:` auf jetzt. `todo list [--all] [--root <dir>]`: offene Todos, fällige markiert; `--root` listet jedes Projekt unter `<dir>` mit Work Store.
- Felder und Ort eines Todos: `docs/domain-model.md`, „Work items“; Slug aus dem Titel, Ordner `todos/` im Work Store, angelegt, wenn er fehlt.
- `created` und `done` in lokaler Zeit `JJJJ-MM-TT HH:MM`.
- Den Skill legt `release-1/020-work-core/090-agent-skill` an; sein Test prüft, dass jeder genannte Befehl in `oxo --help` steht.

## Acceptance criteria
- [x] `todo add -s <source>` legt `todos/<slug>.md` mit Titel, `source` und `created` an, auch wenn `todos/` fehlt
- [x] `--due` und `--when` landen im Frontmatter; `--when` ohne `--due` setzt `due` auf heute plus 182 Tage
- [x] `todo done <id>` setzt `done`, danach fehlt das Todo in `next`; eine unbekannte ID endet mit Exit 1
- [x] `todo list` zeigt offene Todos, fällige markiert; `--all` zeigt auch erledigte
- [x] `todo list --root <dir>` zeigt die offenen Todos jedes Projekts unter `<dir>` mit Projektname
- [x] Alle drei antworten mit `--json` nach `docs/cli-json.md`
- [x] `skills/oxolotl/SKILL.md` nennt die drei Befehle
- [x] `npm run verify` läuft grün
