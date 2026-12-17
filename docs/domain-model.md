# Domain model v2

Decided with the user on 2026-11-23 in four rounds: status dimensions, a home for the results of
stages 1 to 6, debt as a record of its own, and the language of section names. The component cut
follows; this document names concepts, not components.

## Principles

- **Store facts, derive the rest.** Files hold atomic facts only. Status, progress, maturity and
  blockades are computed on every read and never written back. No cache until a measurement asks
  for one.
- **Nothing is mirrored.** The execution of work lives in the runner (its runs and tasks), the
  workflow state of a remote ticket lives in its source. oxolotl keeps no copy of either as the
  truth. Reading the runner is expensive, as measured, so the plugin may hold what it read in
  memory and serve it until an event says it may have changed; a run that ended (coordinator
  closed, no task held by a worker) changes no more, so the plugin's index of runs may keep its
  final tasks and never ask the runner for it again.
- **Keys are English, content is not.** Frontmatter keys and enum values are English. Section
  headings are not part of the model, so content can be written in any language.
- **Compatible, not prescriptive.** Where a common skill convention exists (ADRs in `docs/adr/`,
  the five triage roles, `GLOSSARY.md`), the model uses its shape, so such skills work unchanged.
  No skill set is required.
- **Unknown keys pass through.** The core ignores frontmatter keys it does not know and keeps them,
  so pipelines and skills can carry their own hints (such as `prototype`) without the core
  knowing them.

## Records

| Record | What it is | Lives in |
| --- | --- | --- |
| Work item | epic, feature (containers); story, bug (units); todo | work store |
| Document | prose: North Star, sizing, rules, glossary, raw material | document store |
| Decision | one choice and why, with the alternatives it beat | documentation tree |
| ProjectContext | machine-readable judgements: language, stack, verify gates, principles | project root |
| Debt | a known shortcoming with scope, trigger and state | work store |

Verification is a value object on these records, not a record of its own.

## Work items

Stored facts:

