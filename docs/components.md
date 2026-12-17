# Components

The cut of oxolotl into components (ADR-0008), with the layer each sits in and whether release 1
builds it. Every component has a contract and at least one implementation, under
`src/<layer>/<name>.contract/` and `src/<layer>/<name>[.<technique>]/`. References point
downwards, to CrossCutting, or sideways within a layer without forming a cycle (ADR-0008).

    Host    cli · cli-invocation · runner · composition · ui-composition · editor-marker · plugin-worker · ui-server ──→ ui-facade · plugin-ui · read hooks
     ↓
    Logic   pipeline ──→ work, runner        (side references, ADR-0008)
            runner.orca, runner.herdr ──→ agent-catalog.contract, agent-sessions.contract
            work · stages · agent-catalog.builtin · agent-focus · migration.rqm · session-observation.contract
     ↓
    Data    work-store.markdown · work-store.github · document-store.markdown · project-settings.json
            run-reports.git · run-checkouts.git

    CrossCutting   product.model (name and derived paths) · stage.model (stage numbers) · shell-word.model (shell quoting)

| Component | Layer | Purpose | Release 1 |
| --- | --- | --- | --- |
| `cli` | Host | Commands for humans and agents; `--json` with `schemaVersion` (ADR-0009); own composition root | yes |
| Project skill paths | Host | `oxo init` installs and refreshes the packaged skills in each pipeline agent's first project skills folder, as supplied by the agent catalog | yes |
| `plugin-worker` | Host | Orca plugin worker: the composition root of `ui-facade`, which answers the requests from panels and editors and posts their events, and the transport that hands them over Orca's plugin channel; binds the facade's optional capabilities, `navigation` to `terminal.focus` (through the session observation), `editor.open` and `commands.run` and `status` to `statusBar.update`, and the agents' setting keys to the manifest's settings; reads Orca's workspaces only through `workspaces.contract`, its storage only through `ui-state.contract` and its plugin settings only through `user-settings.contract`, which its composition root binds to `workspaces.orca`, `ui-state.orca` and `user-settings.orca` (`test/architecture/host-contracts.test.ts`); reads agents, terminals and their states only through `session-observation.contract`, which its composition root binds to `runner.orca` (`test/architecture/session-observation.test.ts`), and the agents' tool calls through `agent-activity.contract`, bound to `agent-activity.socket`, and follows both for the map's badges; own composition root; calls Logic in-process; shows the running run and its step that the facade's status picks in the status bar, else the product name, and opens the editor of the focused workspace on a click, creating its marker file when missing, or shows on the item why it could not; keeps in the UI state, which Orca holds in `orca.storage` under `<entry>:<project folder>`, the runs it started per project folder under `runs:<project folder>`, an index that may be lost, the single sessions it started per project folder under `sessions:<project folder>` (it asks the session observation whether their terminals are still listed and posts `sessions.changed`), and per project folder under `map.settings:<project folder>` the map settings (level shown last, pulse, horizontal, motion, issue tracker refresh interval) and the editor's state (page, requirements tab, search, open nodes, chosen run, last composed run, last choice of the dialog "Start") | yes |
| `plugin-ui` | Host | The custom editor: the Requirements page (tree, todos, debts, search, filters, findings, uncommitted files, actions, capture), the map of the work, agents where they work, the Board (stories and bugs, on request todos and debts, as Open, In progress and Done, derived from the work store and the latest run of each item, `runs.board`; dragging cards or Shift with an arrow key starts a run, `runs.start`, after five seconds to undo, opens a talk or merges, `runs.merge`), the Runs page (one card per run, running above finished, and the chosen run beside the list, below 800 px in its place) with "Compose run", a page in place of the list that previews the runs it will start (`runs.preview`), and the dialog "Start" over one entry (a run, a review, a single agent session or, for an entry that waits for the user, a talk about it); every page's head carries the menu "Agents", which starts the operator without a task, opens the page "Companion" in a host's own editor but not in the browser, and starts the coach (`project.evolution`, `coach.launch`) or says why it cannot start; the page "Companion" lists the running sessions and starts a companion beside the chosen one (`companion.launch`); the settings show when the coach works and its autonomy level; the Pipelines page's "+" and the Start dialog's "Direct change" start the operator with a line that names the task (`operator.launch` with the targets `oxo-operator`, `new-pipeline` and `direct-change`) | yes |
| `ui-facade` | Host | Answers every request of the views and posts their events (the Requirements page's changes and captures included, starting a companion beside a running session, starting runs, verify-only runs and single agent sessions, whose prompts and agent defaults it reads from the user settings, and reading and saving the agent, model and effort of operator, companion and coach there); depends only on contracts and models and names no product (`test/architecture/ui-facade.test.ts`); its contract `ui-facade.contract` holds the requests and events of the views, what it needs of a host (`ViewHost`, with the optional capabilities `navigation` and `status`, null where the host lacks one, reported to the views by `host.capabilities`) and the project's services a composition root passes (`ProjectServices`); picks the running run for the host's status (`status.ts`), which it reads and shows only on a host with `status` | yes |
| `composition` | Host | What the composition roots of `cli` and `plugin-worker` wire alike: the clock, the work store the project settings select, the work and the runs of a project | yes |
| `ui-composition` | Host | The project's services of `ui-facade` that `plugin-worker` and `oxo ui` pass alike (`ui-services.ts`), and the facade of `oxo ui` (`local-ui.ts`): one workspace, the project's folder; UI state and settings in the user's folders (`ui-state.json`, `user-settings.json`); no session observation, so it lists no agents; neither optional capability | yes |
| `ui-server` | Host | The transport of `oxo ui`: the browser bundle and facade over HTTP on `127.0.0.1` by default or one private IP via `--bind`, every data request with the token `oxo ui` printed as `Authorization: Bearer <token>`, else 401. `GET /` and `GET /browser.js` deliver public assets. `GET /appearance` reads the project path and browser preferences. `PUT /appearance` saves those preferences. `POST /requests/<name>` with the input as JSON answers the facade's answer as JSON (404 for a request the facade does not answer, 500 with `{"error"}` when the facade rejects); `GET /events` is a `text/event-stream` that carries each posted event as `event: <name>` and `data: <payload>` | yes |
| `work-watch` | Host | Watches the work stores the views show and the project's settings files, for `work.watch` and `work.changed` of `ui-facade` in every host | yes |
| `cli-invocation` | Host | How a run's briefs call the CLI (see "CLI in a run") | yes |
| `runner` | Host | The agent catalog and the runner of the terminal a process runs in, for the CLI and the worker of an agent hook (see "Runner of a CLI call") | yes |
| `editor-marker` | Host | Creates the empty marker file `editorMarker` for `oxo init` and the status-bar item's click, leaving an existing one as it is | yes |
| read hooks | Host | One thin script per agent that asks the CLI for the debts of a file read | Claude Code only |
| `activity-hook` | Host | `oxo-activity-hook`, one script for every agent with hooks: runs after each tool call, reads `tool_input` from the call on stdin and reports it through `agent-activity.contract` for the terminal the runner names in `ORCA_TERMINAL_HANDLE` or `HC_TERMINAL_ID`; any failure leaves the agent's turn alone: exit 0, nothing on stdout, the reason on stderr. Own composition root, which loads only `agent-activity.socket` | yes |
| `agent-activity.contract` | Logic | Which tool an agent called, reported by oxolotl's own hooks from inside the agent on every runner: report a call to everyone who follows now, keeping nothing of it, and follow the calls reported from then on; the source of `agent-focus` on the map, in place of a host's own tool hook (ADR-0014) | yes |
| `agent-activity.socket` | Logic | The agent activity over local sockets in one folder of the user's: each follower listens on a socket of its own there (on Windows a named pipe that a file in the folder names), and a report goes to each of them. A tool call may hold secrets, so it never reaches the disk; without a follower it goes nowhere. A report removes the socket of a follower that ended without removing it and gives up on one that takes nothing for 1 s; a follow deletes the recordings (`*.jsonl`) of earlier versions. The folder is the user's state folder without `XDG_STATE_HOME` plus `activity/` (Linux: `~/.local/state/oxolotl/activity/`), because Orca's plugin worker sees only HOME, LANG and PATH while the agents' terminals may set the variable | yes |
| `work` | Logic | Derived dimensions (delivery, maturity, progress, blocked, disposition), `check`, frontier, and the changes of the work store: new todos, done, move and delete with the references they keep sound | yes |
| `pipeline` | Logic | Plans runs of stories, bugs, todos and debts as task graphs, one run per group of independent items on a parallel start and one item after another within a run, starts a verify-only run, renders each step's brief and starts a single agent session on an item, advances a run after a verify (ADR-0012), defers an item with an end report and merges its branch (`docs/domain-model.md`, "Runs") | yes |
| `scale` | Logic | Size and risk of the project (`skills/oxo-stage/size-scale.md`): checks `size` and `risk`, proposes stages from size and risk (the single source of that mapping) and the factory decision, and warns of growth beyond the guide values | yes |
| `stages` | Logic | Checks the selected stages and derives progress and effective skills from project settings and document and decision records | yes |
| `evolution` | Logic | The settings `evolution` and `autonomy` and the start of a coach session they ask for, with the autonomy level in its prompt, by the user or after a merge, never while a candidate or proposal waits (`docs/evolution.md`, "Trigger and autonomy"); the candidate gate (`docs/evolution.md`, "Rights"): each candidate of a step that exists, with exactly one change and the proposal named after its step, and a well-formed history and rounds file of a level-3 series; the canaries that run, which give a share of a step's items the candidate (`docs/evolution.md`, "Measuring a candidate") | yes |
| `agent-focus` | Logic | Which work item each agent session of the host works on: per turn, from the agent starting to work until it waits again, the first item a tool call names by its whole id, as `oxo show <id>` or a write command does; kept in memory | yes |
| `runner.orca` | Logic | Orca as foreign service: runs with a new worktree or in a checkout, tasks, single agent sessions in a workspace or a new worktree, the installed agents it starts, coordinator launch and whether its terminal is closed, steps and coordinator to Orca agents, task lookup by item id, the newest run listing an item in its objective, adding tasks to a run (`docs/domain-model.md`, "Runs"); the task commands of the run facade (ready tasks, start a worker, wait for workers' news, finish a task, ask the coordinator) as `orca orchestration` calls from the calling agent's own terminal; which of the agent catalog's agents Orca starts and its default agent; session observation through Orca's host API in the plugin worker (`agents.list`, `terminal.list`, `terminal.read`, `terminal.focus`, and the event `agent.status.changed`) | yes |
| `agent-catalog.builtin` | Logic | What oxolotl knows of the agents it starts, claude, codex and agy, for any runner: aliases, skill folders and instructions file, the models and efforts to offer, skill syntax, and reading usage and typed user messages from their session files. The runner, `pipeline`, `cli` and `plugin-worker` take it through `agent-catalog.contract`; the composition roots wire it | yes |
| `migration.rqm` | Logic | Plans the one-time lift of a project from the earlier rqm format into the work store (`docs/domain-model.md`, "Changes against the earlier rqm format"); pure, `cli migrate` reads and writes the files | yes |
| `work-store.markdown` | Data | Work items and debt as Markdown with frontmatter; stored facts only; writes, moves and deletes their files, watches its folder for `watch` of the contract, and asks `run-checkouts` which records are uncommitted and commits them for `uncommitted` and `commit`. It alone knows the files: the contract hands out ids and a record's `location`, the place the user changes it, which this adapter fills with the file relative to the project folder; outside it, code only shows or opens a location (`test/architecture/record-files.test.ts`) | yes |
| `work-store.github` | Data | Reads and writes GitHub Issues, including their native parent, blocker and closure facts. Uses issue URLs as record locations, and reports unreadable issues to check. The CLI and plugin worker select it from the project settings. The map refreshes on demand, and at the saved interval when the most recently updated issue changed. A marker under the common Git directory announces local writes to the editor and invalidates the 60-second snapshot used by `oxo debts --path`. See [API facts](github-facts.md). | yes |
| `document-store.markdown` | Data | Documents and decisions in the configured documentation tree. Resolves references and reads document kinds, including the North Star in the Git root, and decision categories for the stages | yes |
| `product.model` | CrossCutting | The product name and everything derived from it: CLI name, ProjectContext file, config folder, plugin id (see "Product name") | yes |
| `project-settings.json` | Data | `.oxolotl/oxolotl.json`, `.oxolotl/pipelines/*.json`, `.oxolotl/steps/*.md` and the candidates, proposals and history under `.oxolotl/evolution/` (see "Project settings") | yes |
| `run-reports.git` | Data | The report of an item's run, `.oxolotl/runs/<id>.md` where the run works: the verifier's findings, read and saved with the end report of a deferred run, committed alone on its branch | yes |
| `run-checkouts.git` | Data | Git for runs: the project's current branch, uncommitted item files, the commit of `review: required` where a run works, the merge of a run's branch, and per run a record of its coordinator's terminal, checkout and branches (see "Run records") | yes |

## Model suggestions

The composition roots pass the user’s `models.json` location to `agent-catalog.builtin`.
Its `ModelCatalog` reads a discovery `ModelSource` on each request and overlays a configuration
`ModelSource` by model ID. An absent catalog uses built-in entries. An empty catalog stays
empty. Invalid files raise `ModelCatalogError`. The UI facade passes suggestions to both hosts.

- Codex reads `models_cache.json` in `CODEX_HOME` or `~/.codex`. Only entries with visibility
  `list` contribute their slug and supported reasoning levels.
- Claude reads the most recently fetched `cache/model-catalog/*-cc.json` in `CLAUDE_CONFIG_DIR`
  or `~/.claude`. Main models supply the levels of their family aliases. A cache from another
  account may be newer than the active one. The adapter does not read credentials.
- Other agents use the built-in entries when available and can take suggestions from
  [the user file](../README.md#model-suggestions).

## GitHub work store

Set `"work": {"tracker": "github"}` in `.oxolotl/oxolotl.json`. Git's `origin` identifies the
repository and issue IDs use `#<number>`. A string such as `"reqs/"` selects a local folder.
Omitting the work key selects the local `reqs/` folder.

The issue title supplies the record title. Put the Markdown body, including any criteria and
indented verdict lines, before the optional facts block. The block is a single HTML comment at
the end of the body with `<!-- oxolotl` and `-->` on their own lines.

```markdown
## Acceptance criteria

- [x] Invalid references appear in check
  - evidence: Offline CLI test

<!-- oxolotl
review: required
refs: [docs/guide.md]
pays: #25
-->
```

The block uses the local store's flat frontmatter syntax. Write each fact once, using
`key: value` for a single value and `key: [one, two]` or indented list lines for a list.
Facts are type-specific. Type, parent and blockers come from GitHub relationships and issue
metadata. GitHub's closing reason can override delivery or disposition. Issue creation uses an
enabled type of the corresponding name where available, with a matching label as the fallback.
If a write is interrupted after some steps succeeded, the CLI reports the changed issue and
how to finish the write.

Set `"work": {"tracker": "github", "close": "pr"}` to let GitHub close delivered issues through
the PR. `oxo status --to-close` prints closing lines for delivered open issues whose build or
verification commit is on the current branch and outside the default branch's history. Fetch
`origin` before generating the list. The default `"close": "oxo"` closes issues on delivery.

## Product name

"oxolotl" is the product name. The code names it in exactly one place,
`src/cross-cutting/product.model/`, which exports the name and everything derived from it:

- `name`: `oxolotl`
- `cliName`: the CLI binary, `oxo`
- `settingsExtension`: the extension of the settings files, `.json`
- `contextFile`: the ProjectContext file, `.oxolotl/oxolotl.json`
- `formerContextFile`: where the ProjectContext file lay before, `oxolotl.json` at the project root
- `configDir`: the folder for pipelines and run reports, `.oxolotl/`
- `pipelinesDir`: the folder of the pipeline files, `.oxolotl/pipelines/`
- `stepsDir` and `stepExtension`: the folder and extension of the step files, `.oxolotl/steps/`, `.md`
- `evolutionDir`, `coachBriefFile`, `candidateStepsDir`, `proposalsDir`, `proposalExtension`, `evolutionHistoryFile` and `evolutionRoundsFile`: the folder of evolution `.oxolotl/evolution/`, the project's own coach brief `coach.md`, which replaces the bundled one, its candidate steps `steps/`, the proposals `proposals/<name>.md`, `history.md` and the rounds of a level-3 series `rounds.md`
- `runReportOf(item)`: the report of an item's run, `.oxolotl/runs/<id>.md`
- `runConfigSection`: the section of the local git config for run records, `oxolotl-run`
- `pluginId`: the id in Orca's plugin manifest
- `editorExtension`: the file type of the plugin's editor, `.oxo`
- `editorMarker`: the marker file whose opening shows the editor, `.oxolotl/plugin.oxo`
- `readHookBinOf(agent)`: the binary of an agent's read hook, `oxo-read-hook-<agent>`; `package.json` lists one per file under `src/host/read-hooks/`

No other file in `src/` writes the name or one of these paths as a literal; the architecture test
fails on any other occurrence. `package.json` and the Orca plugin manifest cannot import the
model, so a test compares them with it. Docs write the name out, so they stay readable.

A rename touches the model, `package.json`, the plugin manifest and one replace across `docs/`
and `README`.

## Run records

A run names no worktree and no base branch to its runner afterwards, so `run-checkouts.git`
remembers them in the local git config under `oxolotl-run.<runId>`: `checkout`,
`coordinator` (the runner's handle of its terminal), for a run with a worktree `branch` and
`base`, `builds` (JSON: each planned build task with its item and the commit at the item's first
build dispatch, null before it, from which the end report compares the test files), and one
`canary` value per task created while a canary ran on its step, `<task id> <step>
<since> candidate|live`, which the end report names. `start` (JSON: the runner's name, the items,
the pipeline and the start time) comes last and tells the views about runs they did not start. Every worktree of the clone shares the records, no commit carries them, and they may be
lost: `run merge` then refuses the run, and its branch is merged by hand.

The pipeline validates `hooks` from the project and the user's settings before creating any run.
All hosts share the personal `settings.json` of `user-settings.json`. **A project hook starts actions
on every computer that starts a run of the project.** The run record freezes both lists together
under `hooks`, with the checkout, branches, merge gate and last item. The pipeline emits
`run.started` once the coordinator starts, then `item.ended` and, on completion of the last item
or on stop or deferral, `run.ended`.

For each matching action, `run-checkouts.git` claims a directory under the common Git directory's
`oxolotl/actions/` by run, transition and position in the matching list. Repeated calls leave
existing claims alone. A detached process feeds the event to the command on stdin and publishes
its result by rename. For an agent hook, the host worker uses the runner's single-session launch
to open the event's checkout with the hook's agent setup, prompt and event. The session reports
through `run hook-result`. A launch refusal is a failed action with its reason. A session that
closes without reporting is aborted. An agent that changes files sets `wait: true`.
A detached batch starts an event's waiting hooks in sequence and records
a marker when a wait expires. `run wait-hooks` can observe the batch across coordinator calls.
`run actions` and the Runs page read these local records even after the run ends. Without a result
or a timeout marker, an action shows as running while the process lives and aborted when it is
gone. Failure output and exit codes stay local. The committed report contains no hook outcomes.

The worker points of a run (`docs/domain-model.md`, "Runs") lie beside its record, as one JSON
`point` value each under `oxolotl-run-points.<runId>`. The section is separate, so reading the
records of all runs loads no free text.

- A worktree starts from the branch the project's checkout has checked out; a checkout without a
  branch is refused, and so are item files that differ from the last commit.
- A run **works** while a worker holds one of its tasks, or a task is open and the coordinator's
  terminal is open. `run merge` refuses a working run, and `run start --no-worktree` a second
  working run in the same checkout.
- `run merge` merges in the checkout that has the base branch checked out. It tries the merge
  first without touching that checkout, so a conflict changes nothing.
- A run without a worktree commits `review: required` together with whatever else is pending in
  those item files.

## Project settings

`project-settings.json` reads two kinds of JSON file in the project, with `JSON.parse` and no
package, and the step files with their plain `key: value` frontmatter, so the plugin runs without
`node_modules`. A file that is no valid JSON fails with its path, the parser's reason and
"Fix the file."

- `.oxolotl/oxolotl.json` is the ProjectContext of the domain model. oxolotl reads
  `work` (a local folder or tracker, defaulting to `reqs/`), `docs` (defaulting to `docs/`),
  `stages`, the optional `decisionPreference` (`much` or `little`) and, for the briefs,
  `verify`, `principles` and `skills`, and the optional `language`. The `skills` object maps purposes such as
  `story` and `verify` to skill names; a purpose without a key has no skill, an unknown key fails.
  A missing settings file fails every command with "Run init". A missing required key names
  itself and an example. While an `oxolotl.json` still lies at the project root,
  oxolotl reads neither file: every command that needs the settings, `check` and `init` among them,
  fails with its path and the next step, `git mv oxolotl.json .oxolotl/oxolotl.json`.
- `oxo init` writes `work`, `docs`, `stages`, `verify`, `principles` and `skills`, and the
  starter pipeline `default` with the steps `build`, `verify` and `fix`, each only where no file
  exists. Without flags it keeps existing supported settings. Fresh projects use a
  local work store under `reqs/` and start with empty stages, gates, principles and skill
  mappings; until a mapping replaces them, every stage runs the bundled skill `oxo-stage` with its
  number and shaping runs the bundled `oxo-shape`. The operator discovers available skills and
  proposes mappings in `oxo-setup`, which a rerun limits to the mapping when the user asks only for
  that. It passes the
  approved changes to init with one `--map <purpose>=<skill>` per entry. Init removes the
  former skillset selection from existing project settings and a mapping `stage-<n>` that names
  the stage's former bundled skill (such as `stage-sizing` for stage 2), and preserves every
  other skill mapping unless explicitly updated. Setup with `--tracker github` checks the GitHub remote `origin`
  and a token from `GITHUB_TOKEN` or `gh auth token` before saving `"work": {"tracker": "github"}`.
- `oxo init` maintains a marked block in `AGENTS.md` with pointers to project guidance, the
  operator skill and the configured gates. It appends `@AGENTS.md` to the project instructions
  file of each installed agent that needs a
  pointer. If the runner cannot list installed agents, init reports that on stderr and skips the
  pointers. It copies the package's `skills/` files into
  each distinct pipeline agent skills folder and lists every destination in its output
  (`installedSkills` with `--json`). It removes the copies of the former bundled skills
  `stage-*`, `map-skills`, `override` and `create-pipeline` from those folders and lists them (`removedSkills` with `--json`);
  a skill of the same name whose `SKILL.md` matches no released version is the user's and stays.
  The bundled skills are `oxo-operator`, `oxolotl`, `oxo-setup` (with the skill mapping), `oxo-shape` and
  `stage`. `oxo-operator` is the one the model may invoke on its own: it answers questions about
  oxolotl's flows from its bundled `concepts.md` and about the project's state from `oxo` and the
  end reports, both without changing anything, and on the user's request carries out a direct
  change (`direct-change.md`) or creates a pipeline (`new-pipeline.md`); for setup or a stage
  it points to `oxo-setup` or `stage`. Starting a bundled operator from the plugin refreshes
  the chosen agent's copies. Rerun init after an update to refresh every pipeline agent's copies.
- `.oxolotl/steps/<id>.md` defines one step: a frontmatter between two `---` lines with `kind`
  (`build`, `verify` or `fix`) and optional `purpose`, `agent`, `model` and `effort`, then the brief
  template with the placeholders `{id}`, `{story}`, `{refs}`, `{principles}` and `{verify}`;
  `{story}` is the item of the task, whatever its type. oxolotl appends to every brief only the
  protocol: how to read the item and how the step of its kind records its result. What the step
  does and how carefully (asking the user, reviewing against the principles, resolving findings)
  stands in the template alone. `purpose` names the purpose of `skills` whose skill the brief
  starts, such as `review`; a value outside the purposes an agent starts without a user (`cut`, `story`, `bug`,
  `verify`, `review`, `fix`) fails with the file, the value and those purposes. A build or fix step starts the item's own `skill` first. Without `purpose` the
  step keeps the choice by kind: a build step the item's skill or the mapping of its type, a verify
  step `skills.verify`, a fix step `skills.fix`. The starter step `verify` names `purpose: verify`.
- `.oxolotl/pipelines/<name>.json` composes one pipeline from steps: `coordinator` (`agent`,
  `model`, `effort`, all optional), `steps` (each `{"step": "<id>", "deps": [...]}`), `fix`
  (`{"step": "<id>", "rounds": <n>}`, the number of fix rounds after `unmet`, which a verdict
  `changes` gives too; optional: without it the pipeline has no fix rounds, and `run advance`
  answers `limit_reached` at the first `unmet`) and `merge` (`"auto"` merges the run's branch
  once every item is verified, or with `skills.merge` has the coordinator start that skill;
  `"human"` leaves it to the user; required). The coordinator starts `skills.coordinate` at the
  start of its brief. A run without
  `--pipeline` follows the pipeline its items name, else `default`; a project without any pipeline file fails with "Run init". A
  pipeline file with the former key `roles` fails
  with the steps to migrate it, one with the former key `gates` names `merge` in its place.
  Pipelines stay out of the ProjectContext, which holds judgements,
  not flow.
- In `.oxolotl/oxolotl.json`, `language` is a text such as `de`, `verify` maps each label to its
  command (`"verify": {"test": "npm test"}`), `principles` is a list of texts, and the optional
  `tests` is a list of globs that name the project's test files.
- `size` and `risk` of `.oxolotl/oxolotl.json` pass through Data as written, and `logic/scale` decides
  their validity, so `check` reports a wrong value instead of stopping on it. `evolution` and
  `autonomy` pass through the same way to `logic/evolution`. A `.oxolotl/oxolotl.json`
  with the former key `gates` fails and names where the merge gate went.

A host of the facade hears the work store's changes through `watch` of its contract, and watches
`.oxolotl/oxolotl.json`, the pipeline files `*.json` and the step files `*.md` next to the work store
itself: a change of any posts `work.changed`. A pipeline or step folder that appears later is
watched from the next renewal of `work.watch`.

Whether a pipeline is valid (every step and dep it names exists, `steps` lists build and verify
steps and `fix` names a fix step, and step ids are unique and unlike a fix round's) is decided in
`logic/pipeline`, not in Data; Data rejects only a file of the wrong shape.

## Contracts between the parts

- **CLI JSON** is the only versioned contract (ADR-0009), guarded by snapshot tests.
- **Editor and worker** talk through `plugin.request`, and the worker tells the editor of
  changes through `panels.post` (`src/host/ui-facade.contract/`, `events`); internal, ships
  together, unversioned. Every request names the editor's project folder. An editor on an empty
  marker file asks `project.focused` for it when it opens, and again only when it is on screen
  while the focus names another workspace, because Orca keeps the editors of other projects open.
  Orca's request budget counts all editors together, so an editor paces what events make it ask and
  asks only while it is on screen (`src/host/plugin-ui/paced.ts`).
- **oxolotl and Orca** meet at Orca's plugin API (the worker's host calls, the editor's frame)
  and at Orca's CLI (`orca-ide` from the worker); what oxolotl relies on is in
  `docs/orca-facts.md`.

## CLI in a run

Every brief of a run or a single agent session tells its agent to call the CLI (`built`,
`verified`, `run advance` and the like). `logic/pipeline` writes the command the host hands it
(`cli` in `RunsDependencies` and `SessionsDependencies`); `src/host/cli-invocation/` decides it:

- The plugin worker brings the CLI as sources in the plugin folder and needs no installed one:
  `env ELECTRON_RUN_AS_NODE=1 "<process.execPath>" "<plugin folder>/src/host/cli/main.ts"`, with
  Orca's own runtime (`docs/orca-facts.md`, "Plugin CLI in an agent's terminal"). This command
  needs a shell with `env`, such as Git Bash on Windows. The plugin writes Windows path separators
  as `/` and quotes both paths to preserve spaces. It refuses a double quote, `$`, a backtick or
  a remaining backslash inside either path.
- The CLI writes itself the way it runs: the built npm package as `oxo` on `PATH`, so a run
  that `oxo run start` starts keeps calling `oxo`; run from its sources, the same
  command as the plugin's with its own runtime. A fix round that `run advance` adds therefore
  calls the CLI the way the run's coordinator called it.

## Runner of a CLI call

`src/host/runner/` picks the runner of a CLI call and of an agent hook from the terminal it runs in: `HC_TERMINAL_ID` set
means a terminal of the herdr app (`runner.herdr` over `task-graph` and `run-store.json`),
`ORCA_TERMINAL_HANDLE` set an Orca terminal (`runner.orca`); herdr goes first, as a herdr
terminal opened inside Orca inherits Orca's variables. Elsewhere every runner call refuses with
`no_runner`, naming both: a run start exits 1, `oxo init` skips the agent pointers. The plugin
worker always binds `runner.orca`. Tests run as in an Orca terminal (`vitest.config.ts`); a
test of another runner sets the variables itself.

### Adding a runner

1. Add its vendor to `vendorBrands` in `test/architecture/brands.ts`, and write what it was
   measured to do into `docs/<runner>-facts.md`.
2. Create `src/logic/runner.<runner>/`. A runner with a task graph of its own implements
   `runner.contract` by forwarding; one that only supervises agents implements
   `agent-sessions.contract` and leaves the run facade to `task-graph`, as `runner.herdr` does.
   Read usage and user messages through `agent-catalog.contract`, never by an agent's name.
3. Give the adapter a fake of the runner's CLI under `test/` and register it in
   `test/logic/runner-contract.test.ts`; the coverage test there fails until it is.
4. Teach `runnerFor` in `src/host/runner/index.ts` the variable that names the runner's terminal,
   and extend the refusal `no_runner` so it names the new runner too.
5. Keep product names out of `oxo --help` (`test/cli/help.test.ts`) and import the adapter only
   from a composition root (`test/architecture/layers.test.ts`).

## Agent adapter

The agent adapter of the domain model is split by purpose: mapping steps and the coordinator to
Orca agents is part of `runner.orca` (steps name their agent in the step file, the coordinator in
the pipeline file); one without `agent` gets the default agent of the runner, which
`runner.orca` sets. Through `agent-catalog.contract`, the agent catalog resolves agent
aliases, supplies project and user skill locations for setup, the model offers of the editors, and
formats skill invocations for run briefs; it also reads an agent's session files for the usage of
a finished task. The read hooks are Host scripts, one per agent,
on the agent's event for reading a file: Claude Code on `Read` (release 1); Codex on `Bash`, parsing
the paths from the command, because it reads through the shell; agy on `view_file` (CLI only,
per a forum report). Each hook lives in `src/host/read-hooks/<agent>.ts`, runs
`oxo debts --path <file> --json` of the same install and words the context for its agent.
Claude Code's hook runs on `PostToolUse` with matcher `Read` and returns
`hookSpecificOutput.additionalContext`; a failing CLI leaves the read without context, exit 0.

### agent hooks

`oxo init` sets up oxolotl's own hooks in each agent of the pipelines and each installed agent,
as `hooksOf` of the agent catalog describes them: the project file of the agent's hook settings
and per hook its event, matcher and command. claude reads `.claude/settings.json` and gets the
read hook (`PostToolUse`, matcher `Read`) and the activity hook (`PostToolUse`, every tool);
codex reads `.codex/hooks.json` in the same format and gets the activity hook; agy runs no hooks.
Init keeps an existing hook's matcher and updates its command to use the current install. The
npm package uses the hook binaries on `PATH`. The plugin runs its bundled hook sources with its
runtime, like the CLI. Init lists each hook an agent lacks as missing. Codex requires trust for a
new or changed hook definition (`docs/herdr-facts.md`).
That codex reads `.codex/hooks.json` of the project is taken from the paths its binary names
(codex-cli 0.174.0, 2026-12-08), not measured in a session.

## Target: exchangeable runner and portable views

The components the features `exchangeable-runner` and `portable-views` add or change (ADR-0013,
ADR-0014); only the agent catalog is built in part, and the builder's story may refine a name. Picture:
[exchangeable-runner.svg](architecture/exchangeable-runner.svg).

| Component | Layer | Purpose |
| --- | --- | --- |
| `runner.contract` (run facade) | Logic | Behind the `oxo run` commands the coordinator and the workers call: ready tasks, start a worker, wait, finish, ask. A runner that keeps a task graph of its own takes them as they are; one that only supervises agents gets them through `task-graph`. The type `RunFacade` names these commands; `test/logic/runner-contract.ts` is their contract test suite, and `test/logic/runner-contract.test.ts` runs it for every folder `runner.*` and for `task-graph` (built) |
| `agent-sessions.contract` | Logic | The primitives of a runner that only supervises agents: start an agent session, type text into it, read the states of sessions afresh (working, idle, blocked, ended, with a turn count), wait for their news, create a worktree (built) |
| `task-graph` | Logic | The task graph of a run on a runner that only supervises agents: ready tasks, deps, failure that keeps dependents pending, turning the runner's news of a worker into its task's outcome for `oxo run wait`; shared by every such runner, so the contract tests hold the same rules on each. Each wait reads the session states afresh, so dropped news loses nothing: a session that ended fails its task, one that pauses without a report is `blocked` once per pause (built) |
| `run-store` | Data | The tasks, the worker session of each started task and the news for the coordinator of `task-graph`'s runs, one JSON file per run (`run-store.json`). Its folder is `<git common dir>/oxolotl/runs/`: shared by the project and every worktree of its runs, and outside the tracked files; the composition root of a runner that only supervises agents passes it. Each update holds a lock file `<run>.lock`, as coordinator and workers write from processes of their own (built) |
| `agent-catalog.contract` | Logic | What oxolotl knows of the agents it starts: skill folders, models, skill syntax, reading usage and user messages from an agent's session files (built, `agent-catalog.builtin`), and oxolotl's own hooks of each agent, which `oxo init` sets up (read hook, agent activity; built) |
| `session-observation.contract` | Logic | The agents and terminals of a host and their states, for the map, the live view, the single sessions and the status bar: agents and open terminals of a workspace, a terminal's newest lines, focus a terminal, hear state changes (built, `runner.orca`, `runner.herdr`) |
| `runner.orca` | Logic | Orca as runner with a task graph of its own: forwards the run facade to Orca's runs, tasks and coordinator wake-ups; implements session observation through Orca's host API (built) |
| `runner.herdr` | Logic | The herdr desktop app as runner that only supervises agents, through herdr-core (`hc`): `createHerdrSessions` implements `agent-sessions.contract` (a worktree by plain git under `~/.herdr/worktrees/<repo>/`; a worker as `hc run --no-notify` child of the coordinator's terminal, the coordinator and single sessions with `--no-parent`, each in a tab of its own in the space of the starting terminal, or the one named by its `oxo.space` label as the views' server carries it, labelled `oxo.agent`, `oxo.model`, `oxo.effort`; states from `hc get`; waiting through `hc wait --children any`), and `createHerdrRunner` answers the run facade through the shared `task-graph` the composition root wires over these sessions. Usage and user messages of a task come from the session file of its worker, found by the agent catalog in the terminal's folder since its start, whose first prompt is the task's brief; `hc`'s own text (`<hc …>` tags) does not count as typed. Starts claude and codex. `createHerdrSessionObservation` implements `session-observation.contract` for the agents of the app's spaces (`hc ls --label herdr.space=<id>`, `hc get`, `hc read`, `hc events`); bringing a terminal to the front comes from the host binding `herdr-app`. Runner and observation read an agent's status from herdr-core in one place, `status.ts` (built) |
| `ui-facade` | Host | Runs in `oxo ui` as in Orca's plugin worker, composed there from the same contracts (built) |
| transport | Host | How views send requests and receive events: Orca's plugin channel (`plugin.request`, `panels.post`) and HTTP on one local address with a token, served by `oxo ui` |
| host contracts | Host | `workspaces.contract`, `ui-state.contract` (entries of JSON per project folder), `user-settings.contract` and the optional `navigation` and `status`; each optional one reports whether the host has it. Orca implementations: `workspaces.orca` from Orca's workspace API, `ui-state.orca` in `orca.storage` under the keys `<entry>:<project folder>` of earlier releases, `user-settings.orca` from the plugin settings, navigation through `terminal.focus` and `editor.open`, status through `statusBar.update`. `oxo ui` reports no status; in a terminal of the herdr app it takes workspaces, session observation and navigation from `herdr-app`, elsewhere the project's folder as the one workspace, no observed agent and no navigation. For a host without storage, `ui-state.json` keeps one file per project folder in the user's state folder (Linux: `$XDG_STATE_HOME/oxolotl/`, else `~/.local/state/oxolotl/`) and `user-settings.json` reads and writes one file in the user's config folder (Linux: `$XDG_CONFIG_HOME/oxolotl/settings.json`, else `~/.config/oxolotl/settings.json`), and beside it, without regard to `XDG_CONFIG_HOME`, `runs.json` with the worktree choice per project, which every host and the CLI read; macOS and Windows use their application data folders (built) |
| herdr app mod | Host | Native views over `oxo ui`. Work offers List and Board. The Board shares columns, groups, moves, starts and merges with the HTML editor through `native/board.ts`. The pane owns the five-second undo timer, so closing the tab cancels a pending start |
| `herdr-app` | Host | The herdr app as host of `oxo ui` (`docs/herdr-facts.md`): installs the mod, whose pane runs one server per space, labelled `oxo.space` and `oxo.installation`, and replaces a server started before the last `oxo init`, names the server in its terminal's labels, and binds the app's spaces as workspaces (the root of the repository of the space's folder, `herdr-app ls` and `status`), the observation of herdr-core's agents, which the composition root takes from `runner.herdr`, with `agent.focus` to bring a terminal to the front, and navigation (`agent.focus`, the Changes panel as source control, and `tab.new` to open files in `vi`); `splitBeside` opens the companion beside a session's pane (built) |
