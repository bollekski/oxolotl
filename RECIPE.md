# oxolotl

A software factory that takes you from idea to solution. Plan architecture and backlog in a guided
conversation, then let automatic pipelines of Claude Code and Codex build, test and review each
story, and follow every run in a herdr tab. A companion double-checks critical sessions, and
evolution, once turned on, improves your pipelines from past runs.

![oxolotl](preview.png)

The [README](https://github.com/bollekski/oxolotl#readme) explains what oxolotl does, its first
run, pipelines and security.

oxolotl's pane comes with its command line, not as files you copy. To add it, run these in a
terminal of the herdr app, in the folder of the person's project (a Git repository):

```sh
npm install -g oxolotl
oxo init
```

This is the one install path, the one of the [README](https://github.com/bollekski/oxolotl#herdr-app); it needs Node.js 24 or
later. Leave `mods/oxolotl/` of this folder uncopied: `oxo init` writes the pane to
`mods/oxolotl/` of the app's home, checks it with `herdr-app check` and replaces what is there.
Tell the person before you run it that `oxo init` also writes to their project: settings under
`.oxolotl/`, agent instructions, skills and agent hooks.

Then open the tab in the project's space: "oxolotl" in the command palette, or
`herdr-app do mod.open --name oxolotl` while that space is shown.

## What you see

- A tab named "oxolotl" whose only pane is the mod, over the window's whole width.
- Work shows a searchable tree of epics, features, stories and bugs.
- Runs shows what is in progress and what is finished, each run with its tasks, its open points and
  the Merge button. Compose run picks the stories, their order and the pipeline.
- The header shows the project, Work and Runs tabs, the Agents menu, Start and Settings buttons and
  a connection indicator. Agents starts the operator, the coach or a companion, a second agent
  beside a session you pick. Settings includes Pipelines.
- The app's theme colors, with the accent for selection and the main action. English, and German
  when the locale says so.

## How it behaves

- Every view shows loading, empty, error with the next step, and content.
- Opening the palette entry again shows the space's open tab instead of a second one.
- Left and right switch views unless the current control uses the arrows.

## Built from

- One mod, `mods/oxolotl/`, which `oxo init` writes from the installed command line; no layout.
- The `herdr` functions and commands: spaces, panes, `tab.new`, `tab.select`, `agent.focus`.
- Programs it runs: `sh` (the locale), `git` (the project's root), `hc`, and `oxo ui`, a server on
  loopback with a token that serves the views' data of the project and can start agents.
- Network: the pane uses that loopback address only. With GitHub as the issue tracker, `oxo ui`
  also calls GitHub's API, with the token from `GITHUB_TOKEN` or `gh auth token`.

## Watch out

- Do not rebuild the pane from this brief: without the command line it has nothing to show.
- herdr-core runs programs with the login `PATH`; `oxo init` records how to start `oxo ui`, so run
  it again after you move or update Node.js.
- The agents of a run work with the person's rights; oxolotl does not restrict them.
- Opening a requirement file starts `vi` in a new terminal tab. Make sure `vi` is on the app's `PATH`.

## Done when

- `herdr-app check` passes for `mods/oxolotl` in the app's home.
- Work shows the project name and the connection indicator's tooltip reads "Connected to oxo ui".