- `id` (opaque string), `type`, title (the H1), parent (from the source's layout).
- `blocked_by`: IDs of work items.
- `first_delivered: true` (epic, feature): the container once had at least one unit and every
  unit below it was delivered or `wontfix`. A build or verification records this first delivery.
  Adding a unit or moving an item below a container also records the delivery of any qualifying
  ancestor created before this fact existed.
- `disposition`: `needs-triage | needs-info | ready-for-agent | ready-for-human | wontfix`.
  Inherited from the nearest ancestor that carries one.
- `refs`: documents and decisions the item rests on, each as a path under `docs/` (`docs/architecture.md`)
  or as `ADR-NNNN`.
- **Criteria** (story, bug): every top-level checkbox of the body is a criterion. Indented lines
  under it are its evidence. More than ten criteria triggers a warning until delivery.
- `review: required` (story, bug, todo, debt): a verify step reviews the build. A run writes it
  into each item that gets a verify step, in the run's checkout.
- `built: <sha>` (story, bug, todo, debt): the builder's commit, set when the builder finishes;
  setting it removes the verdict on the earlier build.
- `verified: <sha> <verifier>` or `changes: <sha> <verifier>` (story, bug, todo, debt): the
  verifier's verdict on the build. The verifier is never the builder. A request for changes
  overrides any approval and stands until the next build. A human who decides against it records
  the build again, then their own verdict.
- `skill: <name>` (work item): the skill chosen for this item. It takes precedence over the
  mapping in ProjectContext.
- `pipeline: <name>` (story, bug, todo, debt) selects the pipeline for this item. Without it
  the item uses `default`. A run needs one pipeline for all its items. An explicit choice at
  start applies to that run alone and leaves each item's choice intact.
- `pays: <debt-id>` (story, bug): the debt this work pays.
- Todo: `source`, `created`, `due`, `when`, `done`.

The spec of a feature is its body.

### The builder ticks, the verifier checks

The builder ticks each criterion it met. The verifier checks every criterion against the build,
leaves a met one ticked or unticks an unmet one, and writes one line below it:

```markdown
- [x] An expired token is refused
  - evidence: `auth/token_test.go` TestExpiredToken
- [ ] Refresh rotates the token
  - unmet: refresh returns the old token
- [x] Every login writes an audit entry
  - n/a: audit log dropped by ADR-0007
```

The verifier also reviews the code against the principles and rules of the project. A finding
outside the criteria goes into the run's report, `.oxolotl/runs/<id>.md` in the run's
checkout, and makes the verdict `changes`. The SHA stands once in the verdict, not per
criterion. A human overrules a single verdict by
changing the tick and adding `- overruled: <who> <date> <reason>`; a later verification leaves
overruled criteria untouched. Line prefixes (`evidence`, `unmet`, `n/a`, `overruled`) are
keys and stay English; the text after them is in the project language.

### Derived dimensions

| Dimension | Values | Derived from |
| --- | --- | --- |
| delivery (story, bug, todo, debt) | `open`, `built`, `verified`, `unmet` | `built`, the verdict, ticks |
| maturity (epic, feature) | `raw`, `cut` | children, `first_delivered` |
| progress | counts of units per delivery value; ticked/total criteria | the tree |
| blocked | yes/no plus blockers | `blocked_by` of the item and its ancestors |
| disposition | as stored, inherited | ancestors |
| task state | `open`, `completed`, `failed` | the runner, read by run id |
| source state | the remote ticket's workflow state | the remote source |

- **delivery**: `built` once `built` is set; `verified` once `verified` is set and every
  criterion is ticked; `unmet` when `changes` is set, or `verified` is set and a criterion is
  open. An item is **delivered** when it
  is `built` without `review: required`, or `verified`. A done todo and a paid or
  superseded debt without `review: required` are delivered too, also without `built`. A `built`
  item with `review: required` and no verdict awaits its review.- **maturity**: `cut` when the container has stories or features below it or a recorded first
  delivery, else `raw`. With a first delivery and no units below, the container is delivered.
- A human accepts work through a criterion of a story with `disposition: ready-for-human`.
- **blocked**: a target blocks until it is delivered or `wontfix`. A container with a recorded
  first delivery stays settled as a blocker when work is added under it. Its progress still
  includes the new work.
- A `wontfix` unit counts towards neither progress nor blockades.
- For a remote feature the source state is shown as is. `check` warns when the source says done
  while local units are not delivered.

## Documents

`kind` is an open list: `north-star`, `sizing`, `rule`, `glossary`, `raw`, and whatever a pipeline
needs. The North Star is a Markdown document with `kind: north-star` in the Git root or in the
folder selected by `docs`. Other stage documents lie under that folder.
Frontmatter: `kind`, `sources` (IDs of the documents it was drawn from). Raw
material additionally carries `origin` (who, when, where from).

The document store is an interface. Its first implementation is Markdown in the configured folder in the
project repository, searched with grep; every search result names document and location. Raw
material lives there too in the first release. Confidentiality comes later as a second store
behind the same interface. Project terminology is defined in the [glossary](../GLOSSARY.md).

## Decisions

One decision per `NNNN-slug.md` file with `category` frontmatter in the documentation tree.
The number is unique across that tree and is addressed as `ADR-NNNN`. Categories include (`factory`, `architecture`, `stack`,
`implementation`, `tradeoff`, `tooling`, `security`, `scope`). Optional fields are `refs` (the work
items or run it came from), `supersedes` and `status`. Optional sections name the options and the
consequences.

- State: the `status` the decision carries, as common ADR skills write it (`proposed`,
  `accepted`, `superseded by ADR-NNNN`).
- An accepted decision is never edited. A change is a new decision that supersedes it.
- What a worker decides during a run is no decision record. The worker reports it as a point of
  the run, a choice to confirm or an action for the user. The user finds it in the tab Runs and
  the end report and creates work from it by hand.

## ProjectContext

`skills` records the user's choice of skills for daily work. Setup shows which pipeline steps
or coordinators and agents start each of `story`, `bug`, `fix`, `verify`, `review`,
`coordinate` and `merge`, and marks unused purposes. It includes stage and shaping
choices on request. The stage purposes run oxolotl's bundled `oxo-stage` with their number and the
shaping of a raw epic or feature its bundled `oxo-shape` while the mapping names none. The optional
`software-design` names a skill for software design that stage 4 applies; setup proposes it only
when it finds one, and stage 4 works without it. A step names the purpose whose skill it starts, such as `review`
for a review step; a build or fix step still starts the item's own skill first. A step without a
purpose keeps the choice by kind: a build step the item's skill or the mapping of its type
(`story`, `bug`), a verify step `verify`, a fix step the item's own skill or `fix`. A code review is
no step kind of its own: a verify step with the purpose `review` does it. A run's coordinator
starts `coordinate` with its brief and can use `merge` to carry out an automatic merge.
To hand over a finished run, for example by opening a pull request, attach an agent hook to
`run.ended`.

One machine-readable file per project with judgements and mechanisms only: never a copy of what
the repository already states, because such a copy is wrong the day after.

- `language`: the language of the project's content, templates and agent briefs. The UI
  language is the user's own setting.
- `stack` and `architecture`: the choices, each pointing to its decision.
- `verify`: labelled commands (build, test, lint, architecture tests). They are the gates; what
  can be checked becomes a gate, not a prompt rule.
- `principles`: the project's own rules for clean code, architecture and UI/UX that no gate can
  check.
- `work` and `docs`: the project’s work store and the repository-relative folder for stage documents.
- `decisionPreference`: the user’s standing choice of `much` or `little` when making stage decisions.
- `rules`: repository-relative paths to adopted rule packages, by default in `<docs>/rules/`.
  Stage 6 offers the packages by size. Agent instructions point to this list.
- `size` (`xs` to `xxl`), `risk` (`low | medium | high`) and `sizing` (the sizing document),
  each unset until the sizing. Size proposes stages and the factory decision; risk guides the
  setup of the pipelines.

Principles and decisions reach agents through the pipeline: each step's brief gets the parts it
needs. For interactive sessions, `AGENTS.md` points to the ProjectContext.

## Stages 1 to 6

Stage progress is derived. A stage is done when all its records exist.

| Stage | Required records |
| --- | --- |
| 1. North Star | A document with `kind: north-star`. It quotes the user's original request. |
| 2. Sizing | A document with `kind: sizing` and `size` set in ProjectContext. |
| 3. Factory | A decision with `category: factory`. |
| 4. Architecture | At least one decision with `category: architecture`. |
| 5. Stack | At least one decision with `category: stack` and `stack` set in ProjectContext. |
| 6. Principles, gates and rule packages | `rules` in ProjectContext, an empty list when every package was deselected. From size `m` or risk `medium`, also at least one principle and one gate. |

`stages` in ProjectContext lists the stages the user chooses, in the order the project goes
through them. An empty list starts the project at the work tree. Its items
point to project records through `refs`.

A stage runs the bundled skill `oxo-stage` with its number, such as `oxo-stage 2` for the sizing; the
mapping `skills.stage-<n>` replaces it.
The stage skill writes its records with the user's consent in an interactive session.

- **Working note** (`.oxolotl/notes/stage-<n>.md`): a stage records each answer at once in it,
  so a pause or a fresh session continues the stage; the stage deletes it once its records exist.
- **Open points** (`.oxolotl/open-points.md`): one protocol per project, one row per point with
  its origin, what closes it (a later stage, an answer from outside, a cut of the work tree) and
  its state. Each stage and each cut of the work tree reads it first and closes what it settles;
  a story that waits for a point carries `needs-info` and names the row.

## Operator

The **operator** is the agent session the user talks to about the project, outside runs: the
bundled skill `oxo-operator`, which the model may invoke in any agent session and the plugin starts
from the oxolotl button in the editor's head. It answers how a flow works (runs, steps, verdicts,
fix rounds, merging, stages, debts, evolution) from a concept summary the skill bundles, because
oxolotl's `docs/` do not reach the user's project, and where the project stands from `oxo` and
the end reports, naming the user's open decisions; answering changes nothing. Only on the user's
request it carries out a direct change past work items and runs, or creates a pipeline. Setup and
the stages keep skills of their own (`oxo-setup`, `oxo-stage`), to which the operator points.

