---
type: story
blocked_by: [release-1/030-map/020-map-field, release-1/040-story-run/030-run-start, release-1/040-story-run/040-coordinator-launch]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Lauf aus der Karte starten

## Goal
Der Nutzer startet im Panel eines Sterns den Lauf einer Story über denselben Contract wie `oxo run start`.

## Context
Changes: `src/host/plugin-worker/main.ts`, `src/host/plugin-worker/run.ts`, `src/host/plugin-ui/map/`, `src/host/plugin-ui/editor.check.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `orca-plugin.json`, `test/plugin-worker/run.test.ts`

Design: `docs/designs/release-1/030-map/060-run-start/`, `Start-running.dc.html`, `Start-failed-de.dc.html`.

- Start aus CLI und Karte über denselben Contract (Entscheidung des Nutzers, Feature `release-1/040-story-run`). Ein Lauf startet nur für eine Story in der Frontier.
- Der Worker hält die IDs der Läufe, die er startet, in `orca.storage` als Index, der verloren gehen darf (`docs/domain-model.md`, „Runs“). `070-agent-badges` liest ihn.
- Orcas CLI im Worker ist `orca-ide` neben `process.execPath`, nicht `orca` auf dem `PATH` (`docs/orca-facts.md`, „Plugin worker“).
- Eine laufende Aktion zeigt ihren Zustand bis Ende oder Fehler (`.claude/rules/ui.md`).

## Acceptance criteria
- [x] Das Panel einer Story in der Frontier bietet „Lauf starten“; bei jeder anderen Story fehlt es oder nennt den Grund
- [x] Ein Klick startet den Lauf mit der Story-ID über den Contract, den `oxo run start` nutzt, im Test gegen ein Fake des Contracts
- [x] Bis der Start fertig oder gescheitert ist, zeigt das Panel „startet“
- [x] Ein gescheiterter Start nennt in Klartext, was schiefging, die Ursache und den nächsten Schritt
- [x] Nach dem Start liegt die Run-ID in `orca.storage`
- [x] Starten und Scheitern sind hell und dunkel per `orca plugin shot` aufgenommen und gegen den Entwurf geprüft
- [x] `npm run verify` läuft grün

## Addendum

2026-11-25: Worker, contract and panel are built and tested; the image check is open. Every
`orca plugin shot --editor` ran into "Orca did not answer in time; is its window still loading?"
(1.4.273) after the first shot with a click, while `orca-ide status` reported the runtime ready.
Open: criteria 1, 3, 4 and 6 need the shots. A start fails on purpose in a copy of
`test/fixtures/basic` that is no git repository: the runner's `repo add` refuses it. At the
project level the star "Story on the top level" sits at (729, 467) of the default size.

2026-11-25: The image check ran with Orca's window minimized. Starting and failed are shot light
and dark at the project level of a non-git copy of `test/fixtures/basic`; "Built story" in
"Alpha feature" shows "Start run" disabled with its reason. The shots reach the panel by keys
(`docs/orca-facts.md`): from the project level 7 x `Tab`, `Right`, `Enter` select "Story on
the top level", then `Tab`, `Space` press "Start run". A start fails within one frame, so the
"starting" shot held `startIndexedRun` back by 8 s in an uncommitted change. The map shrinks into
the top-left corner in these shots: the camera follows the selected star from its unsettled
zoom in the hidden window. Against the draft the button lacked the play icon and the busy
spinner and the whole failure was red; the panel now has both icons and only the headline red.

2026-11-25 (review): The failure box now has the draft's danger border and padding; that look is
not shot again. The draft offers "Start fix run" on an unmet story; the panel shows "Start run"
disabled with its reason instead, because a run starts only for a story in the frontier. An
unreadable project file answers `refused` with the file's error as cause. Open: `.claude/rules/ui.md`
asks that an action with consequences can be canceled; a started run has no cancel yet, and the
user decides where that goes. The click itself is covered by the shots, not by a DOM test.
