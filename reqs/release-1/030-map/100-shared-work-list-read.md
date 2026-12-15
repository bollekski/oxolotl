---
type: story
refs: [ADR-0008, docs/domain-model.md]
review: required
built: 2f13b1cd26692a24968c06df3d3137e42c329728
verified: 78d085c7a9cf9dc309f22c83bd8491871db63e00 review
---
# Work Store für Karte und Liste je Anfrage einmal lesen

## Goal
Eine Antwort für Karte und Liste leitet Status, Todos, Debts und Frontier aus den gemeinsam gelesenen Work-Store-Daten ab.

## Context
Changes: `src/logic/work/index.ts`, `src/logic/work/todos.ts`, `src/logic/work.contract/index.ts`, `src/host/plugin-worker/main.ts`, `test/logic/work.test.ts`, `test/plugin-worker/work.test.ts`.

`readWorkList` ruft heute `status`, `todos`, `debts` und `next` einzeln auf. Dadurch läuft `WorkStore.list()` dreimal. Der Markdown-Adapter liest dabei die Todos bereits mit. Die Ableitungen für die Frontier und für Debts, die eine ausgelieferte Story begleicht, verwenden denselben Arbeitsbaum.

## Acceptance criteria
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
