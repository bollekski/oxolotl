# CLI JSON

The output of every command with `--json` is oxolotl's only versioned contract (ADR-0009).
Agents, skills, hooks and scripts read it; snapshot tests under `test/cli/` guard it.

## schemaVersion

The JSON is the same in every language: keys, enum values and `message` texts are English.
Output without `--json` is for people and no contract. It speaks German when the first non-empty
of `LC_ALL`, `LC_MESSAGES` and `LANG` names German (such as `de_DE.UTF-8`), else English; enum
values such as `story` or `built` stay English in it.

Every JSON output carries `schemaVersion`, an integer that started at 1. Each command counts its
own.

- Adding a field or an enum value keeps the version: readers ignore what they do not know.
- Removing or renaming a field, changing its type or changing its meaning raises the version by 1.

A change to a snapshot under `test/cli/__snapshots__/` is a change to this contract: update this
document with it, and raise `schemaVersion` when the rule above asks for it.

Decided as compatible on 2026-11-25, with every version kept: `items[].delivery` of a todo in
`status` and `next` changed from null to a delivery value, and `check` no longer reports the rule
`tick-without-verified`, since the builder ticks. Likewise on 2026-12-05: `check` no longer reports
`stage-without-skill`, since a stage without a mapping runs its bundled skill.

## init

`oxo init --json` prints the project settings file relative to the Git root.
Repeat `--map <purpose>=<skill>` to update individual skill mappings. The operator proposes
these mappings from available skills and passes the approved changes to init.
`installedSkills` lists each skill file written by this invocation and `removedSkills` each
removed file of a former bundled skill. `written` lists the files init wrote. Project paths are relative to the Git root. Installed
pane files use absolute paths. `hooks` lists each of oxolotl's hooks set up
in an agent (`hook` is `read` or `activity`, `file` relative to the Git root); `missingHooks`
lists each hook an agent lacks, with the `reason`. `pane` is null, except in a terminal of a host
whose own pane shows the views and which init installed and the host checked: then `folder` names
where the pane's files lie (`docs/components.md` names the hosts). When the host's
check refuses the pane, init exits 1 with the host's words on stderr.

```json
{
  "schemaVersion": 1,
  "file": ".oxolotl/oxolotl.json",
  "installedSkills": [".claude/skills/oxo-stage/SKILL.md"],
  "removedSkills": [".claude/skills/stage-sizing/SKILL.md"],
  "written": [".claude/skills/oxo-stage/SKILL.md", ".oxolotl/installed-skills.json", ".codex/hooks.json"],
  "hooks": [
    { "agent": "codex", "hook": "activity", "file": ".codex/hooks.json" }
  ],
  "missingHooks": [
    { "agent": "codex", "hook": "read", "reason": "no read hook exists for this agent yet" }
  ],
  "pane": null
}
```

## skills remove

`oxo skills remove --json` returns the paths of deleted skill files, relative to the Git root.

```json
{ "schemaVersion": 1, "removed": [".claude/skills/oxo-stage/SKILL.md"] }
```

## status

For an issue-tracker project, each `items[]` entry also includes `record` with the stored fields
and numbered criteria from `show`, including verdict lines. IDs are `#<number>`. A native
completion adds `completed: true`, including in `todo list --all`. Status and
frontier use the issue's native closing reason when it declares the work completed or won’t fix.


`oxo status --json` prints the selected project stages and the work tree of the project in the
current folder.

