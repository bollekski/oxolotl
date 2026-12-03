---
type: story
blocked_by: [release-1/087-project-stages/010-stages-core, release-1/085-size-scale/010-values, release-1/080-setup/020-skillsets, release-1/087-project-stages/020-stage-skills]
review: required
built: 894347fe4a4d30ef82a16e56e3b02428072691b5
verified: 1e5c1a8ab9f12ea78b0254f23b43e969f0944de3 review
---
# # Tab Einstellungen und Operator

## Goal
Der Editor von oxolotl hat einen Tab „Einstellungen“, der Backend, Skillset, Stufen, Größe, Risiko, Gates und Zuordnung der Skills anzeigt, und der Operator startet aus diesem Tab und vom Knopf „+“ auf der Seite „Pipelines“.

## Context
Changes: `orca-plugin.json` (Einstellungen des Operators), `src/host/plugin-ui/` (mit `pipelines/`), `src/host/plugin-worker/`, Texte in `src/host/plugin-ui/texts/`, Tests unter `test/host/`

Design: bewusst ohne Entwurf (Entscheidung des Nutzers). Die Werte nur angezeigt, dazu Startknöpfe des Operators; Aussehen aus Orcas Komponenten (`.claude/rules/ui.md`).

- Spec: Feature `release-1/087-project-stages`, letzter Punkt der Anforderungen und Addendum vom 2026-12-01 (Operator).
- Der Operator startet wie eine einzelne Session des Dialogs „Start“: `Runner.launchAgent`, der Aufruf des Skills über `Runner.skillInvocation`.
- Die Werte kommen aus `oxo status --json` (Stufen aus Story `010`, Größe, Risiko und Gates aus `release-1/085-size-scale/010-values`, Skillset und Zuordnung aus `release-1/080-setup/020-skillsets`).

## Acceptance criteria
- [x] Der Tab zeigt Backend, Skillset, jede gewählte Stufe mit erreicht oder offen, Größe, Risiko, die wirksamen Gates mit Herkunft und die Zuordnung der Skills
  - evidence: Review: settings/page.ts rendert Backend, Skillset, Stufen mit Erreicht/Offen und wirksamem Skill, Größe, Risiko, Gates mit Quelldatei und Skill-Zuordnung; project-settings.test.ts prüft den Inhalt gegen ein echtes Projekt.
- [x] Ohne `.oxolotl/oxolotl.json` zeigt der Tab die Standardwerte und einen Hinweis auf `oxo init`
  - evidence: Review: readProjectSettings liefert ohne Datei starterContextValues und initialized false; page.ts zeigt den Hinweis uninitialized auf oxo init; Test 'shows init defaults' grün.
- [x] Eine Änderung an `.oxolotl/oxolotl.json` erscheint im Tab wie eine Änderung der Arbeit auf der Karte
  - evidence: Review: settingsOf beobachtet zusätzlich das Projektverzeichnis für das Entstehen von .oxolotl; editor.ts lädt den sichtbaren Tab bei work.changed neu; zwei Tests beobachten work.changed bei Anlegen und Ändern.
- [x] Der Tab bietet keine Bearbeitung der Werte
  - evidence: Review: page.ts enthält nur dl/ul-Anzeige; die einzigen Bedienelemente sind Operator-Startknöpfe (data-operator).
- [x] Die Einstellungen des Plugins nennen Agent, Modell und Effort des Operators; ohne Wert gelten die Standards einer einzelnen Session
  - evidence: Review: orca-plugin.json definiert operatorAgent, operatorModel, operatorEffort; operatorPick fällt auf agent und die Agent-Standards der einzelnen Session zurück; zwei Tests in operator.test.ts.
- [x] Der Knopf „+“ auf der Seite „Pipelines“ startet den Operator mit `create-pipeline`
  - evidence: Review: pipelines/page.ts setzt operator.action('create-pipeline', '+') mit aria-label in den Kopf; operator.test.ts prüft den Start mit /create-pipeline.
- [x] Der Tab startet je offene Stufe den Operator mit ihrem wirksamen Skill und über „Einrichten“ mit `setup`
  - evidence: Review: stageRow zeigt Start nur bei offener Stufe, Kopf zeigt Einrichten mit setup; launchOperator liest den wirksamen Skill und lehnt erreichte Stufen ab; getestet.
- [x] Ein Test prüft gegen ein Fake des Runners, dass der Operator mit Agent, Modell und Effort aus den Einstellungen und dem Skill des Startpunkts startet
  - evidence: Review: operator.test.ts prüft am Runner-Fake recording Agent, Modell, Effort, Workspace und Skill-Aufruf für create-pipeline, setup und Stufe 2.
- [x] `npm run verify` läuft grün
  - evidence: npm run verify am 2026-12-01 im Review grün: tsc, biome (397 Dateien), vitest 80 Dateien, 1028 Tests.

## Addendum

2026-12-01: Der Tab verwendet für Größe, Risiko und Stufen dieselbe Logik wie `oxo status`.
Backend, Skillset, Skill-Zuordnung und Gate-Herkunft liest der Worker aus den Einstellungsdateien.
`status --json` Version 4 enthält Größe, Risiko und Stufen. Die wirksamen Gates sind die
Prüfbefehle aus dem ProjectContext und das Merge-Gate je Pipeline. Der Tab zeigt die jeweilige Datei.