## Companion

A **companion** is a second agent session that watches a running one, in which the user plans or
decides: the bundled skill `oxo-companion`. After each turn it reads the watched session's
transcript and the project records, tells only the user what does not fit, and writes its findings
to `.companion/findings.md`. The user starts it with `oxo companion` or from the page "Companion"
in the editor of a host with agent sessions; the start is the consent to read both. It runs on the
watched session's agent unless the user names another, in the command or in the user settings for
starts from the page, beside that session, or in a tab of its own where the host cannot split a
terminal.

## Size and risk

Two separate axes, each unset until set by hand or through the sizing in stage 2.

- **Size** (`xs` to `xxl`) is a judgement against anchors in `skills/oxo-stage/size-scale.md`. It
  proposes stages and the factory decision. Stage 6 covers rule packages for every size and adds
  principles and gates from size `m` or risk `medium`. `check` warns when the work tree
  outgrows the guide values of the size.
- **Risk** (`low | medium | high`) states what a defect costs. It acts on no run: the guided
  setup reads it to propose the pipeline, such as a verify step that reviews the code and
  `merge: human` for a risky project. What a run does stands in its pipeline and step files.

## Debt

A record of its own in the work store. Only a human deletes a debt, through oxolotl, and the
deletion is refused while a `pays` or `refs` names it.