```json
{
  "schemaVersion": 4,
  "size": "xs",
  "risk": "low",
  "proposedStages": [1, 2, 3],
  "factory": "no",
  "growth": {
    "size": "xs",
    "epics": { "count": 1, "limit": 0 },
    "features": { "count": 4, "limit": 3 }
  },
  "stages": [
    { "number": 1, "reached": true, "effectiveSkill": { "name": "north-star-brief", "source": "map" } },
    { "number": 2, "reached": false, "effectiveSkill": { "name": "stage", "source": "bundled", "stage": 2 } }
  ],
  "items": [
    {
      "id": "release-1/010-alpha/020-built",
      "type": "story",
      "title": "Built story",
      "parent": "release-1/010-alpha",
      "blockedBy": [],
      "delivery": "built",
      "delivered": true,
      "awaitsReview": false,
      "maturity": null,
      "due": null,
      "done": null,
      "disposition": null,
      "blocked": [],
      "progress": {
        "units": { "open": 0, "built": 1, "verified": 0, "unmet": 0, "accepted": 0 },
        "criteria": { "ticked": 0, "total": 1 }
      }
    }
  ],
  "debts": [
    {
      "id": "debt/flaky-parser",
      "title": "Flaky parser",
      "size": "M",
      "state": "open",
      "trigger": ["read", "plan"],
      "delivery": "open",
      "delivered": false,
      "awaitsReview": false
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 4. Version 3 also carried `gates`, the review and merge gates derived from the risk. Version 2 used `stages` for the size proposal. Version 1 also carried `items[].file`, the file of the item. |
| `size` | string or null | `size` of `.oxolotl/oxolotl.json`: `xs`, `s`, `m`, `l`, `xl` or `xxl` (`skills/oxo-stage/size-scale.md`); null without it. |
| `risk` | string or null | `risk` of `.oxolotl/oxolotl.json`: `low`, `medium` or `high`; null until the project assessed it. |
| `proposedStages` | array of integers or null | The stages size proposes, ascending, such as `[1, 2, 3, 6]`. Null without `size`. |
| `stages` | array | The selected stages in project settings order. Empty without a selection. |
| `stages[].number` | integer | Stage number from 1 through 6. |
| `stages[].reached` | boolean | Whether all records required for the stage exist. |
| `stages[].effectiveSkill` | object | The skill's `name` and `source`: `map` when the project's mapping `skills.stage-<n>` names it, else `bundled` for the bundled skill `oxo-stage`, which adds `stage`, the stage number it starts with. |
| `factory` | string or null | The factory decision the size proposes: `yes`, `no` or `user-decides`; null without `size`. |
| `growth` | object or null | The work tree against the guide values of the size, once it holds more epics or features than they allow; null without `size` or within them. `check` warns of the same growth. |
| `growth.size` | string | The size whose guide values the tree exceeds. |
| `growth.epics`, `growth.features` | object | `count`: the epics or features of the work tree; `limit`: the guide value of the size, null where it sets no bound. |
| `items` | array | Every work item, each parent before its children, siblings ordered by id. |
| `items[].id` | string | Path of the item under the work store without `.md`. |
| `items[].type` | string | `epic`, `feature`, `story`, `bug` or `todo`. A todo lies in the top-level `todos/` and has the parent null. |
| `items[].title` | string | The H1 of the item. |
| `items[].parent` | string or null | Id of the item it lies under; null on the top level. A bug in `<id>/bugs/` has the parent `<id>`. |
| `items[].blockedBy` | array of strings | `blocked_by` of the item as written, in its order, met targets included. Empty without the key. Unlike `blocked`, it neither inherits nor drops a met target. |
| `items[].delivery` | string or null | For story, bug and todo: `open`, `built`, `verified`, `unmet` or `accepted` (`docs/domain-model.md`, "Derived dimensions"). Null for epic and feature. `accepted` is part of the contract but not derived yet. |
| `items[].delivered` | boolean or null | `built` without `review: required`, `verified` or `accepted`; also a done todo without `review: required`. Null for epic and feature. |
| `items[].awaitsReview` | boolean or null | `built` with `review: required` and no verdict. Null for epic and feature. |
| `items[].maturity` | string or null | For epic and feature: `cut` with a story or feature below, else `raw` (bugs alone leave it `raw`). `specified` is part of the contract but not derived yet. Null for story, bug and todo. |
| `items[].due` | string or null | For a todo, `due` as `YYYY-MM-DD`: the day from which it is due. Null for a todo without `due` and for every other type. |
| `items[].done` | string or null | For a todo, `done` as written once it is done. Null for an open todo and for every other type. |
| `items[].disposition` | string or null | `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`, from the item or else from its nearest ancestor that has one. Null if none has. |
| `items[].blocked` | array of strings | Ids from `blocked_by` of the item and its ancestors whose target is neither delivered nor `wontfix`, the item's own first, each once. Empty when the item is not blocked, and always empty for a `wontfix` item. An epic or feature counts as delivered once every story and bug below it is delivered or `wontfix`; without any, it blocks. An id the work store does not know keeps blocking. |
| `items[].progress.units` | object | Number of stories and bugs at or below the item per delivery value, one key per value. A story or bug counts itself; a `wontfix` one counts nowhere. |
| `items[].progress.criteria` | object | `ticked` and `total` criteria of those stories and bugs. |
| `debts` | array | Every debt under the top-level `debt/` whose `state` is `open` or `accepted`, ordered by id. Paid and superseded debts stay in the store but are left out, and so is a debt that a delivered story or bug names in `pays`. Debts are no work items and never appear in `items`. |
| `debts[].id` | string | Path of the debt under the work store without `.md`, such as `debt/flaky-parser`. |
| `debts[].title` | string | The H1 of the debt. |
| `debts[].size` | string or null | `S`, `M` or `L`; null without `size`. |
| `debts[].state` | string | `open` or `accepted`. |
| `debts[].delivery` | string | As `items[].delivery`. |
| `debts[].delivered` | boolean | As `items[].delivered`. |
| `debts[].awaitsReview` | boolean | As `items[].awaitsReview`. |
| `debts[].trigger` | array of strings | Any of `read`, `plan`, `merge`, `release`, `review` (`docs/domain-model.md`, "Debt"), as written; empty without `trigger`, which `check` reports. |

A value in `size`, `risk` or `stages` that `check` reports as an error makes the
command exit 1 with the file and the key on stderr.

Without `--json` the command prints size and risk (`no size` without both), one line per selected
stage, the indented work tree and one line per debt.

## next

For an issue-tracker project, the frontier sorts by issue number across the tree.


`oxo next --json` prints the first open project stage and the frontier of work items.
When a skill applies, the item's `effectiveSkill` has `name` and `source`.
The source is `item` for a stored skill, `map` for a project mapping, or `bundled` for the skill
oxolotl ships for the purpose when neither applies (`oxo-shape` for a raw epic or feature).

```json
{
  "schemaVersion": 2,
  "stage": { "number": 2, "reached": false, "effectiveSkill": { "name": "stage", "source": "bundled", "stage": 2 } },
  "items": [
    {
      "id": "release-1-notes",
      "type": "story",
      "title": "Story on the top level",
      "parent": null,
      "blockedBy": [],
      "delivery": "open",
      "delivered": false,
      "awaitsReview": false,
      "maturity": null,
      "due": null,
      "done": null,
      "disposition": null,
      "blocked": [],
      "progress": {
        "units": { "open": 1, "built": 0, "verified": 0, "unmet": 0, "accepted": 0 },
        "criteria": { "ticked": 0, "total": 1 }
      }
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 2. Version 1 also carried `items[].file`, the file of the item. |
| `stage` | object, optional | The first open stage in project settings order, with the same fields as `stages[]` of `status`. Absent when every selected stage is reached or no stage was selected. |
| `items` | array | Every story and bug with delivery `open`, and every todo with delivery `open` and without `done` whose `due` is null or not after today in the local time zone; each with an empty `blocked` and a disposition other than `needs-triage`, `needs-info` and `wontfix`, in the order of `status`. `ready-for-human` stays in. A debt never appears. Empty when nothing can be worked on. |
| `items[]` | object | The same fields as `items[]` of `status`. |

Without `--json` the command prints a line for the next stage when present and one line per item.

## check

For an issue-tracker project, a finding's `location` is the issue URL. `invalid-record` reports a
record excluded from the work store: an issue whose author is untrusted or that could not be
decoded, or a local file whose id holds a name with a leading dash. `invalid-parent` reports an
item that does not fit under its parent.


`oxo check --json` prints every structural finding of the work tree, of the pipeline
files under `.oxolotl/pipelines/`, and of project settings. The command exits 1
when at least one finding is an error, else 0, also with warnings.

The optional setting `tests` of `.oxolotl/oxolotl.json` lists the globs of the project's test
files relative to the project root, such as `["test/**", "src/**/*.test.ts"]`; `**` spans folders,
`*` stays within one. The end report and the verify brief name the existing test files a build
changed or removed by them. A `tests` that is no list of non-blank texts stops `check`, like
every command that reads the settings: it exits 1, prints no findings and names the value on
stderr.

The optional setting `evolution` of `.oxolotl/oxolotl.json` decides whether and when a coach
session starts (`docs/evolution.md`, "Trigger and autonomy"): `"off"`, the reading without the
key; `"on-demand"`, where `evolve` starts one; `"after-run"`, where every merge of a run starts
one; or `{"threshold": <items>}` with a whole number from 1, where a merge starts one once that
many items reached delivery `verified` after the last commit that changed
`.oxolotl/evolution/history.md` (every verified item without one). While a canary runs, every
merge starts one unless the setting is `"off"`, so the coach compares the canary's items. No merge
starts a session while a candidate under `.oxolotl/evolution/steps/` or a proposal under
`.oxolotl/evolution/proposals/` waits for the user's answer; a proposal whose canary runs, and its
candidate, wait for measures, not for an answer. `check` reports any other value as a finding.

The optional setting `autonomy` of `.oxolotl/oxolotl.json` is the coach's autonomy level
(`docs/evolution.md`, "Trigger and autonomy"): `2`, the reading without the key, where the user
decides every proposal, or `3`, where the coach promotes a candidate of `agent`, `model` or
`effort` that measures better on its canary without asking. A coach session gets the level as the
last line of its prompt. `check` reports any other value as `unknown-autonomy`; `evolve` and a
merge start no session then. At level 3, `.oxolotl/evolution/rounds.md` holds the series that
runs: a first line `target: <the measures that pass>`, then one line per round in the form of a
history line, at most 10.

A canary (`docs/evolution.md`, "Measuring a candidate") runs while the proposal named after a step
carries `canary: <YYYY-MM-DD>` in a frontmatter of `key: value` lines between two `---` lines, with
`share: <n>`, a whole number from 2. A run then gives the candidate's one change to one in n items
of the step, picked by the item's id, and the live step to the rest; each item keeps its version in
every fix round. The run's record keeps, per task created while a canary ran on its step, the
version it got. The end report of the item names per canary one of its tasks was created under a
line `- Canary of <step> since <date>: candidate` or `: live` when every task of the step got that
version, `: mixed` when they differ, a task created without the canary counting as live. While a
canary runs on a step the item ran and the clone keeps no record of the run, the line ends
`: unknown, this clone keeps no record of the run <run id>`. A candidate of a verify step never
runs as canary. `run start` and `run advance` refuse while `check` reports a canary finding.

```json
{
  "schemaVersion": 2,
  "findings": [
    {
      "severity": "error",
      "rule": "unknown-blocker",
      "id": "feature/010-unknown-blocker",
      "location": "reqs/feature/010-unknown-blocker.md",
      "message": "blocked_by names \"feature/999-missing\", which the work store does not list. Correct the id or remove it."
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 2. Version 1 named the place `file`. |
| `findings` | array | Work tree findings ordered by `id`, then each `unknown-item-pipeline` ordered by `id`, then pipeline findings ordered by pipeline name. Findings for the same item or pipeline follow the order of the rules below. Then come the findings for `.oxolotl/oxolotl.json` in this order: `project-settings-schema-version` or `run-skill-missing` and `run-skill-not-invocable`, `invalid-setting`, `outgrown-size`, `invalid-stages`. Empty when the tree, pipelines and settings are sound. |
| `findings[].severity` | string | `error` or `warning`. Only an error makes the command exit 1. |
| `findings[].rule` | string | The kind of finding, see below. |
| `findings[].id` | string | The item or debt the finding is about. For a cycle, the item with the smallest id in it. For a pipeline, `pipelines/<name>`. For project settings, the settings file `.oxolotl/oxolotl.json`. |
| `findings[].location` | string | Where the user fixes the finding: for an item or debt its place in the work store, which the local work store gives as its file relative to the project folder with `/` as separator; for a pipeline or a setting its file, relative to the project folder. |
| `findings[].message` | string | Cause and next step for humans; its wording is no contract. |

| Rule | Severity | Reported when |
| --- | --- | --- |
| `invalid-record` | warning | An issue has no trusted author association (`OWNER`, `MEMBER` or `COLLABORATOR`). It is excluded from the work store. |
| `invalid-record` | error | An issue from a trusted author has no recognized work item type or has an invalid facts block, or a local file or a folder above it has a name with a leading dash. It is excluded from the work store. |
| `invalid-parent` | error | An item has a parent that is absent from the work store or whose type does not allow this child. |
| `unknown-blocker` | error | `blocked_by` names an id the work store does not list; once per such id. |
| `unknown-item-pipeline` | error | The pipeline stored on the item or debt does not exist. The finding identifies the item and names the pipeline in its message. |
| `unknown-ref` | error | A `refs` entry points to no document and no decision; once per distinct entry of an item or debt. An entry is a repository-relative Markdown path under the configured documentation folder, or a decision as `ADR-NNNN`, which resolves by number across that folder; any other form has no target. An entry of a debt may also name a work item or debt by its id. |
| `unknown-debt` | error | `pays` of a story or bug names no debt of the work store. |
| `blocker-cycle` | error | `blocked_by` entries form a cycle, an item that blocks itself included; once per group of items that block each other, so cycles sharing an item make one finding. |
| `unknown-line-prefix` | error | An indented line right below a criterion does not start with `- evidence:`, `- unmet:`, `- n/a:` or `- overruled:`; once per line. |
| `too-many-criteria` | warning | A story or bug has more than ten criteria and has yet to be delivered. |
| `debt-without-trigger` | error | A debt has no `trigger` or an empty one. |
| `read-debt-without-paths` | error | A debt has `read` in `trigger` but no `paths`. |
| `unknown-step` | error | A pipeline lists a step, or names a fix step, that no step file has; once per entry. The message names the missing file under `.oxolotl/steps/` and init. |
| `wrong-kind` | error | A pipeline lists a fix step under `steps`, or names a build or verify step as `fix`; once per entry. |
| `unknown-dep` | error | A step of a pipeline names a step id in `deps` that the pipeline does not have; once per entry. |
| `duplicate-step` | error | More than one step of a pipeline carries the same id; once per id. |
| `project-settings-schema-version` | error | `schemaVersion` in `.oxolotl/oxolotl.json` is missing or differs from the supported version. The message names the migration step for older settings or asks for a compatible release for newer settings. |
| `run-skill-missing` | warning | `skills` of `.oxolotl/oxolotl.json` maps a purpose to a skill that an agent starting that purpose finds no `SKILL.md` of, searched as for `run-skill-not-invocable`; once per purpose and agent, purposes in the order of the purpose list. A step's agent starts the purpose its file names, else the one of its kind: `story` and `bug` for build, `verify` for verify, `fix` for fix; a pipeline's coordinator agent starts `coordinate` and `merge`. An agent that never starts the purpose is not checked. Project agent hooks are checked against the agent named by each hook. A warning, since a fresh checkout may lack skills that init or the user installs into ignored folders. Not reported while `project-settings-schema-version` is. |
| `run-skill-not-invocable` | warning | `skills` of `.oxolotl/oxolotl.json` maps `cut`, `story`, `bug`, `verify`, `review`, `fix`, `coordinate` or `merge`, the purposes whose skill an agent starts without a user, to a skill whose `SKILL.md` sets `disable-model-invocation: true`; once per purpose, in that order. The `SKILL.md` is searched where a pipeline agent reads skills: a plain name in its project and user skill folders, `<plugin>:<skill>` in that plugin under its plugin roots. For project agent hooks, the search uses that hook's agent. A skill found nowhere is no finding under this rule. Not reported while `project-settings-schema-version` is. |
| `retired-deliver-skill` | warning | A retired skill mapping remains in project settings. The finding names the `run.ended` agent hook that replaces it. |
| `invalid-setting` | error | `size` or `risk` of `.oxolotl/oxolotl.json` holds a value outside `skills/oxo-stage/size-scale.md`, or `decisionPreference` holds something other than `much` or `little`; once per key. |
| `invalid-stages` | error | `stages` of `.oxolotl/oxolotl.json` is set and holds something other than an array of distinct stage numbers from 1 through 6. |
| `outgrown-size` | warning | The work tree holds more epics or features than the guide values of `size`; once. The size stays as it is. |
| `dep-cycle` | error | Steps of a pipeline wait for each other in a cycle through `deps`, or for a step in one; once per pipeline, naming those steps. |
| `missing-pipeline` | error | The project has no pipeline file at all; once, with `id` `pipelines/default` and the file init writes as `location`. |
| `candidate-unknown-step` | error | A candidate under `.oxolotl/evolution/steps/` has no live step file of its id under `.oxolotl/steps/`; once per candidate. |
| `candidate-changes-kind` | error | A candidate has another `kind` than its live step; once per candidate. |
| `candidate-several-changes` | error | A candidate differs from its live step in more than one of `kind`, `agent`, `model`, `effort` and the brief, frontmatter and brief together included; once per candidate. |
| `candidate-unchanged` | error | A candidate equals its live step; once per candidate. |
| `candidate-without-proposal` | error | A candidate `.oxolotl/evolution/steps/<step>.md` has no proposal `.oxolotl/evolution/proposals/<step>.md`; once per candidate, `id` and `location` the missing proposal. |
| `unknown-evolution` | error | `evolution` of `.oxolotl/oxolotl.json` is none of `"off"`, `"on-demand"`, `"after-run"` and `{"threshold": <items>}`; once. |
| `evolution-threshold-without-number` | error | `evolution` of `.oxolotl/oxolotl.json` is `"threshold"`, or `{"threshold": …}` without a whole number from 1; once. |
| `canary-on-verify-step` | error | A proposal carries `canary` while its candidate is one of a verify step, which never runs as canary; once per proposal. |
| `canary-without-candidate` | error | A proposal carries `canary` without a candidate `.oxolotl/evolution/steps/<name>.md` of its name; once per proposal. |
| `invalid-canary` | error | A proposal carries `canary` that is no day `YYYY-MM-DD`, no `share` that is a whole number from 2, no `items` that is a whole number from 1, or no non-empty `bound`; once per key. The field `key` names it: `canary`, `share`, `items` or `bound`. |
| `unknown-autonomy` | error | `autonomy` of `.oxolotl/oxolotl.json` is neither `2` nor `3`; once. |
| `rounds-without-target` | error | The first non-blank line of `.oxolotl/evolution/rounds.md` is not `target: <measures>`; once. |
| `invalid-round-line` | error | A non-blank line of `.oxolotl/evolution/rounds.md` after its target is not `<YYYY-MM-DD> <proposal> promoted\|rejected <measures>`; once per line. |
| `too-many-rounds` | error | `.oxolotl/evolution/rounds.md` holds more than 10 rounds; once. |
| `invalid-history-line` | error | A non-blank line of `.oxolotl/evolution/history.md` is not `<YYYY-MM-DD> <proposal> promoted\|rejected <reason>`; once per line. |
| `round-step-id` | error | A step that a pipeline lists under `steps` has the id `fix` or one ending in `-<number>`, like the tasks of a fix round that `run advance` counts; once per step. |

A pipeline file or candidate step file of the wrong shape, such as a step without `role` or a
candidate without `kind`, is no finding: the command
stops with exit 1 and a message on stderr naming the file and the key.

Without `--json` the command prints one line per finding for humans, `<severity> <location>: <message>`,
or `No findings.`, with severity and message in the user's language; that text is no contract.

## evolve

`oxo evolve --json` starts a coach session in the project's folder with the runner's default agent.
The first prompt contains the bundled brief followed by the autonomy level (see `check`).
To replace the brief, write your own in `.oxolotl/evolution/coach.md`. Both this command and
the start after a merge read that file if present and never create it.

```json
{
  "schemaVersion": 1,
  "terminal": "term_7c1d"
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `terminal` | string | The runner's handle of the session's terminal. |

It exits 1 and names the reason and the next step on stderr, starting nothing, when the setting
`evolution` is `off` or missing or invalid (see `check`), while a candidate or proposal waits for
the user's answer (a proposal whose canary runs does not wait), or when the runner refuses the start.
Without `--json` it prints `coach session started: <terminal>`; that text is no contract.

## companion

`oxo companion [--session <terminal>] [--agent <agent>] --json` starts a second agent
to watch the named terminal or, by default, the calling terminal. Get the user's consent
to share the transcript and project records first. The companion uses the watched agent
unless overridden, works in the root of the project the command runs in, and has the rights of
that agent's own user settings when it starts in a split. It may ask for workspace trust in its
terminal.

```json
{ "schemaVersion": 1, "terminal": "term_2", "beside": true }
```

`terminal` identifies the new companion. `beside` is true for a split beside the watched
terminal and false for a separate tab. Text output also identifies a separate tab.
A missing or ended session exits with code 1, names the session and suggests choosing
a running one. No companion starts in that case.

## messages

`oxo messages <id> --json` prints the messages the user typed into the session of every task of
the item's runs: every run of the runner whose objective lists the item, newest first, and in each
the tasks whose title starts with the item's id. A task's messages run from its start up to the
next task in the same session or the session's end, so a message typed after the task reported
done belongs to it. The runner's own text, its dispatch prompt and mail notices, is left out. The
command reads the agent's session live, as long as the agent keeps it, and writes no file.

```json
{
  "schemaVersion": 1,
  "item": "evolution/090-step-writes",
  "tasks": [
    {
      "runId": "run_fdec36592533",
      "taskId": "task_84aa5f4a9060",
      "title": "evolution/090-step-writes claude-build",
      "messages": [
        { "at": "2026-12-07T09:22:54.440Z", "text": "mark this session for a review" }
      ]
    },
    {
      "runId": "run_fdec36592533",
      "taskId": "task_b95c7ef4751f",
      "title": "evolution/090-step-writes review",
      "messages": { "unavailable": "no worker took the task" }
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `item` | string | The id of the item. |
| `tasks[].runId`, `taskId`, `title` | string | The run, the runner's task and its title. |
| `tasks[].messages` | array or object | The user's messages, oldest first, each `at` (ISO 8601 in UTC, when the agent recorded it) and `text`; an empty array when the user typed nothing. `{"unavailable": "<reason>"}` when the runner cannot read the session, such as `runner found no local session matching the dispatch` after the agent removed it, or `no worker took the task`. |

An unknown id exits 1. Without `--json` it prints per task `<run> <title> (<task>)`, then each
message's time and its text indented, or the reason; that text is no contract.

## debts

`oxo debts --path <file> --json` prints the debts an agent gets when it reads `<file>`:
every debt whose `state` is `open` and that no delivered story or bug names in `pays`, whose
`trigger` holds `read` and one of whose `paths` globs matches the file, ordered by id. `<file>` is relative to the current folder or absolute; the
project is the git repository around the current folder. The command knows no agent: each
agent's read hook calls it and words the context for its agent.

```json
{
  "schemaVersion": 1,
  "path": "src/parser/lexer.ts",
  "debts": [
    {
      "id": "debt/flaky-parser",
      "title": "Flaky parser",
      "size": "M",
      "body": "## Damage\nThe parser drops the last line without a newline."
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `path` | string | The file, relative to the project folder with `/` as separator; the globs in `paths` are matched against it. |
| `debts` | array | The matching debts; empty when none matches. |
| `debts[].id` | string | Path of the debt under the work store without `.md`. |
| `debts[].title` | string | The H1 of the debt. |
| `debts[].size` | string or null | `S`, `M` or `L`; null without `size`. |
| `debts[].body` | string | The lines below the H1, blank lines at both ends dropped, joined by `\n`. |

It exits 1 and names the reason on stderr when the file lies outside the project, and exits 2
with the usage when `--path` is missing. A file that does not exist is matched as written.
Without `--json` it prints per debt `<id> (<size>): <title>` and the body indented by two
spaces; that text is no contract.

## show

Tracker debts include `area` and `resolution` when their facts block stores those fields.


`oxo show <id> --json` prints one record with its stored facts and run report.
An agent reads work items through this command. The `skill` field is present when stored.
The optional string `pipeline` gives the stored name on a story, bug, todo or debt.
It is absent when the item uses `default` by omission.
The `effectiveSkill` field uses the same shape as `next` and is present when a skill applies.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-alpha/040-unmet",
  "type": "story",
  "title": "Unmet story",
  "parent": "release-1/010-alpha",
  "blockedBy": [],
  "refs": [],
  "disposition": null,
  "reviewRequired": false,
  "built": "3333333",
  "verified": "3333333 verifier-agent",
  "changes": null,
  "pays": null,
  "source": null,
  "created": null,
  "due": null,
  "when": null,
  "done": null,
  "trigger": null,
  "paths": null,
  "size": null,
  "state": null,
  "body": "## Acceptance criteria\n- [x] Login works\n  - evidence: `login.test.ts`\n- [ ] Refresh rotates the token\n  - unmet: refresh returns the old token",
  "criteria": [
    {
      "number": 1,
      "text": "Login works",
      "ticked": true,
      "lines": [{ "prefix": "evidence", "text": "`login.test.ts`" }]
    },
    {
      "number": 2,
      "text": "Refresh rotates the token",
      "ticked": false,
      "lines": [{ "prefix": "unmet", "text": "refresh returns the old token" }]
    }
  ],
  "report": null
}
```

A fact the type does not carry is null.

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `id` | string | The id as given. |
| `type` | string | `epic`, `feature`, `story`, `bug`, `todo` or `debt`. |
| `title` | string | The H1. |
| `parent` | string or null | The item the layout puts it under; null on the top level and for a debt. |
| `blockedBy` | array of strings or null | `blocked_by` as written, empty without the key; null for a debt. |
| `refs` | array of strings | `refs` as written, empty without the key. |
| `disposition` | string or null | `disposition` as stored on this item, not inherited; null without the key and for a debt. |
| `firstDelivered` | true or absent | `first_delivered` when a container has a recorded first delivery. |
| `reviewRequired` | boolean or null | `review: required`; null for epic and feature. |
| `built` | string or null | `built` as written. |
| `verified` | string or null | `verified` as written, `<sha> <verifier>`. |
| `changes` | string or null | `changes` as written, `<sha> <verifier>`. |
| `pipeline` | string or absent | Story, bug, todo and debt: `pipeline` as written. |
| `pays` | string or null | Story and bug: the debt it pays. |
| `source`, `created`, `due`, `when`, `done` | string or null | Todo: its facts as written. |
| `trigger`, `paths` | array of strings or null | Debt: its triggers and globs, empty without the key. |
| `size` | string or null | Debt: `S`, `M` or `L`. |
| `state` | string or null | Debt: `state` as stored, not derived from `pays`. |
| `body` | string | The lines below the H1, blank lines at both ends dropped, joined by `\n`; criteria included. |
| `report` | string or null | The run report `.oxolotl/runs/<id>.md` as written, with the verifier's findings outside the criteria; null without the file. |
| `criteria` | array | Story and bug: every top-level checkbox of the body in order; empty for every other type. |
| `criteria[].number` | integer | 1-based position; `oxo criterion` takes it. |
| `criteria[].text` | string | The text after the checkbox. |
| `criteria[].ticked` | boolean | Whether the checkbox is ticked. |
| `criteria[].lines` | array | The indented lines right below the checkbox, in order. |
| `criteria[].lines[].prefix` | string or null | `evidence`, `unmet`, `n/a` or `overruled`; null for a line without a known prefix, which `check` reports. |
| `criteria[].lines[].text` | string | The text after `<prefix>:`; without a known prefix, the whole line trimmed. |

For an unknown id it exits 1 and names the id and `oxo status` on stderr. Without `--json` it
prints the type, id and title, one line per fact that has a value, the body and the numbered
criteria; that text is no contract.

## criterion

`oxo criterion <id> <n> --evidence <text> --json` ticks criterion `<n>` of a story or bug and
writes `  - evidence: <text>` below it. `--na <text>` ticks it with an `n/a` line,
`--unmet <text>` opens it with an `unmet` line. The new line takes the place of the first
`evidence`, `unmet` or `n/a` line below the criterion, and the others of these go, so exactly
one remains; without one it goes right below the checkbox. Every other byte of the file stays,
line endings included.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-alpha/010-open",
  "number": 1,
  "ticked": true,
  "prefix": "evidence",
  "text": "proof"
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `id` | string | The story or bug. |
| `number` | integer | The criterion, as given. |
| `ticked` | boolean | The tick now: false for `unmet`, else true. |
| `prefix` | string | `evidence`, `unmet` or `n/a`. |
| `text` | string | The text written, trimmed. |

It exits 1 and names the reason on stderr, writing nothing, when the criterion carries an
`overruled` line (a human set its verdict), when the id is unknown or names no story or bug,
when the item has no criterion `<n>`, and when the text is empty or spans lines. It exits 2 with
the usage unless exactly one of `--evidence`, `--unmet` and `--na` is given. Without `--json` it
prints `ticked criterion <n> of <id> with <prefix>` or `opened criterion <n> of <id> with unmet`;
that text is no contract.

## built

`oxo built <id> [--sha <sha>] --json` sets `built: <sha>` on a story, bug, todo or debt, the
builder's commit (`docs/domain-model.md`). Without `--sha` it takes the commit of `HEAD` in the
current folder. It replaces an existing `built` line in place, else adds the key after the last one;
every other byte of the file stays.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-alpha/020-built",
  "sha": "abcdef1"
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `id` | string | The story, bug, todo or debt that now carries `built`. |
| `sha` | string | The commit written, as given with `--sha` or as `git rev-parse HEAD` prints it. |

The command exits 1 and names the reason on stderr, writing nothing, when the id is unknown or
names an epic or feature, when the sha is not 7 to 64 lowercase hexadecimal digits, or when
`HEAD` has no commit and `--sha` is missing. Without `--json` it prints
`built <id>: <sha>`; that text is no contract.

## verified

`oxo verified <id> --by <verifier> [--sha <sha>] --json` records the verdict
`verified: <sha> <verifier>` on a story, bug, todo or debt. While the item carries `changes`, it
writes nothing and exits 1: that objection stands until `oxo built` records the next build. The
verifier marks the criteria beforehand with `oxo criterion`. `--sha` and the
placement in the file work as for `built`.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-alpha/020-built",
  "sha": "abcdef1",
  "verifier": "verifier-agent"
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `id` | string | The story, bug, todo or debt that now carries the verdict. |
| `sha` | string | The commit written, as for `built`. |
| `verifier` | string | The verifier as given with `--by`, one word without whitespace. |

It exits 1 for the reasons of `built` and for a verifier that is empty or holds whitespace, and
2 with the usage when `--by` is missing. Without `--json` it prints
`verified <id>: <sha> by <verifier>`; that text is no contract.

## changes

`oxo changes <id> --by <verifier> [--sha <sha>] --json` records the verdict
`changes: <sha> <verifier>`, for a build with an unmet criterion or a finding of the review, and
removes the line `verified`. The item's delivery is then `unmet`. Arguments, JSON fields, exit
codes and the file work as for `verified`. Without `--json` it prints
`changes asked on <id>: <sha> by <verifier>`; that text is no contract.

## status --to-close

In PR mode, `oxo status --to-close --json` lists delivered open issues whose delivery commit
is reachable from HEAD and outside the history of the fetched default branch of `origin`.
Verification supplies the commit when present, otherwise the build does.

```json
{
  "schemaVersion": 1,
  "items": [{ "id": "#42", "title": "Refresh the token", "sha": "abc0123" }]
}
```

Without `--json` the command prints one `Closes #<number>` line for each item. It exits 1 if
the project uses a different mode or Git cannot compare the branches.

## add

`oxo add <type> [<name>] [--parent <id>] [--blocked-by <id>]... [--refs <ref>]... [--disposition <role>] [--skill <name>] [--trigger <trigger>]... [--paths <glob>]... [--area <area>] [--size S|M|L] --json`
adds an `epic`, `feature`, `story`, `bug` or `debt`. It reads the title from the first line
of stdin and the body from the lines after it, blank lines at both ends dropped. A GitHub project
assigns an issue id such as `#42` and exits 2 when given `<name>`. Locally, `<name>` is required as
the last segment of the new id. An epic, feature or story gets `<parent>/<name>`, or `<name>`
without `--parent`; a bug gets `<parent>/bugs/<name>`, or `bugs/<name>`; a debt gets
`debt/<name>`. Epic, feature and story lie below an epic or feature, a bug below an epic,
feature or story. Each list option takes one entry and repeats for more.

The file of an item carries `type`, then `blocked_by`, `refs`, `disposition` and `skill` when given. The
file of a debt carries `area`, `trigger`, `paths`, `refs` and `size` when given, and
`state: open`. `--parent`, `--blocked-by`, `--disposition` and `--skill` fit only an item, `--trigger`,
`--paths`, `--area` and `--size` only a debt.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-login/020-refresh",
  "type": "story"
}
```

The command exits 1 and names the reason and the next step on stderr, writing nothing, for an
unknown type or value, an option the type does not carry, a parent the work store does not hold
or that takes no child of this type, a name that is no single segment of an id, an id that is
taken, a title or value that is empty or spans lines, a list entry with a comma or bracket, a
`blocked_by` entry the work store does not list, a `refs` entry of an item that resolves to no
document or decision, a debt without `--trigger` or with `read` and no `--paths`, and a body
on which `check` would report a finding. So `check` reports nothing on the new record. It exits
2 with the usage when the type is missing, a local project is missing the name, or stdin is a terminal. Without `--json`
it prints `added <id>`; that text is no contract.

## edit

`oxo edit <id> --json` replaces the title and text of a work item or debt. It reads the title
from the first line of stdin and the text from the lines after it, blank lines at both ends
dropped, and writes `# <title>`, a blank line and the text below the frontmatter, which stays
byte for byte. The criteria of a story or bug are those of the new text.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-login/020-refresh"
}
```

It exits 1 and names the reason on stderr, changing nothing, for an unknown id, an empty title,
and a text on which `check` reports a finding it did not report before. It exits 2 with the
usage when stdin is a terminal. Without `--json` it prints `edited <id>`; that text is no
contract.

## set

`oxo set <id> <fact> <value>... --json` sets one stored fact of a work item or debt: in place of
the key and its list lines when the key is there, else as the last key; every other byte of the
file stays. A list fact (`blocked_by`, `refs`, `trigger`, `paths`) takes one value per entry
and is written as `<fact>: [a, b]`; every other fact takes exactly one value. The facts per type:

| Type | Facts |
| --- | --- |
| epic, feature | `type`, `blocked_by`, `refs`, `disposition`, `skill` |
| story, bug | `type`, `blocked_by`, `refs`, `disposition`, `skill`, `pipeline`, `review`, `pays` |
| todo | `blocked_by`, `refs`, `disposition`, `skill`, `pipeline`, `review`, `source`, `created`, `due`, `when`, `done` |
| debt | `area`, `trigger`, `paths`, `refs`, `size`, `state`, `resolution`, `pipeline`, `review` |

`built`, `verified` and `changes` have commands of their own. `type` switches only between
`epic`, `feature` and `story`, and only where the parent takes the new type and every child
lies below it.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-login/020-refresh",
  "fact": "blocked_by",
  "value": ["release-1/010-login/010-token"]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `id` | string | The record, as given. |
| `fact` | string | The fact, as given. |
| `value` | string or array of strings | The value written; an array for a list fact. |

It exits 1 and names the reason on stderr, changing nothing, for an unknown id, a fact the
record does not carry, the wrong number of values, a value that is empty, spans lines or holds a
comma or bracket in a list, a value the work store cannot read, such as an unknown
`disposition`, and a value on which `check` reports a finding it did not report before, such
as an unknown `blocked_by` or `pays`. Without `--json` it prints
`set <fact> of <id>: <value>`; that text is no contract.

## unset

`oxo unset <id> <fact> --json` removes the line of the fact and its list lines; every other byte
stays. It takes the facts of `set` and refuses like it, a fact the work store cannot do without,
such as `type` or a debt's `state`, included. The output is that of `set` without `value`.
Without `--json` it prints `removed <fact> of <id>`; that text is no contract.

## move

`oxo move <id> --parent <id> --json` changes the parent. In a GitHub project `to` equals `id`.
Locally `to` names the item's new id under its parent and references follow.

`oxo move <id> <to> --json` gives a work item with its children, or a debt, the id `<to>`: its
file and the folder of its children move, folders left empty go, and every `blocked_by`, `pays`
and `refs` entry naming a moved id names its new id. Text below the titles keeps the old ids.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-login",
  "to": "release-1/015-login"
}
```

It exits 1 and names the reason on stderr, moving nothing, for an unknown id, a `<to>` that is
taken, lies below `<id>`, is no id, or is no place for the record: a todo stays in `todos/`, a
debt in `debt/`, a bug in a `bugs/` folder, and the item above `<to>` must exist. Without
`--json` it prints `moved <id> to <to>`; that text is no contract.

## remove

`oxo remove <id> --json` deletes a work item with its children, or a debt; folders left empty
go. It deletes even while other records name a deleted id and lists those entries; `check`
reports each of them until it is changed. In a GitHub project it deletes the single issue; while sub-issues lie below it, the command
exits 1, deletes nothing and names them.
If the token lacks permission to delete, the command exits 1 and suggests closing as not planned.

```json
{
  "schemaVersion": 1,
  "id": "release-1/010-login",
  "references": [
    { "id": "release-1/020-beta", "key": "blocked_by", "target": "release-1/010-login" }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `id` | string | The record deleted, as given. |
| `references` | array | Every `blocked_by`, `pays` and `refs` entry of a record that remains and names a deleted id, ordered by `id`, `key` and `target`; empty when none does. |
| `references[].id` | string | The record that holds the entry. |
| `references[].key` | string | `blocked_by`, `pays` or `refs`. |
| `references[].target` | string | The deleted id it names. |

It exits 1 for an unknown id. Without `--json` it prints `removed <id>`, followed by one line
`<id> <key> → <target>` per reference; that text is no contract.

## todo add

`oxo todo add -s <source> [--due YYYY-MM-DD] [--when <event>] --json` reads the work from
stdin: the first line is the title, every further line the body below it, blank lines at both
ends dropped. It writes `todos/<slug>.md` in the work store and creates `todos/` when it is
missing. The slug is the title in lowercase ASCII words joined by `-`, umlauts spelled out
(`ä` as `ae`), at most 60 characters, cut after a whole word. The file carries `type: todo`,
`source`, `created` in local time `YYYY-MM-DD HH:MM`, and `due` and `when` when given. With
`--when` and without `--due`, `due` is today plus 182 days.

```json
{
  "schemaVersion": 1,
  "id": "todos/call-the-api",
  "title": "Call the API",
  "source": "spec 010-login",
  "created": "2026-11-24 12:40",
  "due": "2027-05-25",
  "when": "the API ships",
  "done": null,
  "dueNow": false
}
```

The fields after `schemaVersion` are those of `todo list`'s `projects[].todos[]`, for the new todo.

The command exits 1 and names the reason on stderr, writing nothing, when the title or the source
is empty or spans lines, when `--due` is no date, or when a todo with the same slug exists. It
exits 2 with the usage when `-s` is missing or stdin is a terminal. Without `--json` it prints
`added <id>`; that text is no contract.

## todo done

`oxo todo done <id> --json` sets `done` on an open todo to the local time
`YYYY-MM-DD HH:MM`. From then on the todo is in neither `next` nor `todo list` without `--all`.

```json
{
  "schemaVersion": 1,
  "id": "todos/call-the-api",
  "done": "2026-11-24 13:05"
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `id` | string | The todo that now carries `done`. |
| `done` | string | The value written. |

It exits 1 and names the reason on stderr, writing nothing, when the work store holds no todo with
the id, a story or bug included, and when the todo is done already. Without `--json` it prints
`done <id>: <done>`; that text is no contract.

## todo list

`oxo todo list [--all] [--root <dir>] --json` prints the open todos of the project in the
current folder, with `--all` the done ones too. With `--root <dir>` it lists every folder
directly below `<dir>` that holds a work store, the folder named by `work` in its
`.oxolotl/oxolotl.json`, default `reqs/`; it needs no project around the current folder then.

```json
{
  "schemaVersion": 1,
  "projects": [
    {
      "name": "oxolotl",
      "dir": "/home/user/projects/oxolotl",
      "todos": [
        {
          "id": "todos/call-the-api",
          "title": "Call the API",
          "source": "spec 010-login",
          "created": "2026-11-24 12:40",
          "due": "2026-11-20",
          "when": null,
          "done": null,
          "dueNow": true
        }
      ]
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `projects` | array | Without `--root` the one project; with it every project below `<dir>` with a work store, ordered by folder name, those without todos included. |
| `projects[].name` | string | The name of the project's folder. |
| `projects[].dir` | string | The absolute path of the project's folder. |
| `projects[].todos` | array | The open todos, with `--all` every todo, ordered by id. |
| `todos[].id` | string | Path under the work store without `.md`, such as `todos/call-the-api`. |
| `todos[].title` | string | The H1 of the todo. |
| `todos[].source` | string or null | `source` as written; null without the key. |
| `todos[].created` | string or null | `created` as written; null without the key. |
| `todos[].due` | string or null | `due` as `YYYY-MM-DD`; null without one. |
| `todos[].when` | string or null | `when`, the event the todo waits for; null without one. |
| `todos[].done` | string or null | `done` as written; null while open. |
| `todos[].dueNow` | boolean | True for an open todo whose `due` is not after today in the local time zone. |

With `--root`, a project whose todos cannot be read is left out of `projects` and named on
stderr with the reason, `<dir>: <reason>`, and the command exits 1 after printing the others.
Without `--json` it prints one line per todo, `DUE` before a due one; with `--root` each
project's name above its indented todos, projects without todos left out. That text is no
contract.

## run start

`oxo run start <id>... [--pipeline <name>] [--step <step>]... [--model <step>=<model>]... [--effort <step>=<effort>]... [--worktree | --no-worktree] [--parallel] --json` starts runs
of stories, bugs, todos and debts along a pipeline
(`docs/domain-model.md`, "Runs"). Each run works its items in the order given.
Each item uses its stored pipeline or `default` when it has none. If the names differ,
start lists them and asks for `--pipeline <name>`. That option overrides every item's
choice for this run without changing the stored names. A missing pipeline stops the start.

- **Groups.** Without `--parallel`, one run takes every item. With `--parallel`, every group of
  items that no `blocked_by` connects gets a run of its own, so independent items run in parallel,
  each merged on its own; runs that change the same files can conflict at the merge. Two items
  share a group when one waits for the other, directly, through a third item of the start, or
  through a blocker on an ancestor or a container that holds the other. The runs start in the
  order of each group's first item.

- **Items.** A story or bug of the frontier, one blocked only by items listed before it included,
  an open todo, due or not, and a debt in state `open` or `accepted` that no delivered story pays.
- **Tasks.** One task per item and step of the pipeline, with the step's deps; the first tasks of
  an item wait for the last ones of the item before. Each title starts with the item's id; its
  brief is the step's template with the item, the content of its `refs`, the `principles` and the
  `verify` gates of `.oxolotl/oxolotl.json`, in its `language`.
- **Steps.** Every item gets every step of the pipeline; `--step`, repeated, takes only the steps
  named. An item without a build step must be `built`. `--model <step>=<model>` and
  `--effort <step>=<effort>`, each repeatable, set a step's model and effort for this run, the
  fix step included.
- **Review.** Every item that gets a verify step gets `review: required` where the run works,
  committed there. The run adds no task the pipeline does not list: a code review is a verify
  step whose brief asks for it.
- **Worktree.** Settings › Runs stores your choice for this project and all its worktrees outside
  the repository, in `runs.json` of oxolotl's config folder (Linux: `~/.config/oxolotl/`, also
  with `XDG_CONFIG_HOME` set). With no choice set, each run gets a worktree. `--worktree` requests one for this run on the branch `run/<first id of the run>`, started from the current
  branch. `--no-worktree` works in the current checkout on its current branch.
- **Coordinator.** Started last, with the agent, model and effort of the pipeline's `coordinator`.
  Its brief names the items and their tasks with the agent, model and effort of each. The
  coordinator works items in order, advances after each verify task and asks the user what to
  do with an item when work cannot continue. The question uses the item title, the open
  criteria and the available answers. With `skills.coordinate` mapped, the brief starts with
  that skill's invocation in the coordinator agent's syntax.

Run it where the runner's CLI is on PATH (`docs/components.md`).

```json
{
  "schemaVersion": 2,
  "runs": [
    {
      "story": "release-1/010-alpha/010-open",
      "stories": ["release-1/010-alpha/010-open"],
      "pipeline": "default",
      "runId": "run_8f2c",
      "worktree": {
        "path": "/home/me/workspaces/app/run-release-1-010-alpha-010-open",
        "branch": "run/release-1/010-alpha/010-open"
      },
      "tasks": [
        {
          "step": "build",
          "title": "release-1/010-alpha/010-open build",
          "taskId": "task_a1",
          "story": "release-1/010-alpha/010-open"
        },
        {
          "step": "verify",
          "title": "release-1/010-alpha/010-open verify",
          "taskId": "task_b2",
          "story": "release-1/010-alpha/010-open"
        }
      ],
      "coordinator": { "handle": "term_c3" }
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 2; version 1 held the fields of one run at the top level. |
| `runs` | array | The runs started, at least one, each with the fields below. |
| `runs[].story` | string | The id of the first item of the run. |
| `runs[].stories` | array of strings | The ids of every item, todos and debts too, in the order the run works them. |
| `runs[].pipeline` | string | The name of the pipeline the run follows. |
| `runs[].runId` | string | The run as the runner names it. |
| `runs[].worktree.path` | string | The folder where the run works: its worktree, or the checkout with `--no-worktree`. |
| `runs[].worktree.branch` | string | The branch the run works on, without `refs/heads/`. |
| `runs[].tasks` | array | One entry per item and step, item by item, every dep before the task that waits for it. |
| `runs[].tasks[].step` | string | The id of the step. |
| `runs[].tasks[].title` | string | The task's title: the item's id, a space, the step's id. |
| `runs[].tasks[].taskId` | string | The task as the runner names it. |
| `runs[].tasks[].story` | string | The id of the task's item. |
| `runs[].coordinator.handle` | string | The runner's handle of the coordinator's terminal. |

The command exits 2 with the usage without an id. It exits 1 and names the reason on stderr,
creating nothing, when an id is unknown, names an epic or feature or is listed twice, when a story
or bug is outside the frontier (not open, blocked by an item not listed before it, or taken out by
its disposition), when a todo is done or a debt paid or superseded, when the pipeline is unknown or
invalid, when `--step` names no step of it, when an item without a build step is not `built`, when the
checkout has no branch checked out, when an item's file differs from the last commit and the run
takes a worktree, without a worktree, by flag or setting, while a run works in the checkout, and for `--parallel`
without a worktree. It exits 1 as well
when the runner refuses a call; then the message names the runner's error code, and what was
created before the refusal stays, earlier runs of the start included. Without `--json` it prints
`started <ids>: <runId> in <path>`, one line per task and one for the coordinator; that text is no
contract.

## run merge

`oxo run merge <run> --json` merges the branch of a finished run into the branch the run
started from, in the checkout that has that branch checked out. `<run>` is the run id.

```json
{
  "schemaVersion": 1,
  "runId": "run_8f2c",
  "branch": "run/release-1/010-alpha/010-open",
  "base": "main",
  "outcome": "merged",
  "commit": "4f1c2e9d0b7a6c5e3f2a1b0c9d8e7f6a5b4c3d2e",
  "coach": { "outcome": "not-due", "trigger": "off" }
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `runId` | string | The run merged. |
| `branch` | string | The run's branch. |
| `base` | string | The branch the run started from. |
| `outcome` | string | `merged` or `conflict`. |
| `commit` | string | `merged` only: the tip of `base` after the merge. |
| `files` | array of strings | `conflict` only: the files both branches changed in ways git cannot join. |
| `coach` | object | `merged` only: what the merge did about the coach, by the setting `evolution` of the checkout the run started from (see `check`). A started session works in that checkout. |
| `coach.outcome` | string | `started`: a coach session started. `not-due`: the setting `evolution` starts none on this merge. `answer-pending`: a candidate or proposal waits for the user's answer. `refused`: an invalid setting or the runner stopped the start; the merge stands. |
| `coach.terminal` | string | `started` only: the runner's handle of the session's terminal. |
| `coach.trigger` | string | `not-due` only: `off`, `on-demand`, `after-run` or `threshold`. |
| `coach.file` | string | `answer-pending` only: the waiting candidate or proposal, relative to the project root. |
| `coach.reason` | string | `refused` only: the reason and the next step. |

A conflict leaves `base` and its checkout as they were, prints the JSON and exits 1. The command
exits 1 with the reason and the next step on stderr, changing nothing, when this clone holds no
record of the run (`docs/components.md`, "Run records"), when the run worked without a worktree,
while it still works (a worker holds a task, or a task is open and the coordinator's terminal is
open), when no checkout has `base` checked out, when a merge is in progress there, and when git
refuses the merge, as over uncommitted changes it would overwrite. Without `--json` it prints
`merged <branch> into <base>: <commit>`, or the conflict and one line per file; that text is no
contract.

## run advance

`oxo run advance <id> [--pipeline <name>] [--run <run>] --json` is the one decision after a
verify task of a run (ADR-0012). It reads the delivery of the story, bug, todo or debt in the
working directory, which is where the run works. While a task of the item's run has not completed,
such as a verify step after the one that called, it decides nothing and answers `tasks_open` with
the titles of those tasks, so every verify step of the pipeline runs before the item counts as
done or gets a fix round. For a verified item it writes the end report and answers `done`.
Unmet, after a verdict `changes` or with an open criterion: it uses the named run or finds the
newest run of the id through the runner, counts
its fix rounds from the task titles `<id> fix-<n>`, and below the limit of the pipeline (`default`
without `--pipeline`) adds a fix task `<id> fix-<n>` with the pipeline's fix brief and, after it, one
task `<id> <step>-<n>` per verify step, preserving dependencies between reviews. All are sent from the
coordinator's own runner session, which the runner reads from the environment the command runs in.
While any task of the latest round remains open it adds nothing and
answers `round_open`, so a second call after the same verify adds no round. At the limit it adds
nothing and answers `limit_reached`. Below it, after a fix round that changed no file beside the
item's record and `.oxolotl/runs/<id>.md`, it adds nothing and answers `no_progress`: another round
would not change more, so the user decides on the open criteria. It compares the files between the
build the round recorded and the `built` the item carried at that commit, which the work store's
history in the project's commits gives; a store that keeps no history in the project's commits,
and an item without an earlier build, get the next fix round.

With `"merge": "auto"` in the pipeline file, the coordinator's last successful advance merges
the run branch into the branch it started from once all tasks have completed and every item has
a passing verify verdict. The pipeline file of the checkout the run started from supplies the
merge gate. With `merge: human` or a missing
verify verdict, the merge requires `run merge`. An automatic merge conflict exits 1 and names
the files. With `skills.merge` mapped in the settings of the checkout the run started from, that
advance merges nothing after the same checks and the refusal of uncommitted verdicts: it names the
merge skill in `mergeSkill`, which the coordinator starts with the run's branch and base.

```json
{
  "schemaVersion": 1,
  "story": "release-1/010-alpha/010-open",
  "outcome": "fix_round",
  "round": 1,
  "limit": 2,
  "tasks": [
    {
      "step": "fix",
      "title": "release-1/010-alpha/010-open fix-1",
      "taskId": "task_d4",
      "story": "release-1/010-alpha/010-open"
    },
    {
      "step": "verify",
      "title": "release-1/010-alpha/010-open verify-1",
      "taskId": "task_e5",
      "story": "release-1/010-alpha/010-open"
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `story` | string | The id of the item asked about. |
| `outcome` | string | `done`, `tasks_open`, `fix_round`, `round_open`, `no_progress` or `limit_reached`. |
| `round` | integer | `fix_round`: the round added, from 1. `round_open`: the round still running. `no_progress`: the round that changed no code. Absent otherwise. |
| `limit` | integer | `fix_round` and `limit_reached`: the pipeline's number of fix rounds. Absent otherwise. |
| `tasks` | array | `fix_round` only: the fix task, then the verify task. |
| `tasks[].step` | string | `fix`, or the id of the verify step the task repeats. |
| `tasks[].title` | string | The task's title. |
| `tasks[].taskId` | string | The task as the runner names it. |
| `tasks[].story` | string | The id of the task's item. |
| `openTasks` | array of strings | `tasks_open` only: the titles of the item's tasks that have not completed, in the order of the run. |
| `openCriteria` | array of strings | `no_progress` and `limit_reached`: the criteria not ticked, in the order of the item; empty when only findings are left. |
| `coach` | object or null | `done` only: what the automatic merge did about the coach, as in `run merge`; null when this advance merged nothing. |
| `coach.outcome` | string | `started`: a coach session started. `not-due`: the setting `evolution` starts none on this merge. `answer-pending`: a candidate or proposal waits for the user's answer. `refused`: an invalid setting or the runner stopped the start; the merge stands. |
| `coach.terminal` | string | `started` only: the runner's handle of the session's terminal. |
| `coach.trigger` | string | `not-due` only: `off`, `on-demand`, `after-run` or `threshold`. |
| `coach.file` | string | `answer-pending` only: the waiting candidate or proposal, relative to the project root. |
| `coach.reason` | string | `refused` only: the reason and the next step. |
| `mergeSkill` | object or null | `done` only: the merge skill the coordinator starts instead of the automatic merge; null when this advance names none. |
| `mergeSkill.invocation` | string | The skill's invocation in the syntax of the coordinator's agent. |
| `mergeSkill.branch` | string | The run's branch. |
| `mergeSkill.base` | string | The branch the run started from, which the skill merges into. |

It exits 1 and names the reason on stderr when it runs in no runner session (on Orca: outside an
Orca terminal, without `ORCA_TERMINAL_HANDLE`), when the id has no verdict yet (its delivery is neither `verified` nor `unmet`), when the runner
holds no run of it, when a task of the item's run failed, when the pipeline is unknown or
invalid or has no verify step, when the item is unmet after a fix round but records no build, when
git does not hold a build's commit, and when the runner refuses a call, naming the runner's error
code. Without `--json` it prints one line for the outcome, then the tasks or the open criteria;
that text is no contract.

## Task commands of a run

Coordinator and workers work a run's task graph through these commands alone; each forwards to
the runner. Run each in the agent's own runner session: the runner reads the session from the
environment the command runs in (on Orca, `ORCA_TERMINAL_HANDLE` of the Orca terminal) and
sends from it. `run ready` is the exception: it only reads.

Every command exits 0 on success, 2 with the usage for a missing or wrong argument, and 1 with the
reason on stderr when it runs in no runner session or when the runner refuses a call; a refusal
names the runner's error code, such as `orca orchestration ask failed with dispatch_inactive`.
Without `--json` each prints a line for people; that text is no contract.

### run ready

`oxo run ready <run> --json` lists the run's tasks that wait for nothing and that no worker holds
yet, in the runner's order. It exits 1 as well for a run the runner does not know.

```json
{
  "schemaVersion": 1,
  "runId": "run_8f2c",
  "tasks": [{ "taskId": "task_b2", "title": "release-1/010-alpha/010-open verify" }]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `runId` | string | The run asked about. |
| `tasks` | array | The ready tasks; empty when none is ready. |
| `tasks[].taskId` | string | The task as the runner names it. |
| `tasks[].title` | string | The task's title: the item's id, a space, the step's id. |

### run dispatch

`oxo run dispatch <run> <task> [--agent <agent>] [--model <model>] [--effort <effort>] --json`
starts a worker on a ready task where the run works, with the agent, model and effort the
coordinator's brief lists for the task; without `--agent` the runner's default agent, without
`--model` and `--effort` the agent's own. The worker gets the task's brief. The coordinator runs it.

```json
{ "schemaVersion": 1, "runId": "run_8f2c", "taskId": "task_b2" }
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `runId` | string | The run. |
| `taskId` | string | The task the worker started on. |

### run wait

`oxo run wait <run> [--timeout <seconds>] --json` waits until a worker of the run finishes, fails,
asks or is blocked, at most `--timeout` seconds (540 without it, below the ten minutes an agent's
shell call gets), and answers that news and any that arrived with it. Each piece of news is answered
once: the next wait answers newer news only. An empty `events` means nothing arrived before the
timeout; wait again. The coordinator runs it.

```json
{
  "schemaVersion": 1,
  "runId": "run_8f2c",
  "events": [
    {
      "kind": "finished",
      "taskId": "task_a1",
      "summary": "Built the open view",
      "result": "Built and committed; all gates pass."
    },
    {
      "kind": "asking",
      "taskId": "task_b2",
      "questionId": "msg_31",
      "question": "Which base branch does the story mean?"
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `runId` | string | The run waited on. |
| `events` | array | The news in the order it arrived; empty after the timeout. |
| `events[].kind` | string | `finished`: the worker finished its task, problems it found included. `failed`: the worker could not finish it. `asking`: the worker asks the coordinator. `blocked`: the worker stopped and needs the coordinator, such as after ending its turn without a report. |
| `events[].taskId` | string or null | The task. Always set for `finished` and `failed`; null for `asking` and `blocked` when the runner names no task. |
| `events[].summary` | string | `finished`, `failed` and `blocked`: the one-line summary. |
| `events[].result` | string | `finished` and `failed`: what the worker did, found and left open. |
| `events[].questionId` | string | `asking` only: the question as the runner names it. |
| `events[].question` | string | `asking` only: the question. |
| `events[].reason` | string | `blocked` only: why the worker stopped, as the runner says it. |

### run complete and run fail

`oxo run complete --summary <line> --result <text> --json` reports the task the caller's session
holds as completed to the run's coordinator; `oxo run fail` with the same options reports that the
worker could not finish it, such as without access to the repository. Finished work is `complete`
even when it found problems; `--result` lists them. The worker that holds the task runs it in its
own session; the runner finds run and task by that session, since a worker's brief is written
before the runner names them. Both exit 1 as well when the caller's session holds no task.

```json
{ "schemaVersion": 1, "runId": "run_8f2c", "taskId": "task_a1", "outcome": "completed" }
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `runId` | string | The run. |
| `taskId` | string | The task reported. |
| `outcome` | string | `completed` or `failed`. |

### run wait-hooks

`oxo run wait-hooks <run> [--timeout <seconds>] --json` returns
`{ "schemaVersion": 1, "run": "<run>", "pending": false }` when the run has no pending waits.
It returns with `pending: true` if this call exhausts its time budget, which defaults to 540 seconds
and is capped there. Repeat until `pending` is false. The action's configured deadline and the
sequence of waiting hooks continue across calls. `run dispatch` refuses to start another task
while the run has pending waits.

### run hook-result

The agent hook's prompt includes `oxo run hook-result <run> <action>`. Run it from the
session's checkout when the hook task succeeds. For failure, add `--result "<reason>"`.
The first result stands, including when a second call repeats it. An unknown agent action
fails. With `--json` the response is
`{ "schemaVersion": 1, "run": "<run>", "action": "<action>", "reported": true }`.

### run actions

`oxo run actions <run> --json` returns `{ "schemaVersion": 1, "run": "<run>", "actions": [] }`
with one entry per started action in the order they started, also after the run ends. No matching
actions gives an empty array. Each entry contains the input object `event`, `action` and
`status`. The action contains either `command` or `agent` and `prompt` with any configured
`model` and `effort`.

| Status | Additional fields |
| --- | --- |
| `running` | None |
| `succeeded` | None |
| `failed` | `exitCode` (null when no exit code was available) and `output` (combined stdout and stderr or the agent failure reason) |
| `aborted` | `reason` explains why the result is unknown, such as a session closing before reporting |
| `wait_exceeded` | None. The wait expired and the action can still finish. This status remains visible after it finishes. |

Add the following key to the project file `.oxolotl/oxolotl.json` or your personal settings
(`$XDG_CONFIG_HOME/oxolotl/settings.json` or `~/.config/oxolotl/settings.json` on Linux,
`~/Library/Application Support/oxolotl/settings.json` on macOS, `%APPDATA%/oxolotl/settings.json`
on Windows).

```json
{
  "hooks": [
    { "on": "run.ended", "command": "./notify.sh" },
    { "on": "run.ended", "agent": "codex", "prompt": "/open-pr", "wait": true }
  ]
}
```

**A project hook starts actions on every computer that starts a run of the project.**
Review the actions before starting. Start validates both arrays and takes a snapshot of both.
`oxo check` reports invalid project hooks as `invalid-setting` and checks each leading skill
in a project agent hook for availability and model invocation.

Each matching action starts once per transition. A command receives one JSON object on stdin.
An agent hook takes `agent` and `prompt`, with optional `model` and `effort`. It opens its own
session with the prompt and the event. Write a leading skill as `/skill` or `$skill`, optionally
qualified as `plugin:skill`. The session starts it in the agent's syntax.

The run continues immediately unless the hook sets `"wait": true`. An agent that changes
files sets `"wait": true`. Waiting hooks for one event execute serially, project hooks first,
in their file order. Success, failure or abortion releases the wait. Only hooks with
`"wait": true` may set `"timeout"`, in positive whole seconds. The default is 600 seconds.
Expiry releases the wait and leaves the action running. Actions work in the run's checkout.
For `run.merged` they work in the checkout the run started from.

Every event carries `event` (the name below), `run` (run ID), `branch` and `base` (run and
starting branches, equal without a worktree), `merge` (the original gate, `human` or `auto`)
and `commit` (checkout HEAD at the transition, the report commit for item, feature and run
ends, or the merged commit for `run.merged`).

| Event | When | Additional fields |
| --- | --- | --- |
| `run.started` | After the coordinator starts | None |
| `step.started` | After dispatch starts a worker | `item` ID and `step` from the task title, including any round suffix |
| `step.ended` | When the coordinator receives the task result through `run wait` | `item`, `step` and `outcome` (`completed` or `failed`) |
| `user.needed` | Each time the coordinator reports a question before asking the user | `item` ID and `question` text |
| `item.ended` | After the item ends | `item` ID, checkout-relative `report` path and `outcome` (`completed`, `stopped` or `deferred`) |
| `feature.completed` | When the completed item delivers the feature's last open story or bug | `feature` ID |
| `run.ended` | After the last item or an early stop or deferral | Same fields as `item.ended` |
| `run.merged` | After a successful `run merge` or automatic merge by `run advance` | None |

### run needs-user

When a hook listens for `user.needed`, the coordinator's brief asks it to call
`oxo run needs-user <run> <id> "<question>" --json` before each question to the user.
The response contains `schemaVersion` (1), `runId`, `item` and `question`. A worker's
`run ask` reaches the coordinator and emits no event.

### run point and run points

Before finishing a task, its worker calls
`oxo run point <id> <choice|action> <text> <reason> --json` once for each choice it made
or action it leaves to the user. Quote text and reason as separate arguments. The runner
identifies the run and step by the task the caller holds for the item. Missing or blank
arguments and unknown kinds exit 2 with the allowed kinds and write nothing. A caller
without that task exits 1. Use `run ask` when work needs an answer.

`oxo run points <run> --json` reads all points in recording order from any worktree of the
same clone, even after the session and run end. Both commands return `schemaVersion` 1
and a `points` array. The write returns the single point just added. A read with no
points returns an empty array. A damaged entry fails the read with its cause.

| Field in each point | Type | Meaning |
| --- | --- | --- |
| `kind` | string | `choice` to confirm or `action` for the user. |
| `text` | string | What the worker chose or asks the user to do. |
| `reason` | string | Why the worker chose it or the action is needed. |
| `item` | string | Work item ID. |
| `step` | string | Step from the task title, including the round suffix when present. |
| `run` | string | Run ID. |

### run ask

`oxo run ask <question> --json` puts a question to the coordinator of the worker's run and
returns at once; the worker ends its turn, and the answer arrives as a message in its session. A
worker runs it.

```json
{ "schemaVersion": 1, "questionId": "msg_31" }
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `questionId` | string | The question as the runner names it; `run wait` of the coordinator names it as well. |

### run answer

`oxo run answer <run> <question> <answer> --json` answers a worker's question, `questionId` of an
`asking` event of `run wait`; the asking worker gets the answer as a message. The coordinator runs
it in its own session.

```json
{ "schemaVersion": 1, "runId": "run_8f2c", "questionId": "msg_31" }
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `runId` | string | The run. |
| `questionId` | string | The question answered. |

## run defer

`oxo run defer <id> [--pipeline <name>] [--run <run>] --json` defers an item at any point in its run, including
before its first verdict or while work is in progress. Run it in the run's checkout. It
uses the named run or finds the newest run of the item. It adds an end report to
`.oxolotl/runs/<id>.md` and commits that file alone on the branch. An id
with `/` yields subfolders. The verifier's findings in that file stay above the end report.
Under `## End report` it names the conclusion, every criterion with its tick and verdict lines,
the latest fix round and configured limit, under `### Changed tests` every existing test file the
build changed or removed, and every task with its state. Changed tests come from the diff from the
commit at the item's first build dispatch to its latest `built`, including fix rounds. The run
record keeps that start separately for each item. Without a recorded start, the report marks
the comparison as limited and compares the parent of `built` with `built`. Among files matching
`tests` of `.oxolotl/oxolotl.json`, each file that existed at the start and differs gets one line, `- <file>: changed|removed, <n> lines removed, <m> added`,
or `binary` in place of the counts; `(none)` without such a file, `(no build recorded)` without
`built`, and a sentence that the test globs are not set without `tests`. Executed tasks list
their step, role, agent, model, effort, tokens, cost, duration and `User messages: <n>`, the
number of messages the user typed into the task's session, without the dispatch prompt and the
runner's notices; the report holds the count, never the text. Missing measurements read
`not available (<reason>)`. The pipeline defaults to `default`. A later call replaces the end report, and an
unchanged report adds no commit. The coordinator ends the run after recording the deferral.

```json
{
  "schemaVersion": 1,
  "story": "release-1/010-alpha/010-open",
  "runId": "run_8f2c",
  "rounds": 2,
  "report": {
    "file": ".oxolotl/runs/release-1/010-alpha/010-open.md",
    "commit": "4f1c2e9d0b7a6c5e3f2a1b0c9d8e7f6a5b4c3d2e"
  }
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `story` | string | The id of the item deferred. |
| `runId` | string | The run as the runner names it. |
| `rounds` | integer | The latest fix round for the item, or 0 before its first round. |
| `report.file` | string | The report, relative to the project root. |
| `report.commit` | string | The commit that holds the report. |

The command exits 1 and names the reason on stderr if it cannot find the item or its run,
read the pipeline or the run's tasks, or write and commit the report.
Without `--json` it prints `deferred <id>: end report <file> in <commit>`; that text is no contract.

## run finish

`oxo run finish <id> <run> <tasks_completed|stopped> [--pipeline <name>] --json` records the
same report, using the given run. The coordinator calls it with `tasks_completed` once an
item's tasks without verification have completed, or with `stopped` after the user ends
work at a decision point. Run it in the run's checkout. The JSON fields are the same as
for `run defer` and describe the item that ended.

## ui

Run `oxo ui` and open its printed link in a browser. The fragment holds the token. Keep the
link private. The page and JavaScript are public and contain no project data. The browser
sends the token in a bearer header for project data, appearance and events. Appearance is
stored per project in the user's UI state.

By default the server listens on 127.0.0.1. Use `--bind <ip>` to listen on one private
address (10/8, 172.16/12, 192.168/16, 100.64/10 or fc00::/7) or loopback. HTTP is
unencrypted. Use a trusted network or an encrypted private tunnel.

`oxo ui [--bind <ip>] --json` serves the views' requests and events of the project in the current folder over
HTTP until it gets SIGINT or SIGTERM, and prints one line once it listens: the
address and the token every data request carries as `Authorization: Bearer <token>`. A data request
without the token, or with another, gets 401. The port is free and new on each start, the token
too.

```json
{ "schemaVersion": 1, "address": "http://127.0.0.1:41234", "token": "0dJ2…" }
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `address` | string | `http://127.0.0.1:<port>`: by default, or the single address named by `--bind`. |
| `token` | string | 43 characters of base64url, 256 random bits. |

In a terminal of a host that labels its terminals, the server also names its project, address and
token in its terminal's labels while it serves, so the host's pane finds it (`docs/components.md`
names the hosts).

The HTTP side is internal to oxolotl and its hosts, like the requests and events between editor
and worker, and unversioned: `POST <address>/requests/<name>` with the request's input as JSON
body answers the facade's answer as JSON; `GET <address>/events` keeps one connection open and
sends each event of the facade as `event: <name>` and `data: <payload as JSON>`
(`docs/components.md`, `ui-server`).
For a request that takes a project, send `null` or the project path from `project.focused`.

## migrate

`oxo migrate [--dry-run] --json` lifts a project from the earlier rqm format into the format
of `docs/domain-model.md` ("Changes against the earlier rqm format") and prints what it changed,
or with `--dry-run` what it would change, writing nothing. A second run plans nothing.

- `status:` goes from every file; `triage:` becomes `disposition:`.
- `review: pending` on a story, bug, todo or debt becomes `review: required` with `built: <HEAD>`,
  without a verdict.
- Any other story or bug with at least one ticked criterion and without `built`, `verified`,
  `changes` and `review` gets `built: <HEAD>` and `verified: <HEAD> rqm-migration`, and each open
  criterion the line `- unmet: offen bei der Migration aus rqm` below it.
- A debt under `debt/` gets `area: code`, `trigger: [read]` with `paths` or else
  `trigger: [review]`, `size` from its body line `Size: S|M|L`, which goes, and `state: open`.
- A `blocked_by` entry that names an item with `archive:` and no story or bug below it goes.
- `HISTORY.md` of the work store moves to `docs/requirements-history.md`, and the link
  `.claude/rules/debt` goes.
- `archive`, `review`, `skill`, `prototype` and every unknown key stay.

```json
{
  "schemaVersion": 1,
  "dryRun": true,
  "files": [
    {
      "file": "reqs/release-1/020-shop.md",
      "edits": [
        { "edit": "drop-key", "key": "status", "value": "doing" },
        { "edit": "rename-key", "from": "triage", "to": "disposition" },
        { "edit": "drop-blocker", "blocker": "release-1/010-archived" }
      ]
    }
  ]
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | integer | Version of this output, currently 1. |
| `dryRun` | boolean | True with `--dry-run`: nothing was written. |
| `files` | array | One entry per changed file, ordered by path, the link last; empty once the project is lifted. |
| `files[].file` | string | The path relative to the project folder. |
| `files[].edits` | array | The changes to the file, in order; `edit` names the kind. |
| `edit: drop-key` | `key`, `value` | The frontmatter key went; `value` as it was written. |
| `edit: rename-key` | `from`, `to` | The key was renamed, its value kept. |
| `edit: set-key` | `key`, `value` | The key was set to `value` as written, a list as `[a, b]`. |
| `edit: drop-blocker` | `blocker` | The id went from `blocked_by`; the key goes with its last id. |
| `edit: drop-line` | `line` | The body line went. |
| `edit: add-line` | `line`, `criterion` | `line` was added right below the criterion. |
| `edit: move` | `to` | The file moved to `to`, relative to the project folder. |
| `edit: delete` | | The file or link went. |

It exits 1 and names the reason on stderr, writing nothing, when `git status` shows uncommitted
changes or untracked files, when the project has no commit, and when a todo has `status: done`
without `done:`. It never commits. Without `--json` it prints each file with its changes indented
and a summary line; that text is no contract.
