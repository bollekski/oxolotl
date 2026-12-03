---
type: bug
skill: mattpocock-skills:tdd
built: 83b71bccab76b733134a1ab03d79721b780470b2
---
# Fix-Runde dreht sich ohne Änderung im Kreis

## Observed
Der Verifier meldete bei Story `release-1/050-publish/008-runs-call-plugin-cli`: „Seit dem Urteil bei 5819f60 wurde der Build zweimal neu eingetragen (81b312d, 18bc84d), ohne dass sich Code geändert hat. So dreht sich die Story im Kreis.“ Das offene Kriterium 3 kann nur ein Live-Lauf belegen, den ein Agent nicht machen darf. Trotzdem startete `run advance` zwei Fix-Runden. Jede trug den Build ohne Code-Änderung neu ein, jeder Verifier urteilte wieder `changes`. Am Ende musste der Nutzer zwischen den Antworten wählen, die der Verifier anbot: einem Live-Lauf oder einer `overruled`-Zeile.

## Expected
Eine Fix-Runde, die keinen Code ändert, führt nicht zu einer weiteren Fix-Runde. Kann der Builder ein Kriterium nicht erfüllen, legt der Run das Kriterium dem Nutzer als Frage vor: Er macht den Beleg selbst, schreibt eine `overruled`-Zeile oder schiebt das Item auf.

## Reproduction
1. Eine Story mit einem Kriterium, das nur ein Mensch belegen kann, läuft in einem Run mit Review.
2. Der Verifier urteilt `changes`, das Kriterium bleibt offen.
3. `oxo run advance <id>` antwortet `fix_round`. Der Fix-Worker ändert keinen Code und trägt den Build neu ein.
4. Der Verifier urteilt wieder `changes`, und `run advance` startet die nächste Fix-Runde, bis `limit_reached`.

## Out of scope
Fix-Runden, die Code ändern, laufen wie gewollt.

## Context
Anlass: Run `run_e738c0c3fd43`, Befunde in `.oxolotl/runs/release-1/050-publish/008-runs-call-plugin-cli.md`, Kriterium 3 mit seiner `unmet:`-Zeile in `reqs/release-1/050-publish/008-runs-call-plugin-cli.md`.

Verdacht: `src/logic/pipeline/advance.ts` plant eine neue Fix-Runde, solange das Limit nicht erreicht ist. Es prüft nicht, ob die letzte Runde einen Code-Commit gebracht hat. `src/logic/pipeline/defer.ts` erlaubt das Aufschieben erst am Limit.

Changes: `src/logic/pipeline/advance.ts`, `src/logic/pipeline/coordinator-brief.ts`, `docs/cli-json.md`.

Nachtrag nach dem Build: Ob eine Runde Code geändert hat, liest `run advance` aus dem Vergleich des Builds der Runde mit dem `built`, das das Item an diesem Commit trug. Dafür kamen `RunCheckouts.fileAt` und `changedFiles`, `WorkStore.builtAt` und `Work.builtAt` hinzu, und `run defer` nimmt auch `no_progress` an. Ein Store ohne Historie in den Commits des Projekts und ein Item ohne früheren Build bekommen weiter die nächste Fix-Runde: Dort kann `run advance` nicht erkennen, ob sich Code geändert hat.

## Acceptance criteria
- [x] Die Reproduktion zeigt das Erwartete: Nach einer Fix-Runde ohne Code-Änderung startet `run advance` keine weitere Fix-Runde, sondern legt dem Nutzer das offene Kriterium als Frage vor.
  - evidence: test/logic/run-advance-progress.test.ts: after fix-1 without code change run advance answers no_progress with round 1 and the open criterion, adds no task; run defer accepts that state; coordinator brief asks prove/overrule/defer (test/logic/run-start.test.ts)
- [x] Ein Regressionstest für `run advance` war vor dem Fix rot.
  - evidence: Before the fix the test 'adds no fix round when the round changed no code' failed: expected outcome no_progress, got fix_round; the defer test failed with 'went through 1 of 2 fix rounds, so it is not at its limit'
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify: tsc, biome and vitest green, 89 files, 1106 tests passed