- `area`: `code`, `architecture`, `process`, `operations`, `security`, `docs` (open list).
- `trigger`: any of `read`, `plan`, `merge`, `release`, `review`. Required.
- `paths`: globs. Required with `read`.
- `refs`: work items or decisions the debt concerns.
- `size`: `S | M | L`.
- `state`: `open | accepted | paid | superseded`, with `resolution` (commit or work item) once
  paid or superseded. A debt is also paid when a story with `pays` naming it is delivered.
- Body: damage, exit, interest, in the project language.

How a debt reaches an agent, by trigger:

- `read`: a hook of the agent asks the core for the debts of the file read and injects them. One
  thin hook script per agent, on the agent's event for reading a file (`docs/components.md`,
  "Agent adapter").
- `plan`: the pipeline injects matching debts into the planning brief. `paths` and `refs`
  narrow which work it applies to; without both it applies to every plan.
- `merge`, `release`: the pipeline shows them at that gate.
- `review`: they appear in the periodic review list.

Debt never enters the frontier; a run works a debt only when the user chooses it. A small debt
(S) an agent pays along the way by setting `state: paid` with the commit; a run that works a debt
pays it the same way; anything else is paid by a story with `pays`.

## Runs

A run works one or more work items (stories, bugs, todos, debts) in the order chosen, one after
another. By default it works in a worktree on a branch of its own, and several runs spread over
several worktrees. Started without a worktree, it works in the workspace's checkout on its
current branch; one such run works in a checkout at a time.

- **Start.** By starting a run the user authorizes it; nothing else does. An item marked
  `ready-for-human` can be started too, because the user may go through it with an agent.
- **Talk.** "Start" at one item that waits for the user starts a talk instead of a run: an agent
  session in the project's folder whose prompt asks for what is missing. An item waits for the
  user with `ready-for-human`, `needs-info` or `needs-triage`, inherited too, and as a raw epic
  or feature. The user's settings hold a prompt for each of these four.
- **Parallel.** A start makes one run of all its items. A parallel start splits them into
  groups that no `blocked_by` connects and starts a run per group, each in a worktree of its
  own, so independent items run in parallel, each branch merged on its own. Two items share a
  group when one waits for the other: a blocker of the item or of an ancestor is the other item
  or a container that holds it. Each group keeps the order chosen. A parallel start needs a
  worktree and checks every item before its first run.

