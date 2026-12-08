# oxolotl

A software factory in a tab of its own: the map of your project with the agents at work on it, its
requirements, runs, pipelines and settings, and the start of a run or a session.

![oxolotl](preview.png)

oxolotl's pane comes with its command line, not as files you copy. To add it, run these in a
terminal of the herdr app, in the folder of the person's project (a Git repository):

```sh
npm install -g oxolotl
oxo init
```

This is the one install path, the one of the [README](README.md#herdr-app); it needs Node.js 24 or
later. Leave `mods/oxolotl/` of this folder uncopied: `oxo init` writes the pane to
`mods/oxolotl/` of the app's home, checks it with `herdr-app check` and replaces what is there.
Tell the person before you run it that `oxo init` also writes to their project: settings under
`.oxolotl/`, agent instructions, skills and agent hooks.

Then open the tab in the project's space: "oxolotl" in the command palette, or
`herdr-app do mod.open --name oxolotl` while that space is shown.

## What you see

- A tab named "oxolotl" whose only pane is the mod, over the window's whole width.
- A head with the tabs Work, Runs, Settings and Start; under Work the views Map and List, under
  Settings the views Settings and Pipelines.
- A line "Connected to oxo ui · <project folder>", the view's heading and the view.
- The map: the project's epics, features, stories and bugs as stars on branches, and the agents at
  work as badges on the stars.
- The app's theme colors, with the accent for selection and the main action. English, and German
  when the locale says so.

## How it behaves

- Every view shows loading, empty, error with the next step, and content.
- Opening the palette entry again shows the space's open tab instead of a second one.
- Agents show as working, blocked, done or idle on the stars they work on; clicking one brings its
  terminal to the front.
- Left and right switch views unless the view uses the arrows itself, as the map does.

## Built from

- One mod, `mods/oxolotl/`, which `oxo init` writes from the installed command line; no layout.
- The `herdr` functions and commands: spaces, panes, `tab.new`, `tab.select`, `agent.focus`.
- Programs it runs: `sh` (the locale), `git` (the project's root), `hc`, and `oxo ui`, a server on
  loopback with a token that serves the views' data of the project and can start agents.
- Network: that loopback address only.

## Watch out

- Do not rebuild the pane from this brief: without the command line it has nothing to show.
- herdr-core runs programs with the login `PATH`; `oxo init` records how to start `oxo ui`, so run
  it again after you move or update Node.js.
- The agents of a run work with the person's rights; oxolotl does not restrict them.
- The app has no editor: opening a file from a view is refused with the file's path.

## Done when

- `herdr-app check` passes for `mods/oxolotl` in the app's home.
- The oxolotl tab reads "Connected to oxo ui" with the project's folder.
