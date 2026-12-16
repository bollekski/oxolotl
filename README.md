<p align="center">
  <img src="docs/brand/logo.png" alt="oxolotl" width="320">
</p>

This is an early release with possible breaking changes, and feedback is welcome.

<h3 align="center"> :) </h3>

≽(• ‿ •)≼

**A software factory that takes you from idea to solution.** Guided planning, an ordered backlog,
automatic agent pipelines, independent review, and a factory that improves from its own runs.

<p align="center">
  <img src="assets/map.png" alt="The map of an online shop: an epic branches into product catalog, customer accounts and shopping cart, each with its progress" width="800">
</p>

## What you get

- **Guided setup.** No forms to fill in: the operator, an agent session, asks what you want to
  achieve and sets up a new or an existing project with you.
- **Planning and architecture.** Turn conversations, notes and documents into a goal, a project
  size, and recorded decisions on architecture, stack and principles.
- **A backlog agents can build from.** Epics, features, stories and bugs with acceptance criteria
  and dependencies, as files in your repository or as GitHub Issues.
- **Automatic pipelines.** Pick the work and start a run. Agents such as Claude Code and Codex
  build, test, review and fix it on a branch of its own, one item after another or in parallel.
- **Proof instead of trust.** In the default pipeline, someone other than the builder checks every
  delivery against its acceptance criteria. You choose more review, or less.
- **A companion for critical sessions.** A second agent follows a planning or decision session,
  checks every turn and speaks up only when something does not fit.
- **Self-improving, with evolution.** Turn on coaching, and a coach reads what past runs left
  behind and proposes better pipeline steps, one change at a time. By default you decide on each.
- **Hooks for the rest.** Get a message when a feature is done, open a pull request when a run
  ends, deploy after a merge.

You see it all at a glance: a map of branches and leaves, with work at the leaves and agents shown
where they work. You decide what only a human can decide.

<p align="center">
  <img src="assets/runs.png" alt="The runs of oxolotl's own project: one run in progress with ten build and review tasks, finished runs below it" width="800">
</p>

## Supported hosts

oxolotl runs in these hosts:

