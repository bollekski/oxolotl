---
type: story
blocked_by: [release-1/040-story-run/040-coordinator-launch, release-1/040-story-run/050-run-advance, release-1/040-story-run/060-run-defer]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Echter Lauf in Orca

## Goal
Ein echter Lauf in Orca bringt eine Story bis `verified`, und ein Lauf mit unerfüllbarem Kriterium endet am Limit mit Endbericht.

## Context
Changes: `docs/orca-facts.md`, `test/e2e/README.md`

- Beide Läufe gehen über `oxo run start` in einem Wegwerf-Projekt mit `oxolotl.yaml` und
  je einer kleinen Story; das Projekt liegt außerhalb dieses Repos.
- Was dabei Neues über Orca auffällt, kommt mit Version und Datum nach `docs/orca-facts.md`.
- `test/e2e/README.md` beschreibt, wie man beide Läufe wiederholt.

## Acceptance criteria
- [x] Ein Lauf mit erfüllbarer Story endet ohne Eingriff mit delivery `verified` im Lauf-Branch
- [x] Builder und Verifier liefen in getrennten Sessions, `verified` nennt den Verifier
- [x] Ein Lauf mit unerfüllbarem Kriterium fragt am Limit nach Stopp oder Vertagen, und Vertagen schreibt den Endbericht
- [x] Der Nutzer hat beide Läufe in Orca verfolgt und abgenommen
- [x] `npm run verify` läuft grün
