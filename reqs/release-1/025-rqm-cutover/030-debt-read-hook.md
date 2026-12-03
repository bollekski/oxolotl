---
type: story
blocked_by: [release-1/020-work-core/060-todos-and-debts, release-1/020-work-core/090-agent-skill]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Ein Agent bekommt beim Lesen einer Datei ihre Schulden

## Goal
Liest ein Agent eine Datei, bekommt er die offenen Schulden mit `trigger: read`, deren `paths` auf die Datei passen, als Kontext. `oxo debts --path` kennt keinen Agenten; der erste Adapter ist der Read-Hook für Claude Code.

## Context
Changes: `src/logic/work.contract/index.ts`, `src/logic/work/debts.ts`, `src/host/cli/main.ts`, `src/host/cli/debts.ts`, `src/host/read-hooks/claude-code.ts`, `docs/cli-json.md`, `skills/oxolotl/SKILL.md`, `test/cli/debts.test.ts`, `test/read-hooks/claude-code.test.ts`

Neu sind `debts.ts` in Logic und CLI und `src/host/read-hooks/`.

- `docs/domain-model.md`, „Debt“: `trigger`, `paths` (Globs), `state`. `docs/components.md`, „Agent adapter“: Claude Code auf `Read`. `docs/components.md`: „read hooks“ sind Host, ein dünnes Skript je Agent, das die CLI fragt.
- Ersetzt den Link `.claude/rules/debt` von `rqm` (Spec, eigene Entscheidung). Codex und agy bleiben im Feature `debt-triggers`.
- Der Hook liest die PostToolUse- oder PreToolUse-Eingabe von Claude Code auf stdin (`tool_input.file_path`) und gibt den Kontext als `additionalContext` aus; welches Ereignis, prüft die umsetzende Session an der Doku von Claude Code.
- Nur Schulden mit `state: open` und `trigger`, das `read` enthält.
- Den Skill legt `release-1/020-work-core/090-agent-skill` an; sein Test prüft, dass jeder genannte Befehl in `oxo --help` steht.

## Acceptance criteria
- [x] `oxo debts --path <datei> --json` nennt jede offene Schuld mit `read`, deren `paths` passt, mit Titel, `size` und Body
- [x] Eine Schuld mit `state: paid` oder ohne `read` erscheint nicht
- [x] Der Hook gibt bei einer betroffenen Datei die Schulden als Kontext für Claude Code aus und bei einer anderen nichts
- [x] Ein Fehler der CLI hält das Lesen nicht auf; der Hook endet dann mit Exit 0 ohne Kontext
- [x] `skills/oxolotl/SKILL.md` nennt den Befehl und den Eintrag für `.claude/settings.json`, der den Hook einschaltet
- [x] `npm run verify` läuft grün

## Addendum

2026-11-24, Umsetzung: Der Hook läuft auf `PostToolUse` mit Matcher `Read`. Laut Doku von Claude Code nehmen PreToolUse und PostToolUse `hookSpecificOutput.additionalContext`; PostToolUse feuert nur nach einem erfolgreichen Read, so kommt der Kontext mit dem Dateiinhalt. Damit `.claude/settings.json` den Hook ohne Installationspfad aufruft, liefert das Paket ein zweites Binary `oxo-read-hook-claude-code`; `product.model` leitet den Namen mit `readHookBinOf(agent)` ab, und `test/architecture/name.test.ts` verlangt je Datei unter `src/host/read-hooks/` ein Binary in `package.json`.
