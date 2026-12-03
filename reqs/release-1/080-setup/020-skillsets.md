---
type: story
blocked_by: [release-1/080-setup/010-init]
review: required
built: 46ddb0d1426cb35219f0426ae33c9ff798a3b475
verified: 114e6d8637e8d4bcec278a5d3ac0fb483db91b7b verifier
---
# Skillsets und Skills an Work Items

## Goal
Ein Projekt wählt ein Skillset, `oxo init` legt dessen Projektdateien und Zuordnung an, und jedes Work Item nennt den Skill, mit dem es gebaut, geprüft oder geshapet wird.

## Context
Changes: `src/logic/skillset.contract/`, `src/logic/skillset.oxolotl/`, `src/logic/skillset.matt-pocock/`, `src/host/cli/`, `src/data/work-store.*`, `src/data/project-settings.*`, `src/logic/pipeline/` (Briefs), `skills/oxolotl/SKILL.md`, `docs/components.md`, `docs/domain-model.md`, `test/architecture/brands.ts`, Tests unter `test/`

Design: bewusst ohne Entwurf, keine Oberfläche.

- Spec: Feature `release-1/080-setup`, Abschnitt „Anforderungen“ (Skillset, Matt Pocock, Zuordnung, Fakt `skill`, Lauf).
- Ein Skill im Brief steht in der Syntax des Agenten; `runner.orca` setzt sie schon um (`inSkillSyntax`).
- Bestand: Einige Items tragen schon `skill:` im Frontmatter (etwa `release-1/050-publish/030-npm-publish`); der neue Fakt übernimmt diesen Schlüssel.
- Vorschlag: Die Schicht des Skillset-Vertrags wählt der Builder nach `.claude/skills/cocos`; `logic` oben ist eine Annahme.

## Acceptance criteria
- [x] `oxo init --skillset matt-pocock` schreibt `docs/agents/issue-tracker.md` (Arbeit nur über `oxo`), `docs/agents/domain.md` und den Block `## Agent skills` in `CLAUDE.md` oder `AGENTS.md`, trägt die Standard-Zuordnung in `skills` ein und nennt den Installationsbefehl, wenn das Skillset fehlt
  - evidence: test/cli/skillsets.test.ts prüft Projektdateien, Block in den Agentenanweisungen, Standard-Zuordnung und Installationsbefehle je Agent, auch für Aliase; Erkennung installierter Skills und Plugins über runner.contract agentSkills.
- [x] `oxo init --map story=tdd` setzt einen Eintrag von `skills` und lässt die übrigen stehen
  - evidence: test/cli/skillsets.test.ts: --map story=build ersetzt den Story-Eintrag und lässt verify stehen.
- [x] `oxo add story <name> --skill implement` und `oxo set <id> skill <name>` speichern den Fakt; `oxo show --json` und `oxo next --json` nennen den wirksamen Skill mit Herkunft `item` oder `map`
  - evidence: test/cli/skillsets.test.ts prüft add --skill, set skill und den wirksamen Skill mit Herkunft item oder map in show --json und next --json.
- [x] Ein Lauf einer Story mit wirksamem Skill gibt dem Builder einen Brief, der diesen Skill in der Syntax des Agenten aufruft; Verify ruft den Skill von `verify`; ohne Skill bleibt der Brief wie heute
  - evidence: test/cli/run-start.test.ts prüft Builder- und Verify-Brief in der Skill-Syntax ihres Agenten und den unveränderten Brief ohne Skill.
- [x] Ein Vertragstest läuft für jeden Skillset-Adapter, und `docs/components.md` nennt Vertrag und beide Adapter
  - evidence: test/logic/skillset.contract.test.ts prüft beide Adapter mit denselben Regeln ohne Adapter-Verzweigung; docs/components.md nennt skillset.contract, skillset.bundled und skillset.matt-pocock.
- [x] `npm run verify` läuft grün
  - evidence: npm run verify grün bei 50a5cd8: tsc, biome (365 Dateien), vitest 943 Tests in 76 Dateien.
