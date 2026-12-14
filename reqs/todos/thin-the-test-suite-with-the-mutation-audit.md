---
type: todo
source: 6be5dc7
created: 2026-12-02 22:22
blocked_by: [pa, pa/400-delivery]
---
# Thin the test suite with the mutation audit

Run npm run audit:tests per module overnight (full src is 27409 mutants, about 40 h); pass --mutate per folder
Judge a test redundant only from a run whose mutants include the code it targets: a slice run lists tests of other modules falsely
Delete or merge the listed tests per .claude rule clean-code (Tests), keep npm run verify green
Pilot on src/logic/work/delivery.ts and blocked.ts: 103 killed mutants, 184 killing tests, only 4 with a kill of their own
