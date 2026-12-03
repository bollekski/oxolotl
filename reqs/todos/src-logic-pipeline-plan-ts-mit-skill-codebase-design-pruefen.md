---
type: todo
source: 3f53221
created: 2026-11-30 21:13
due: 2026-11-30
built: 6d5b7ff1442a28ad19943c7bf7e4f9e2e89b9e05
done: 2026-11-30 21:39
---
# src/logic/pipeline/plan.ts mit Skill codebase-design prüfen

Anlass: Ein Builder hat beim Bug `release-1/030-map/bugs/guest-stars-look-odd` ohne Änderung einen Build erfasst. Der Brief aus `buildFinish()` schreibt das Erfassen bei unvollständiger Arbeit vor und kennt keine Rückfrage.

Bevor der Bug `release-1/040-story-run/bugs/build-without-clarification` die Briefs ändert, prüf den Schnitt von `plan.ts`: wo Briefs entstehen, was Build und Verify teilen, wo eine Rückfrage hineinpasst. Ergebnis sind Befunde oder neue Stories; der Bug wartet darauf.