- **Steps.** A step says in its brief template what it does (build, verify or fix) and names the
  agent, model and effort that work it. A pipeline is composed of steps and names its fix step and
  coordinator. A run plans per item one task per step of its pipeline, in the order of their deps.
  A start may name, per step, the items that get it; a step it does not name runs for every item,
  every item gets at least one step, and a dep on a step left out gives way to that step's own
  deps. An item that gets a verify step is reviewed: the run writes `review: required` into it in
  its checkout, and fix rounds follow an unmet verdict. An item without a build step must be
  `built`. A start may set the agent, model and effort of the coordinator and of each step for
  this run only; the run's record keeps them, so its fix rounds and its merge follow them too.
- **Cap.** A start may cap the number of items: the run takes the first ones in the order chosen
  and leaves the others untouched.
- **Finish.** The builder of a story or bug sets `built`. The builder of a todo also sets
  `done`, the builder of a debt `state: paid` with the commit as `resolution`.
- **Tasks.** oxolotl stores no link from an item to its run. Every task it creates has a title
  that starts with its item's id, and the runner finds an item's tasks by that prefix. A run's
  objective starts with the ids of its items, separated by spaces, and a colon, and the runner
  finds the newest run of an item by an objective that lists its id.
- **Fix rounds.** A fix round adds `<id> fix-<n>` and one `<id> <verify step>-<n>` per verify step;
  `run advance` counts the rounds from these titles. The fix task reads the open criteria and
  the findings in the run's report. A fix round that changed no file beside the item's record
  and its report leads to no further round: the user proves or overrules the open criteria, or
  defers the run.
- **Worker points.** Before finishing a task the worker records each point with
  `oxo run point <id> <choice|action> <text> <reason>`. A point holds its `kind`
  (`choice` to confirm or `action` for the user), `text`, `reason`, `item`, `step` and `run`.
  The held task supplies the step and run. The clone keeps the points with its local run
  data across sessions and worktrees. `oxo run points <run> --json` and the Runs tab read
  them after the run ends too. Each item's end report lists its points. A point requires
  no answer and leaves completion and merge unchanged. A blocking question goes through
  `run ask`. Explanations stay in the task result.
- **Report.** `.oxolotl/runs/<id>.md` in the run's checkout holds the verifier's findings.
  At successful advance, completion without verification, a user stop or deferral, the run
  appends or replaces the item's end report, preserving the findings. It records the reason,
  every criterion with its tick and verdict lines, the fix rounds, the tasks and the execution
  measurements the runner can attribute to each task.
- **Merge.** The user merges a finished run's branch into the branch the run started from, through
  oxolotl. The merge is refused while a task of the run still works; a conflict is reported and
  leaves that branch as it was.

A `run:` key in the item would mean a commit per start and merge conflicts between parallel
runs. The views keep the project's runs in their host's storage as an index that may be lost. They
add the runs started elsewhere, such as in a terminal, from the run records of the clone, when
these ran from the same checkout on the same runner. The index holds
per run its id, items, pipeline, coordinator, start, whether it has a worktree and whether it was
merged.

Besides runs, the user can start a **single session** on one item: one agent with a prompt, no
task, no coordinator, and nothing written into the item. It works in the workspace's checkout, or
in a worktree on a branch of its own that starts from the current branch; like a run's worktree,
that one is refused while the item's file differs from the last commit. The prompt starts from a
plugin setting or from the brief of a pipeline step. The plugin worker keeps the single sessions
it started in the host's plugin storage.

### Run hooks

A **hook** pairs an event with an action. A run takes the hooks from both the project settings
and the user's personal settings at the start. Edits in either checkout or in personal settings
apply to later runs. **A project hook starts actions on every computer that starts a run of the
project.** Review those actions before starting a run.

Every event names the transition (`event`), run ID (`run`), run branch (`branch`), starting
branch (`base`), merge gate (`merge`) and commit (`commit`). The commit is HEAD at the
transition, the report commit at item, feature and run end, or the merged commit after merge.

