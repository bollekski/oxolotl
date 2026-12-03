---
type: bug
disposition: ready-for-agent
review: required
built: 0a3ec6f46f8185f754be9df2b9a272b38575a2a7
verified: 0a1069f14d6fafeb8f0c2ba9c921fb50113c33fc review
---
# Nach oxo add kennt oxo ein neues GitHub-Issue einige Sekunden lang nicht

## Problem
Gemessen bei der Abnahme gegen echtes GitHub (Wegwerf-Repo, 2026-12-02): Direkt nach `oxo add` scheitern `--parent` oder `--blocked-by` mit genau diesem Issue für einige Sekunden mit „the work store holds no item with this id“. Nach ein paar Sekunden gelingt derselbe Aufruf. Wer mit `/shape` Epic, Feature und Stories nacheinander anlegt, muss den Aufruf darum wiederholen.

## Vermutete Ursache
`requireParent` und `requireBlockers` in `src/logic/work/add.ts` prüfen gegen die Liste des Work Stores. `src/data/work-store.github` liest sie über `GET /issues?state=all` und erkennt am Stand von `GET /issues?sort=updated&per_page=1` (Revision), ob sein 60-s-Cache in `local.ts` noch gilt. Beide Listen-Endpunkte von GitHub zeigen ein neues Issue erst mit Verzögerung. Dass ein Issue fehlt, beweist dort also nicht, dass es das Issue nicht gibt.

## Acceptance criteria
- [x] Ein `oxo add` mit `--parent` oder `--blocked-by` auf ein Issue, das ein `oxo add` direkt davor angelegt hat, gelingt im ersten Versuch. Ein Test mit gefälschtem Transport bildet die verzögerte Liste nach.
  - evidence: test/cli/github.test.ts: write-delayed-list hides issues from #30 on in the list; separate CLI calls add a feature under a new epic and a story blocked by the new feature on the first attempt. npm run verify passes.
- [x] Ein Id, das es auf GitHub wirklich nicht gibt, lehnt `oxo add` weiter mit der bisherigen Meldung ab.
  - evidence: test/cli/github.test.ts: --parent and --blocked-by with #99 (HTTP 404), --parent with #98 (HTTP 410, deleted) and #97 (HTTP 301, transferred) exit 1 with the existing message; mutant accepting only 404 fails #97 and #98.
