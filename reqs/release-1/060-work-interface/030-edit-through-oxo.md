---
type: story
blocked_by: [release-1/060-work-interface/020-create-through-oxo]
review: required
built: fb45777e0ee6314e1567cbc3fd77b88c8f73711d
verified: 23fd704d610ab34b403138ddcb0ab9a652556262 verifier
---
# Einträge über oxo ändern, verschieben und löschen

## Goal
Agenten ändern Titel, Text und Fakten eines Eintrags oder einer Schuld mit `oxo`, verschieben und löschen sie damit, und der Skill `oxolotl` beschreibt kein Layout des Work Store mehr.

## Context
Changes: `src/data/work-store.contract/index.ts`, `src/data/work-store.markdown/index.ts`, `src/data/work-store.markdown/frontmatter.ts`, `src/logic/work/relocate.ts`, `src/host/cli/main.ts`, `src/host/cli/help.ts`, `skills/oxolotl/SKILL.md`, `skills/shape/SKILL.md`, `docs/cli-json.md`, `test/cli/`, `test/skills/skill.test.ts`.

Der Vertrag kann schon `move`, `remove` und `renameReferences`, die Logik in `src/logic/work/relocate.ts` hält Verweise beim Verschieben stimmig; die CLI bietet beides noch nicht an. `setFact` setzt heute nur `built`, `review` und `done`. Wartet auf 020, weil der Skill erst nach Anlegen und Ändern ohne Layout auskommt.

Passt in eine Session: vorhandene Operationen des Vertrags hinter Befehle legen, `setFact` auf alle gespeicherten Fakten erweitern, einen Skill-Abschnitt streichen.

## Acceptance criteria
- [x] Ein Befehl von `oxo` ersetzt Titel oder Text eines Eintrags oder einer Schuld; die Kriterien im neuen Text gelten danach, Frontmatter bleibt unverändert.
  - evidence: test/cli/edit.test.ts "edit" passes at fb45777; verifier rerun: oxo edit of feature 060 and story 040 in a copy changed only text below the H1, frontmatter byte for byte
- [x] Ein Befehl setzt oder entfernt jeden gespeicherten Fakt außer `built`, `verified` und `changes`, die ihre eigenen Befehle behalten; alle übrigen Bytes der Datei bleiben.
  - evidence: test/cli/edit.test.ts "set and unset" passes at fb45777; verifier rerun: oxo set 050 review required wrote the one line, other bytes kept
- [x] Ein Befehl verschiebt einen Eintrag samt Kindern zu einer neuen ID, und jeder Verweis in `blocked_by`, `pays` und `refs` zeigt danach auf die neue ID.
  - evidence: test/cli/edit.test.ts "move" passes at fb45777; verifier rerun: oxo move 040-contract-without-files to 040-focus-by-id, oxo check --json findings []
- [x] Ein Befehl löscht einen Eintrag samt Kindern; verweist noch etwas auf ihn, nennt die Ausgabe diese Einträge, und `oxo check` meldet sie.
  - evidence: test/cli/edit.test.ts "remove" passes at fb45777: references lists blocked_by, refs and pays still naming the removed id, check reports unknown-blocker, unknown-ref and unknown-debt
- [x] Der Skill `oxolotl` hat keinen Abschnitt zum Layout und nennt für jede Änderung einen Befehl; der Skill `shape` aktualisiert bestehende Einträge mit diesen Befehlen.
  - evidence: skills/oxolotl/SKILL.md has no Layout section and "Changing the work store" names add, edit, set, unset, move, remove; skills/shape/SKILL.md step 4 updates existing items with them
- [x] Ein zweiter Aufruf von `/shape` auf ein bestehendes Feature ändert es und seine Stories nur über `oxo`, und `oxo check --json` meldet danach keinen Befund.
  - evidence: builder ran a second /shape on feature release-1/060-work-interface (commit fb45777 evidence); verifier repeated step 4 of skills/shape/SKILL.md in a git copy of reqs/ and docs/: oxo show, oxo edit 040, oxo move 040 to 040-focus-by-id, oxo add story 050 --blocked-by, oxo set 050 review required, oxo edit feature; git status shows only these oxo changes, oxo check --json findings [] before and after
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify at fb45777 (code of 2e5cd54): tsc and biome clean, 67 files, 870 tests passed
