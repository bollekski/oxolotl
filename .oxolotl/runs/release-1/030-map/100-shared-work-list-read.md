# Run report of release-1/030-map/100-shared-work-list-read

<!-- end-report:start -->
## End report

Work Store für Karte und Liste je Anfrage einmal lesen

- Run: run_8ef9a31f62bd
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Bei einer Anfrage an `work.list` liest das Work-Modul den Arbeitsbaum einschließlich Todos einmal und die Debts einmal. Ein mitzählender Store-Adapter belegt die Aufrufe.
  - evidence: `test/logic/work.test.ts` "derives every part from one read of the tree and debts per request": list und debts je einmal, todos nie aufgerufen; `readWorkList` ruft nur `work.list()` einmal auf.
- [x] Die Antwort verwendet die gemeinsam gelesenen Daten für Status, offene Todos, offene Debts und Frontier. Ein Test mit einem Store, der bei einem zweiten Lesen andere Daten liefern würde, belegt das.
  - evidence: `test/logic/work.test.ts`, derselbe Test: Der Store liefert beim zweiten Lesen andere Daten; Status, offene Todos, offene Debts und Frontier stammen aus dem ersten Lesen.
- [x] Eine weitere Anfrage liest die dann aktuellen Daten. Tests für `work.list` sichern die bestehenden Antworten für einen lesbaren, fehlenden und unlesbaren Work Store.
  - evidence: `test/plugin-worker/work.test.ts` "reads changes between requests on the same worker", "is empty without a work store, naming its folder", "names the file and the cause when the work store cannot be read" und die Tests am Projekt `basic`.
- [x] Aufrufer, die nur die Todos abrufen, können sie weiterhin ohne Lesen des übrigen Arbeitsbaums lesen.
  - evidence: `test/logic/work.test.ts` "reads todos alone without loading the tree or debts"; `todos()` liest nur `store.todos()`.
- [x] `npm run verify` läuft grün.
  - evidence: `npm run verify` im Review grün: 140 Testdateien, 1786 Tests.

### Changed tests

- test/logic/work.test.ts: changed, 1 lines removed, 57 added
- test/plugin-worker/work.test.ts: changed, 0 lines removed, 26 added

### Tasks

- task_cd31a831e050 release-1/030-map/100-shared-work-list-read build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 44910 tokens | Output: 5770 tokens | Cache: 1946378 tokens | Cost: not available (agent did not report costs) | Duration: 640697 ms | User messages: 6
- task_b316184b4f1f release-1/030-map/100-shared-work-list-read review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 14 tokens | Output: 4083 tokens | Cache: 376370 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 125804 ms | User messages: 0
<!-- end-report:end -->
