---
type: story
refs: [ADR-0008, ADR-0009]
---
# Work Items in Vorabprüfung und Run-Start gleich bewerten

## Goal
Wer einen Run zusammenstellt, sieht für jedes gewählte Work Item, ob und warum es an seiner Position starten kann.

## Context
Changes: `src/logic/pipeline/start.ts`, `src/logic/pipeline/runs.ts`, `src/logic/pipeline.contract/index.ts`, `src/host/plugin-worker/compose.ts`, `test/logic/run-start.test.ts`, `test/plugin-worker/runs.test.ts`.

Design: deliberately without design. Die Vorabprüfung verwendet die bestehende Anzeige der Hindernisse pro Work Item.

`obstaclesOf` im Plugin-Worker und `acceptedItems` beim Start entscheiden beide über die Auswahl. Für Stories und Bugs zählt die Frontier nach den vorangestellten Items. Für ausdrücklich gewählte Todos und Debts gelten die eigenen Regeln für den Run-Start. Der Dialog übergibt der Vorabprüfung die bereits auf das gewählte Maximum gekürzte Liste.

## Acceptance criteria
- [ ] Die Vorabprüfung und der Run-Start beziehen Zulässigkeit und Ablehnungsgrund aus derselben Logik. Die CLI gibt den Grund als Text aus und der Dialog ordnet ihn dem gewählten Item zu.
- [ ] Eine Story oder ein Bug mit einem offenen Blocker ist in beiden Pfaden zulässig, wenn der Blocker zuvor in der Auswahl steht. In umgekehrter Reihenfolge nennen beide Pfade den Blocker.
- [ ] Bei unveränderten Daten stimmen die Entscheidungen beider Pfade auch für eine ausgelieferte Story, ein Item mit sperrender Disposition, ein offenes oder erledigtes Todo, eine offene oder bezahlte Debt sowie eine unbekannte oder doppelte ID überein.
- [ ] Die Vorabprüfung liest die Auswahl ohne Änderungen. Wird ein zuvor zulässiges Item zwischen Vorabprüfung und Start unzulässig, lehnt der Start es anhand der aktuellen Daten vor dem Anlegen eines Runs ab.
- [ ] Ein Eintrag hinter dem gewählten Maximum beeinflusst weder die Vorabprüfung der Auswahl noch den Start.
- [ ] `npm run verify` läuft grün.