- [Orca](https://github.com/stablyai/orca), as a plugin
- [herdr app](https://herdr.dev), as a mod

## Install

### Orca

Install oxolotl from Orca's community plugin catalog and approve it when Orca asks: under
Settings → Plugins → Add marketplace, add `https://github.com/stablyai/orca-community-plugins.git`
with ref `main` once, then install oxolotl from it. That is the only step: the plugin brings its
own command line, which runs on Orca's runtime, so you need neither Node.js nor npm.

### herdr app

In a terminal of the herdr app, in the folder of your project, a Git repository (Node.js 24 or
later):

```sh
npm install -g oxolotl
oxo init
```

Then open **oxolotl** in the command palette. It opens as a tab of the space, connected to the
space's project.

### Optional: the command line in your own terminal

To use oxolotl from your own terminal, install the `oxo` command with npm (Node.js 24 or
later):

```sh
npm install -g oxolotl
oxo --help
```

The npm package also carries the skills for single agent sessions. See
[oxolotl in a terminal](docs/terminal.md).

## First run

1. In Orca, open the workspace of your project, a Git repository, and click **oxolotl** in the
   status bar. The oxolotl editor opens.
2. A project that is not set up yet shows **Start setup**. Click it, review the installation paths
   and select **Install and start**. The operator first asks what you want to achieve, including
   when you bring an existing project. It uses your answer to work out the project goal and scope
   with you in the North Star. Sizing recommends the further stages. When setup is done, the editor
   shows the map.
3. On the map, select a story and click **Start**. Choose **Run** and click **Start run**. Agents
   build, test and review the story; the map shows where they work.

Use `/oxo-setup factory` in an agent session when you want to configure automated runs.

When a start needs to install or update bundled skills, oxolotl lists the files for the agents
it will start and asks for confirmation. Setup uses the **Operator agent** in Orca's oxolotl
plugin settings. Set it to `codex` to run setup with Codex and install its skills in
`.agents/skills`. To set up the project from a terminal, run `oxo init`. To remove the installed
skills, use **Settings → Skills → Remove skills** or run `oxo skills remove`. Edited and personal
files remain in the project.

<p align="center">
  <img src="assets/list.png" alt="The list of a project: epics, features, stories and bugs with what each waits for" width="800">
</p>

With GitHub as the issue tracker, sign in before setup:

```sh
gh auth login
```

With GitHub as the issue tracker, oxolotl reads its token from `GITHUB_TOKEN`, or, when that is
unset, by calling `gh auth token`.

## Pipelines

A pipeline says which agents work on an item and in which order: who builds it, who checks
it, how often a finding goes back for a fix, and who merges the result. It lives in
`.oxolotl/pipelines/<name>.json` and composes steps from `.oxolotl/steps/<id>.md`. Setup
writes the pipeline `default` (build, verify, two fix rounds). **Settings → Pipelines** shows
them, and the operator writes a new one with you: run `/oxo-operator` in an agent session.

A step is a brief with a frontmatter. `kind` is `build`, `verify` or `fix`; `agent`,
`model` and `effort` are optional and fall back to the runner's defaults. The brief can use
the placeholders `{id}`, `{story}`, `{refs}`, `{principles}` and `{verify}`; oxolotl
appends how the step records its result.

`.oxolotl/steps/build.md`:

```markdown
---
kind: build
agent: codex
model: gpt-6.2-sol
effort: medium
---

Build {id} until every gate passes. Ask the user in this terminal when the item leaves the
expected behavior unclear.

Item:
{story}

References:
{refs}

Principles:
{principles}

Gates:
{verify}
```

`.oxolotl/steps/check-criteria.md`:

```markdown
---
kind: verify
agent: claude
model: sonnet
---

Check every acceptance criterion of {id} against the build and run every gate.

Item:
{story}

Gates:
{verify}
```

### A quick pipeline for low risk

One agent builds, another checks the acceptance criteria, and the run merges on its own once
every item is verified. `.oxolotl/pipelines/quick.json`:

```json
{
  "steps": [
    {
      "step": "build"
    },
    {
      "step": "check-criteria",
      "deps": [
        "build"
      ]
    }
  ],
  "merge": "auto"
}
```

### A careful pipeline for high risk

After the build, two reviews run in parallel: one against the spec, one against the project's
principles. An unmet verdict sends the item to the fix step, at most twice, and the merge stays
with you. `coordinator` picks the agent that drives the run.
`.oxolotl/pipelines/careful.json`:

```json
{
  "coordinator": {
    "agent": "claude",
    "model": "sonnet"
  },
  "steps": [
    {
      "step": "build"
    },
    {
      "step": "review-spec",
      "deps": [
        "build"
      ]
    },
    {
      "step": "review-rules",
      "deps": [
        "build"
      ]
    }
  ],
  "fix": {
    "step": "fix",
    "rounds": 2
  },
  "merge": "human"
}
```

`review-spec`, `review-rules` and `fix` are step files like the ones above, with
`kind: verify` for the reviews and `kind: fix` for the fix. Each `step` names a step file,
`deps` names the steps it waits for. Without `fix`, the first unmet verdict ends the run.

Choose the pipeline when you start a run, in the editor or on the command line, and check the
files after an edit:

```sh
oxo run start 010-shop/030-cart/030-count --pipeline careful
oxo check
```

<p align="center">
  <img src="assets/compose-run-herdr.png" alt="Compose run in the herdr app: three stories in order, two with a verify step, and the pipeline default in a new worktree" width="800">
</p>

## What else you can do

Get a message when a feature is done, deploy after a merge, open a pull request at the end of a run:
[What you can do with oxolotl](skills/oxo-operator/possibilities.md) lists wishes and their means,
and what differs between hosts. Or ask the operator: run `/oxo-operator` in an agent session.

## Settings

Setup writes the project settings to `.oxolotl/oxolotl.json`. You never have to edit this file;
change it only when you want to adjust what setup chose. Commit it with your project.

### Model suggestions

Open **Settings → Pipelines**, **Start** or **Compose run** to load the installed agents’ local model
catalogs. Pick a model to see its effort levels. You can also type a model or effort. The
agent and runner decide which combinations they accept. Changing suggestions leaves saved
pipelines untouched.

Both hosts read the same optional user file. On Linux it is
`$XDG_CONFIG_HOME/oxolotl/models.json` or `~/.config/oxolotl/models.json`. On macOS use
`~/Library/Application Support/oxolotl/models.json`, on Windows `%APPDATA%\oxolotl\models.json`.

```json
{
  "codex": {
    "my-model": ["medium", "high"]
  },
  "agy": {
    "my-model-with-level": null
  }
}
```

Use the agent name from a pipeline. Each model ID adds a suggestion or replaces that model’s
effort list. Use `null` for a model without effort. Reopen the view to pick up changes.
A missing local catalog uses built-in suggestions. If a file is unreadable, the error names
the file to fix. Adding an agent here requires a runner that can already start it.

## Security

The agents of a run work with your rights as a user: your file system, your network, your Git
and GitHub credentials (for example `gh auth token` and `git push`). oxolotl does not restrict
them. Start runs only in projects whose content you trust.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
