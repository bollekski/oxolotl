---
type: story
refs: [ADR-0008, docs/domain-model.md]
review: required
built: 2f13b1cd26692a24968c06df3d3137e42c329728
---
# Work Store für Karte und Liste je Anfrage einmal lesen

## Goal
Eine Antwort für Karte und Liste leitet Status, Todos, Debts und Frontier aus den gemeinsam gelesenen Work-Store-Daten ab.

## Context
Changes: `src/logic/work/index.ts`, `src/logic/work/todos.ts`, `src/logic/work.contract/index.ts`, `src/host/plugin-worker/main.ts`, `test/logic/work.test.ts`, `test/plugin-worker/work.test.ts`.

`readWorkList` ruft heute `status`, `todos`, `debts` und `next` einzeln auf. Dadurch läuft `WorkStore.list()` dreimal. Der Markdown-Adapter liest dabei die Todos bereits mit. Die Ableitungen für die Frontier und für Debts, die eine ausgelieferte Story begleicht, verwenden denselben Arbeitsbaum.

## Acceptance criteria
- [x] Bei einer Anfrage an `work.list` liest das Work-Modul den Arbeitsbaum einschließlich Todos einmal und die Debts einmal. Ein mitzählender Store-Adapter belegt die Aufrufe.
  - evidence: test/logic/work.test.ts zählt je Liste einen list- und debts-Aufruf und keinen separaten todos-Aufruf.
- [x] Die Antwort verwendet die gemeinsam gelesenen Daten für Status, offene Todos, offene Debts und Frontier. Ein Test mit einem Store, der bei einem zweiten Lesen andere Daten liefern würde, belegt das.
  - evidence: test/logic/work.test.ts prüft Status, offene Todos, Schuldentilgung und Frontier mit wechselnden Store-Daten.
- [x] Eine weitere Anfrage liest die dann aktuellen Daten. Tests für `work.list` sichern die bestehenden Antworten für einen lesbaren, fehlenden und unlesbaren Work Store.
  - evidence: test/plugin-worker/work.test.ts prüft zwei Anfragen am selben Worker sowie lesbaren, fehlenden und unlesbaren Store.
- [x] Aufrufer, die nur die Todos abrufen, können sie weiterhin ohne Lesen des übrigen Arbeitsbaums lesen.
  - evidence: test/logic/work.test.ts prüft, dass todos() auch erledigte Todos ohne list() oder debts() liest.
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify erfolgreich, 1786 Tests in 140 Dateien bestanden.
