---
type: story
blocked_by: [release-1/085-size-scale/010-values]
review: required
built: dafc44906c9fb0cdcfc43faf4943958a44d4fe8d
verified: 7a86d05d2b3bb5c68fadc9e1007217d8c7928dd3 verifier
---
# Läufe halten die Gates ein

## Goal
Ein Lauf plant bei `review: two-axis` ein Review mit zwei Achsen und merged bei `merge: auto` selbst.

## Context
Changes: `src/logic/pipeline/`, `src/logic/pipeline.contract/`, Tests gegen ein Fake von `runner.contract` unter `test/`

Design: bewusst ohne Entwurf, keine Oberfläche.

- Spec: Feature `release-1/085-size-scale`, Abschnitte „Gates“ und „Testentscheidungen“. `merge: auto` ändert die Regel aus `release-1/040-story-run`, nach der jeder Merge beim Nutzer liegt.
- Ist in `skills` ein Skill für `review` zugeordnet (`release-1/080-setup`), ruft das Review ihn.

## Acceptance criteria
- [x] Bei `review: two-axis` plant der Lauf ein Review, das Projektregeln und Spec getrennt prüft, durch eine andere Rolle als den Builder; bei `verify` nur den Verify-Schritt
  - evidence: test/logic/run-gates.test.ts: two-axis plant review-verify (Rolle verifier, Brief mit Achsen Project rules und Spec, skills.review) vor verify; Pipeline-Override review: verify plant nur build und verify. validate.ts verbietet die Builder-Rolle im Verify-Step, der Review-Step erbt diese Rolle. run-advance.test.ts wiederholt das Review nach einem Fix.
- [x] Bei `merge: auto` merged der Lauf seinen Branch, sobald die Gates erfüllt sind; bei `human` wartet er wie heute
  - evidence: auto-merge.ts merged nach abgeschlossenen Tasks und committeten verified-Urteilen; run-gates.test.ts belegt auto vs. human, ausgelassenes Verify, gescheitertes Review, Gate aus dem Start-Checkout und uncommitted Urteile. test/cli/run-through.test.ts belegt den Git-Merge.
- [x] Beide Fälle sind gegen ein Fake von `runner.contract` getestet
  - evidence: test/logic/run-gates.test.ts nutzt den Fake-Runner aus test/logic/run-project.ts (Runner aus runner.contract) für Review-Plan und Merge-Entscheidung.
- [x] `npm run verify` läuft grün
  - evidence: VITEST_MAX_WORKERS=2 npm run verify am 2026-12-01: tsc und biome grün, 73 Testdateien, 913 Tests bestanden.
