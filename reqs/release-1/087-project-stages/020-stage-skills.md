---
type: story
blocked_by: [release-1/087-project-stages/010-stages-core, release-1/080-setup/020-skillsets, release-1/085-size-scale/010-values]
review: required
built: 2dd42618fcc800ab0020e08b9efe86a0108fe5f0
verified: d2153175187efe701a74d48dc46cf7dce2dbb1a0 review
---
# # Skills für die Stufen und für neue Pipelines

## Goal
Für jede Stufe gibt es einen Skill, der den Nutzer interviewt und nach dessen Okay den Record der Stufe schreibt; `create-pipeline` legt mit dem Nutzer eine Pipeline an.

## Context
Changes: `skills/stage-brief/`, `skills/stage-sizing/`, `skills/stage-factory/`, `skills/stage-architecture/`, `skills/stage-stack/`, `skills/stage-principles/`, `skills/create-pipeline/`, `src/logic/skillset.bundled/` (Zuordnung `stage-<n>`), `src/logic/skillset.matt-pocock/` (`stage-1: grill-with-docs`), `test/skills/`

- `create-pipeline`: Addendum vom 2026-12-01 im Feature; Format der Schritte und Pipelines in `docs/components.md` und `.oxolotl/steps/`.

Design: bewusst ohne Entwurf, keine Oberfläche.

- Spec: Feature `release-1/087-project-stages`, Records je Stufe aus Story `010`. Skills sind englisch.
- `stage-sizing` folgt `docs/size-scale.md` (Feature `release-1/085-size-scale`).

## Acceptance criteria
- [x] Jeder der sechs Skills interviewt den Nutzer, schreibt den Record seiner Stufe erst nach dessen Okay und nennt am Ende die nächste offene Stufe
  - evidence: Review: alle sechs skills/stage-*/SKILL.md interviewen, zeigen den Vorschlag, warten auf ausdrückliche Freigabe vor dem Schreiben und melden danach die offene Stufe aus oxo next --json.
- [x] `stage-sizing` setzt `size` und `risk` nach den Ankern in `docs/size-scale.md`
  - evidence: Review: skills/stage-sizing/SKILL.md vergleicht mit den Ankern und Kippfragen, urteilt Risiko getrennt nach den Faktoren aus docs/size-scale.md; init legt die Datei als size-scale.md neben den Skill.
- [x] `create-pipeline` legt mit dem Nutzer Schritte, Reihenfolge, Abhängigkeiten, Fix-Schritt und je Schritt Agent, Modell und Effort fest, schreibt nach dessen Okay die Schritte unter `.oxolotl/steps/` und die Pipeline unter `.oxolotl/pipelines/` und endet erst, wenn `oxo check` sauber ist
  - evidence: Review: skills/create-pipeline/SKILL.md vereinbart Schritte, Reihenfolge, deps, Fix-Schritt und agent/model/effort je Schritt, schreibt nach Freigabe .oxolotl/steps/ und .oxolotl/pipelines/ und endet erst bei oxo check --json mit Exit 0 und leeren findings; Formate passen zu docs/components.md.
- [x] Die Standard-Zuordnung von `oxolotl` nennt die sechs Skills, die von `matt-pocock` ersetzt Stufe 1 durch `grill-with-docs`
  - evidence: Review: stageSkills in src/logic/skillset.contract nennt die sechs Skills, skillset.matt-pocock ersetzt nur stage-1 durch grill-with-docs; test/cli/init.test.ts und test/cli/skillsets.test.ts prüfen beides.
- [x] Ein Test prüft, dass die sieben Skills nach `oxo init` im Projekt liegen
  - evidence: Review: test/cli/init.test.ts 'installs the stage and pipeline skills with the sizing reference' vergleicht nach oxo init jede SKILL.md der sieben Skills mit der Quelle.
- [x] `npm run verify` läuft grün
  - evidence: npm run verify grün am 2026-12-01: Typecheck, Biome, 1018 Tests in 78 Dateien.
