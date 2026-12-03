---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Messen: Worktree und Rechte eines Laufs in Orca

## Goal
`docs/orca-facts.md` sagt, wie ein Lauf über Orcas CLI einen eigenen Worktree auf eigenem Branch bekommt und mit welchen Rechten seine Worker starten.

## Context
Changes: `docs/orca-facts.md`

- Entscheidung des Nutzers: je Lauf ein eigener Worktree auf eigenem Branch.
- Offen laut `docs/orca-facts.md`, Abschnitt „Not measured“: ob `worker-start` die Rechte-
  Einstellung je Agent übernimmt. Ungemessen ist auch, wie Orcas CLI einen Worktree anlegt und
  ob ein Run, seine Tasks und der Coordinator in diesem Worktree laufen.
- Jeder Eintrag nennt Orca-Version und Datum, wie die übrigen.
- Miss in einem Wegwerf-Projekt außerhalb dieses Repos und lösch es danach.

## Acceptance criteria
- [x] `docs/orca-facts.md` nennt den Aufruf, der einen Worktree auf neuem Branch anlegt, und seine Antwort, mit Version und Datum
- [x] Es nennt, wie Coordinator und Worker eines Runs in diesem Worktree starten
- [x] Es nennt, ob `worker-start` die Rechte-Einstellung je Agent übernimmt; der Punkt verschwindet aus „Not measured“
- [x] Widerspricht eine Messung der Spec von `release-1/040-story-run`, steht der Widerspruch als `## Addendum` hier und beim Nutzer
- [x] `npm run verify` läuft grün

## Addendum
2026-11-24: Keine Messung widerspricht der Spec von `release-1/040-story-run`. Für `logic/runner.orca`
gilt eine neue Bedingung aus `docs/orca-facts.md`, „Run worktrees“: Läuft `oxo run start`
in einem Orca-Terminal, verweigert Orca `--from <coordinator>` mit `consumer_fenced`. Der Runner
ruft Orcas CLI deshalb ohne `ORCA_TERMINAL_HANDLE` in der Umgebung auf.
