---
type: story
review: required
built: b392b1600063a0f1839e1a4c65699945b0eb60bc
verified: c01f58612fd852e9e4aed970e8de49c0814580dd verifier
---
# Builder und Verifier arbeiten über oxo

## Goal
Ein Lauf baut und verifiziert eine Story, ohne dass Brief oder Agent die Datei des Eintrags kennen: Der Agent liest den Eintrag mit `oxo` und hakt Kriterien mit `oxo` ab.

## Context
Changes: `src/data/work-store.contract/index.ts`, `src/data/work-store.markdown/index.ts`, `src/data/work-store.markdown/item.ts`, `src/host/cli/main.ts`, `src/host/cli/help.ts`, `src/logic/pipeline/plan.ts`, `skills/oxolotl/SKILL.md`, `docs/cli-json.md`, `test/cli/`, `test/logic/`, `test/skills/skill.test.ts`.

Heute schreibt der Brief aus `src/logic/pipeline/plan.ts` dem Builder „In ${item.file}, tick each criterion you met“ und dem Verifier, Prüfzeilen unter die Kriterien in `item.file` zu schreiben und die Datei zu committen. `built`, `verified` und `changes` setzen Builder und Verifier schon über `oxo`. Der Abschnitt „Building and verifying“ im Skill `oxolotl` beschreibt das Format der Prüfzeilen (`evidence`, `unmet`, `n/a`, `overruled`); es bleibt im lokalen Backend unverändert.

Passt in eine Session: zwei neue Befehle, eine Lese- und eine Schreiboperation im Vertrag, die Texte der Briefs und ein Abschnitt des Skills; das Dateiformat steht schon.

## Acceptance criteria
- [x] Für eine Story mit Kriterien und Prüfzeilen gibt `oxo show <id> --json` Titel, Text, jedes Kriterium mit Zustand und Prüfzeile sowie alle gespeicherten Fakten aus; `docs/cli-json.md` beschreibt die Ausgabe.
  - evidence: test/cli/show.test.ts story --json with snapshot show.story.json passes; docs/cli-json.md section "show" describes every field
- [x] `oxo show` liefert auch eine Schuld; für eine unbekannte ID endet es mit Exit 1 und nennt die ID und `oxo status` als nächsten Schritt.
  - evidence: test/cli/show.test.ts debt and unknown-id cases pass; manual oxo show nope exits 1 naming the id and oxo status
- [x] Ein Befehl von `oxo` hakt ein Kriterium ab oder öffnet es und schreibt darunter genau eine Prüfzeile `evidence`, `unmet` oder `n/a`; eine vorhandene Prüfzeile dieser Art ersetzt er. Alle übrigen Bytes der Datei bleiben.
  - evidence: oxo criterion (src/logic/work/criterion.ts, work-store.markdown/criterion.ts); test/cli/criterion.test.ts covers tick, open, n/a, replacement, one line left, CRLF and other bytes kept
- [x] Trägt das Kriterium eine `overruled`-Zeile, ändert der Befehl nichts, endet mit Exit 1 und sagt das.
  - evidence: test/cli/criterion.test.ts overruled case passes: file unchanged, exit 1, message says a human set the verdict
- [x] Die Briefs für build, fix und verify nennen die ID des Eintrags und die `oxo`-Befehle zum Lesen und Abhaken, keinen Pfad zur Datei des Eintrags. Ein Test über die erzeugten Briefs belegt das.
  - evidence: src/logic/pipeline/plan.ts readLine/criterion name id, oxo show and oxo criterion, File: line dropped; test/logic/run-start.test.ts and run-advance.test.ts pass
- [x] Der Abschnitt „Building and verifying“ im Skill `oxolotl` beschreibt Abhaken und Prüfzeilen über die neuen Befehle.
  - evidence: skills/oxolotl/SKILL.md "Building and verifying" uses oxo show and oxo criterion --evidence/--na/--unmet; test/skills/skill.test.ts passes
- [x] Ein Lauf im lokalen Work Store bringt eine Story mit Review bis `verified`, und ihre Datei trägt danach die abgehakten Kriterien mit Prüfzeilen.
  - evidence: test/cli/run-through.test.ts runs run start, the briefs' oxo commands, built, verified, run advance to done; file carries ticked criteria with evidence lines
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify at 4b3e495: typecheck and biome clean, 65 test files, 813 tests passed