- The coordinator's launch produces `run.started`.
- Dispatching a worker produces `step.started` with `item` and `step` from its task title.
  This includes custom steps and fix rounds, with the round suffix. When the coordinator
  receives the result, `step.ended` adds `outcome` (`completed` or `failed`).
- With a listener, the coordinator reports `user.needed` with `item` and `question` before
  each question to the user. A worker asking the coordinator produces no such event.
- Each finished item produces `item.ended` with `item`, `report` path and `outcome`. The last
  completed item ends the run with `completed`. Stopping or deferring any item ends it
  immediately with `stopped` or `deferred`. The single `run.ended` carries the same fields.
- When the run delivers a feature's last open unit, `feature.completed` names its ID in
  `feature` once per run. Units marked `wontfix` do not hold it open.
- A successful manual or automatic merge through oxolotl produces `run.merged`. Conflicts,
  external merges and merges by a mapped skill produce none.

An action works in the run's checkout. For `run.merged` it works in the starting checkout with
the merged result. A command receives the event as JSON on standard input. An agent action
opens a separate session on the host with the specified agent, optional model and effort, and
a prompt containing the event. A leading skill invocation uses the session agent's syntax.
The prompt includes the `run hook-result` command for the session to report its outcome.

The run continues immediately by default. With `wait: true`, the coordinator waits for the
command to end or for the agent to report its result. An agent that changes files sets
`wait: true` so its work precedes the next task. Waiting actions on one event start in sequence,
project hooks first and personal hooks second, in the order of each file. A waiting hook can set
`timeout` in positive whole seconds, with a default of 600 seconds. When that time elapses, the
run continues and the action can finish in the background.

Each action has its own outcome in Runs, even after the run ends. It can be running, succeeded,
failed, aborted with an unknown result, or marked wait exceeded. A failure includes its reason
and any command exit code. The run keeps its own outcome.

## Runners and UI hosts

How a run reaches the agents that work it, and how the views reach the program that shows them
(ADR-0013, ADR-0014).

- **Task graph**: the tasks of a run with their deps; a task is ready once every dep completed,
  and a task whose dep failed stays pending. A runner either keeps a task graph of its own, or only
  supervises agents: it starts them, knows which agent started which, and reports when one ends
  a turn, blocks on a question or exits. For such a runner oxolotl keeps the task graph in its run
  store, the only truth of that run.
- **Worker**: the agent session that works one task of a run. It gets the task's brief, finishes
  the task or asks the coordinator, and speaks only to `oxo`.
- **Run facade**: the `oxo run` commands through which the coordinator and the workers work the
  task graph: list ready tasks, start a worker, wait, finish, ask. They behave the same on every
  runner; agents learn no command of the runner.
- **UI host**: the program that shows oxolotl's views and runs the UI facade, the one set of
  request handlers behind every view: in its own editor as HTML, or as native views of its own
  where it cannot show HTML. The views reach it through a transport (the host's plugin channel,
  or HTTP on loopback with a token).
- **Host capability**: what a UI host offers the facade through a contract: workspaces, session
  observation, agent activity, UI state and settings, and the optional navigation (focus a
  terminal, open the editor) and status (status bar). A host reports its optional capabilities,
  and a view hides what a missing one would show.

## Language

- Code, docs of oxolotl, keys, enum values and line prefixes are English.
- The core reads no heading. It evaluates frontmatter, the H1 title and top-level checkboxes.
  Sections are conventions of templates and skills, written in the project language.
- Body checks that depend on headings (required sections, a `Changes:` line) leave the core and
  belong to the templates or skills that define those sections.

## Changes against the earlier rqm format

- `status:` is no longer stored, and nothing writes into ancestors.
- `review: pending` gives way to `review: required`, `built` and the verdict `verified` or `changes`.
- `archive` on an epic or feature becomes `first_delivered: true` beside it.
- `triage` is renamed `disposition`; `prototype` passes through.
- Debt carries full frontmatter and is no longer itself an agent's rule file; paid debt stays.
- `offer` leaves the core and becomes pipeline policy.

## Open

- Mapping a remote source's workflow and storing criteria of remote items.
- A second document store for confidential raw material.
