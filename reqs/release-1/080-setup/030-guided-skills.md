---
type: story
blocked_by: [release-1/080-setup/020-skillsets]
review: required
built: 6db4a45a063d18d350d97cf34a9c13dd9590a109
verified: 3c23da558e2a4a644fd46e621fb51f6ad9e540e0 verifier
---
# Geführte Skills: setup, map-skills und override

## Goal
Ein Nutzer richtet sein Projekt im Gespräch mit seinem Agenten über `/setup` ein, lässt die Zuordnung der Skills über `/map-skills` bauen und kann mit `/override` am Prozess vorbei arbeiten.

## Context
Changes: `skills/setup/SKILL.md`, `skills/map-skills/SKILL.md`, `skills/override/SKILL.md`, `test/skills/`

Design: bewusst ohne Entwurf, keine Oberfläche.

- Spec: Feature `release-1/080-setup`, Abschnitt „Anforderungen“, Skills von oxolotl. Skills sind englisch.
- `oxo init` installiert sie wie die übrigen Skills von oxolotl (Story `010`).

## Acceptance criteria
- [x] `setup` fragt nacheinander Backend, Skillset und Stufen je mit Empfehlung, prüft Agent-CLI und bei GitHub die Anmeldung, installiert ein Skillset erst nach Zustimmung, ruft `map-skills` und endet mit `oxo init` und den gewählten Flags
  - evidence: skills/setup/SKILL.md (2f8c464): drei Einzelfragen mit Empfehlung, Prüfung der Agent-CLIs, oxo init prüft GitHub-Anmeldung, Installationsbefehle erst nach Zustimmung, dann map-skills mit abschließendem oxo init samt gewählten Flags.
- [x] `map-skills` liest die Skills des installierten Skillsets, schlägt je Zweck einen vor und schreibt erst nach Bestätigung über `oxo init --map`
  - evidence: skills/map-skills/SKILL.md: liest SKILL.md des gewählten Skillsets, schlägt je Zweck einen Skill vor, schreibt erst nach Bestätigung per oxo init --map.
- [x] `override` erledigt einen Auftrag ohne Work Item, Lauf und Stufenprüfung, lässt die Gates aus `verify` laufen und committet mit dem Präfix `override:`
  - evidence: skills/override/SKILL.md: Arbeit ohne Work Item, Lauf und Stufenprüfung, alle verify-Befehle aus oxolotl.json vor dem Commit, Präfix override:.
- [x] Ein Test prüft, dass die drei Skills nach `oxo init` im Projekt liegen und nur Befehle von `oxo` nennen, die es gibt
  - evidence: test/skills/skill.test.ts 'guided project skills': gebaute CLI, oxo init, alle drei SKILL.md in .claude/skills, oxo-Befehle gegen die CLI-Hilfe geprüft; grün.
- [x] `npm run verify` läuft grün
  - evidence: npm run verify nach 2f8c464: tsc, biome, 944 Tests in 76 Dateien grün.
