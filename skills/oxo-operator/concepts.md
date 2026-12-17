# oxolotl concepts

The summary the operator answers flow questions from. The project's own files say how a concept is
set up in this project: `.oxolotl/oxolotl.json`, `.oxolotl/pipelines/*.json`,
`.oxolotl/steps/*.md` and the work store that `work` names.

## Work items

Epics and features hold stories and bugs; todos stand beside them. A story or bug lists its
**criteria** as top-level checkboxes. Files store facts only (type, parent, `blocked_by`,
`disposition`, criteria, `built`, the verdict); status, progress and blockades are derived on
every read. An item is **delivered** when it is `built` without `review: required`, or
`verified`. A blocked item waits until each blocker is delivered or `wontfix`. `oxo next`
lists the **frontier**: the unblocked open stories, bugs and due todos.

## Runs

A run works one or more items in the order chosen, one after another, by default in a worktree on
a branch of its own; started without a worktree, it works in the checkout on its current branch. A
parallel start splits the items into groups no `blocked_by` connects and starts one run per
group. A **coordinator** agent drives the run; the runner keeps its tasks, oxolotl keeps no copy.
The user can **defer** an item at any point; the run then moves on.

## Steps and pipelines

A **step** (`.oxolotl/steps/<id>.md`) is a brief template of kind `build`, `verify` or `fix`
with an optional agent, model and effort. A **pipeline** (`.oxolotl/pipelines/<name>.json`)
orders build and verify steps by their `deps`, names a fix step with a number of rounds, a
coordinator and `merge`. A story, bug, todo or debt can name its pipeline. A run without a
pipeline chosen at its start follows the one its items name, else `default`: build, verify, up to
two fix rounds. Each item gets one task per step.

## Build and verdicts

The **builder** works the item, ticks each criterion it met with its evidence, commits and records
`built`. An item that gets a verify step carries `review: required`. The **verifier**, never the
builder, checks every criterion against the build, writes one line below each (`evidence`,
`unmet` or `n/a`), reviews the code against the project's principles and rules, and writes
findings outside the criteria into the run's report `.oxolotl/runs/<id>.md`. Every criterion met
and no finding gives the verdict `verified`; anything else gives `changes`, which makes the item
**unmet**. A human overrules one criterion's verdict with an `overruled` line; later verifications
leave it as it is.

## Fix rounds

After an unmet verdict the coordinator adds a **fix round**: a fix task that resolves the open
criteria and the report's findings, then every verify step again. The pipeline's `fix.rounds` caps
the rounds; without a fix step the first unmet verdict ends the item's work. A fix round that
changed no file beside the item and its report leads to no further round. When the rounds end with
the item still unmet, the user decides: prove or overrule the open criteria, or defer the item.

## End report

At the end of an item's run, through success, stop or deferral, the run writes the item's **end
report** into `.oxolotl/runs/<id>.md`: the reason, every criterion with its tick and verdict lines,
the fix rounds, the tasks and their measurements. The findings stay in the same file.

## Merging

A pipeline's `merge` decides how a finished run's branch reaches the branch it started from:
`auto` merges once every item is verified, `human` leaves the merge to the user, who merges
through oxolotl (`oxo run merge`). A merge is refused while a task of the run still works; a
conflict is reported and leaves the branch as it was.

## Stages

A project goes through the stages it selected in `stages` before the work tree: 1 North Star,
2 sizing, 3 factory, 4 architecture, 5 stack, 6 principles, gates and rule packages. A stage is
**done** once its records exist (such as a document with `kind: north-star`, or a decision with `category:
factory`); nothing stores it. The bundled skill `oxo-stage` runs a stage with its number, unless
`skills` maps `stage-<n>` to another skill. `oxo next` names the first open stage.

A stage records each answer at once in its **working note** `.oxolotl/notes/stage-<n>.md`, so a
pause or a fresh session continues where it stopped; the stage deletes the note once its records
exist. What stays open moves into the **open points** `.oxolotl/open-points.md`: one row per point
with its origin, what closes it (a later stage, an answer from outside, a cut of the work tree)
and its state. A story that waits for an open point carries `needs-info` and names the row.

## Debts

A **debt** is a known shortcoming in the work store, never a work item: it never enters the
frontier. Its `trigger` says when it reaches an agent: `read` (a read hook adds it when an agent
reads a file its `paths` match), `plan` (in a planning brief), `merge` or `release` (at that
gate), `review` (in the periodic review list). Its `state` is `open`, `accepted`, `paid` or
`superseded`. A small debt is paid along the way with the commit as resolution; a larger one by a
story with `pays`, once that story is delivered. Only a human deletes a debt.

## Evolution

Evolution lets the factory improve what its steps read. A **coach** reads what the runs left
behind and proposes one change to a step at a time as a **candidate**; the live step runs untouched
until the user promotes the candidate or rejects it. The setting `evolution` decides when the coach
starts: `off`, `on-demand` (`oxo evolve`), `after-run` (every merged run) or a threshold of
verified items since the last answer. With `autonomy: 3` the coach promotes a candidate of agent,
model or effort that measures better on its canary without asking, then shows one summary; by
default the user decides every proposal. Files live under `.oxolotl/evolution/`.
