---
type: bug
review: required
built: bb8739272965d731201bb132cab78446d31fffce
verified: e065b5fd1649ab836a078c6fddf8270282cd6bf8 review
---
# Neue Arbeit am Blocker blockiert begonnene Arbeit sofort wieder

## Observed
Feature A blockiert Feature B. A wird fertig und gibt B frei. Die Arbeit an B läuft an. Dann wird an A ein Bug (oder eine zusätzliche Story) erfasst: B ist sofort wieder blockiert.

## Expected
B ist nach dem Erfassen nicht wieder blockiert. Offen: Gilt das erst, wenn die Arbeit an B angelaufen ist, oder ab der ersten Lieferung von A?

## Reproduction
1. Feature B trägt `blocked_by` auf Feature A.
2. Alle Units von A liefern.
3. Die Arbeit an B beginnen.
4. An A einen Bug oder eine Story anlegen.
5. `oxo status` zeigt B als blockiert.

## Context
`src/logic/work/blocked.ts`: Ein Container gilt nur als delivered, solange jede Unit darunter delivered oder `wontfix` ist. Regel in `docs/domain-model.md`, „Derived dimensions“.

## Acceptance criteria
- [x] Die Reproduktion zeigt das Erwartete.
  - evidence: CLI-Reproduktion im temporären Projekt (Repo-Build): Feature B mit blocked_by auf ein geliefertes A zeigt blocked []; nach oxo add story an A bleibt B bei [], A trägt first_delivered: true. Neu auch nach oxo move einer offenen Unit unter A (test/cli/status.test.ts).
- [x] Ein Regressionstest war vor dem Fix rot.
  - evidence: test/cli/status.test.ts "status after adding work to a delivered blocker" war vor bb87392 rot (erwartet [], erhalten ["blocker"]); die Review-Tests "adding or moving work next to a legacy delivered blocker" waren vor c807c01 rot.
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify auf c807c01 mit Exit 0: Editor-Build, tsc, Biome, 1117 Tests in 89 Dateien bestanden.

## Addendum

Entscheidung: Ab der ersten vollständigen Lieferung von A bleibt B freigegeben, auch wenn dort noch keine Arbeit begonnen hat. Das Container-Faktum `first_delivered` hält die erste Lieferung fest. Beim Hinzufügen weiterer Arbeit kann oxo auch ältere, aktuell vollständig gelieferte Container übernehmen. War vor dem Fix schon zusätzliche offene Arbeit erfasst, ist die frühere Lieferung aus den aktuellen Fakten allein nicht erkennbar.
