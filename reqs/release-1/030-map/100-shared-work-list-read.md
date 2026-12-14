---
type: story
refs: [ADR-0008, docs/domain-model.md]
blocked_by: [pa, pa/400-delivery]
---
# Work Store für Karte und Liste je Anfrage einmal lesen

## Goal
Eine Antwort für Karte und Liste leitet Status, Todos, Debts und Frontier aus den gemeinsam gelesenen Work-Store-Daten ab.

## Context
Changes: `src/logic/work/index.ts`, `src/logic/work/todos.ts`, `src/logic/work.contract/index.ts`, `src/host/plugin-worker/main.ts`, `test/logic/work.test.ts`, `test/plugin-worker/work.test.ts`.

`readWorkList` ruft heute `status`, `todos`, `debts` und `next` einzeln auf. Dadurch läuft `WorkStore.list()` dreimal. Der Markdown-Adapter liest dabei die Todos bereits mit. Die Ableitungen für die Frontier und für Debts, die eine ausgelieferte Story begleicht, verwenden denselben Arbeitsbaum.

## Acceptance criteria
- [ ] Bei einer Anfrage an `work.list` liest das Work-Modul den Arbeitsbaum einschließlich Todos einmal und die Debts einmal. Ein mitzählender Store-Adapter belegt die Aufrufe.
- [ ] Die Antwort verwendet die gemeinsam gelesenen Daten für Status, offene Todos, offene Debts und Frontier. Ein Test mit einem Store, der bei einem zweiten Lesen andere Daten liefern würde, belegt das.
- [ ] Eine weitere Anfrage liest die dann aktuellen Daten. Tests für `work.list` sichern die bestehenden Antworten für einen lesbaren, fehlenden und unlesbaren Work Store.
- [ ] Aufrufer, die nur die Todos abrufen, können sie weiterhin ohne Lesen des übrigen Arbeitsbaums lesen.
- [ ] `npm run verify` läuft grün.
