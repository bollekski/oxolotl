---
type: story
blocked_by: [release-1/020-work-core/050-built-verified, release-1/020-work-core/060-todos-and-debts]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Skill oxolotl für Agenten

## Goal
Ein Agent, der den Skill `oxolotl` lädt, legt Work Items im Format von oxolotl an, nutzt die CLI und verifiziert eine Story nach dem Protokoll des Verifiers.

## Context
Changes: `skills/oxolotl/SKILL.md`, `test/skills/skill.test.ts`, `package.json`

- Entscheidung des Nutzers (2026-11-23): Release 1 liefert genau einen Skill `oxolotl`.
  ADR-0001 verlangt, dass das Paket die Skills trägt, mit denen es getestet wurde; die
  Veröffentlichung prüft das in `release-1/050-publish/030-npm-publish`. Grund für einen statt
  mehrerer: ein kleiner Katalog (`docs/related-projects.md`, „Lesson“ bei codeably).
- Inhalt: das Layout des Work Store und die gespeicherten Fakten aus `docs/domain-model.md`
  („Work items“, „Debt“), die Befehle `status`, `next`, `check`, `built`, `verified` mit
  `--json`, und das Protokoll aus „Only the verifier ticks“ (Häkchen, Zeilen `evidence`,
  `unmet`, `n/a`, `overruled`; nie der Builder).
- Englisch (`north-star.md`, Principles). Den Befehlsnamen nimmt der Skill aus `cliName`; er
  kann das Model nicht importieren, deshalb vergleicht ein Test (wie in
  `release-1/010-scaffold/030-name-tests`).
- Agent-neutral: Aufruf eines Skills je Agent steht in `docs/orca-facts.md`, „Launching
  agents“. Der Skill nennt keinen Agenten.

## Acceptance criteria
- [x] `skills/oxolotl/SKILL.md` beschreibt Layout, gespeicherte Fakten, die fünf Befehle mit `--json` und das Protokoll des Verifiers
- [x] Ein Test schlägt fehl, wenn der Skill einen Befehl nennt, den `oxo --help` nicht kennt
- [x] Ein Test schlägt fehl, wenn der Skill einen anderen Produktnamen als `cliName` nennt
- [x] `package.json` nimmt `skills/` ins Paket auf
- [x] `npm run verify` läuft grün
