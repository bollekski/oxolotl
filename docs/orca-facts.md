# Orca facts

What oxolotl relies on from Orca, harvested on 2026-11-23 from earlier measurements. Every
entry names the Orca version it was measured on (or read in Orca's code) and the date. A fact
holds for that version only; re-measure before building on it after an Orca update.

## Plugin worker

- The worker (`execution: trusted-worker`) is a Node process of its own (v24) with the user's
  rights; `fs`, `fs.watch`, `child_process` and `fetch` work. (1.4.255, 2026-11-10)
- Its environment holds only `HOME`, `LANG`, `PATH` and `ELECTRON_RUN_AS_NODE`, cwd `~`, no
  `ORCA_TERMINAL_HANDLE`. (1.4.261, 2026-11-17)
- `orca` on the worker's `PATH` may be a different program (on Linux, the screen reader).
  Orca's CLI is `resources/bin/orca-ide` next to `process.execPath` (`/opt/Orca/orca-ide`).
  On Linux, Orca's terminals carry a shim named `orca` at the front of `PATH`. (1.4.256, 2026-11-12)
- On Windows `Get-Command orca -All` in an Orca terminal finds two programs, `orca.exe` first and
  `orca.cmd`, both in `%LOCALAPPDATA%\Programs\orca\resources\bin`, and no shim before them.
  (`Get-Command` on one Windows machine, file version 1.4.309 of `orca.exe`, 2026-12-15)
  For `execFile("orca")`, [Node 24's Windows lookup](https://github.com/nodejs/node/blob/v24.x/deps/uv/src/win/process.c#L275-L303)
  tries `.com` and `.exe` in the current directory and then on `PATH`. With no earlier match,
  it starts the installed `orca.exe` without a shell and skips `.cmd` and `.ps1`.
- A worker is not a daemon. Without a hook or status-bar entry Orca stops it after 5 minutes idle
  (`idleReapMs` 300000); with `main` and at least one hook or status-bar entry it stays warm.
  What must survive lives in `orca.storage` or on disk. (code, 1.4.259, 2026-11-16)
- `orca.events.on` in the worker keeps every handler of an event, in a set per event; Orca
  calls them one after the other for each delivery, logs a handler's error and still calls the
  rest, and `dispose` removes only its own handler. (`out/main/plugin-host-entry.js`, 1.4.287,
  2026-12-03)
- Until the user approves the plugin's current version, every host call fails with
  `consent_required`; the worker keeps restarting. Work needed at activation has to retry.
  (code and log, 1.4.263, 2026-11-19)

- Orca transpiles a `.ts` worker and editor when it loads them and resolves a relative
  `./x.js` import to `x.ts` and a bare import from the plugin folder's `node_modules`, so
  `main` and the editor entry point into `src/` without a build step. A plugin installed
  from Git lacks `node_modules`. (`orca plugin test`, `orca plugin check` and a dev-loaded
  worker, 1.4.272, 2026-11-24)
- `editor.open` takes `path` relative to the workspace; an absolute path fails with "path must
  be relative and inside the workspace". (1.4.x, measured before 2026-11-23; seen again 2026-11-25)
- Since host API 1.6, an editor frame can read the effective file editor typography with
  `orca.host.call("editor.readTypography")` and subscribe with
  `orca.on("editor.typography.changed", handler)`. The event carries the same typography as the
  call, including the zoom-adjusted `fontSize` in CSS pixels. Both work without a capability.
  (installed `orca-frame.d.ts`, `orca-host.d.ts` and host method declaration, 1.4.290, 2026-12-04)
- `workspace.readContext` names `workspaceId`, the id `workspace.list` gives the focused
  workspace. (1.4.272, 2026-11-24)
- `orca.panels.post(event, payload)` reaches every open panel and editor of the plugin, which
  hears it through `orca.plugin.on(event, handler)`; fire and forget, at most 256 KiB and 200 per
  10 s. (typings and a live editor, 1.4.273, 2026-11-24)
- The idle reaper skips a worker with a request in flight and counts from its last activity; an
  editor that sends a request every minute kept its worker running past 5 minutes without input.
  (code and a live editor, 1.4.273, 2026-11-24)
- A custom editor has no `<entry>.check.ts` scenarios; `orca plugin shot --editor <file>` shoots
  the real editor with its worker. (1.4.272, 2026-11-24)
- `orca plugin shot --editor --act` runs its acts in the hidden window without animation frames:
  a transform that waits for `requestAnimationFrame` stays at its first value until the capture,
  so `{"click":[x,y]}` aimed at what the PNG shows can miss. Keys reach the focused element;
  arrow keys go as `"Right"`, `"Left"`, `"Up"`, `"Down"`, and `"Enter"` on a `button` does
  not click it while `"Space"` does. At most 20 acts. (1.4.273, 2026-11-25) An editor waits for an
  animation frame before it asks the worker again, so a shot's acts do not show later changes.
- The worker brings any terminal to the front with the host call `terminal.focus` `{terminalId}`,
  which answers `{focused}` (false when a newer focus won) and runs on the desktop app only; it
  needs `workspace:write`, whose description names "focus their terminals". `terminal.read`
  `{terminalId, maxLines}` (at most 2000) needs `terminal:read`. A new capability sets a dev-loaded
  plugin to `pending` until the user approves it. (typings and `plugin list`, 1.4.273, 2026-11-25)
- Measured through `orca plugin dev request` with `workspace:read`, `workspace:write`,
  `agent:read` and `terminal:read` approved: `terminal.focus` on another workspace's agent
  terminal answered `{focused: true}` and brought its tab to the front; `terminal.read` answered
  the newest lines with `truncated: true` when the terminal held more; `agents.list`
  `{workspaceId}` named the workspace's agent terminals with `terminalId`, `title`, `agent` and
  `state` (`working`, `done`), and none of a run's worktree, which is a workspace of its own.
  (1.4.273, 2026-11-25)
- `agents.list` `{workspaceId}` gives each agent `stateStartedAt` and `task: {title}` (cut at 512
  characters), the title of the orchestration task Orca dispatched to the agent's pane, or
  `task: null` once that dispatch is `completed`, `failed` or `circuit_broken` and for an agent
  without one. Orca reads the titles from its orchestration database, at most once a second, in
  process; the call starts no CLI. It lists at most 50 agents per workspace, newest state first.
  (code, 1.4.287, 2026-12-03; not measured through a plugin)
- The host call `terminal.list` `{workspaceId}` answers `{terminals, truncated}`, each terminal
  with `id`, at most 50, in the worker only. `id` is the terminal's handle, as `agent launch`
  answers it. (typings and the app's code, 1.4.273, 2026-11-25)
- The host call `commands.run` `{action}` runs a built-in action in Orca's window, desktop app
  only; `sidebar.sourceControl.toggle` opens Source Control or closes it while open. It needs
  `workspace:write`. (typings and the app's code, 1.4.273, 2026-11-25)
- A dev-loaded worker keeps its code until `orca plugin restart <key>` stops it; the editor
  reloads on its own. (1.4.273, 2026-11-25)
- A plugin loaded from a local folder has the key `local.<id>`, so oxolotl's is `local.oxolotl`.
  (1.4.273, 2026-11-25)

- Every call of Orca's CLI from the worker starts a process of its own, a bash launcher and
  Electron as Node: `run-list`, `task-list`, `terminal show` and `terminal list` took 530 to
  570 ms each, eight `run-list` calls at once 2.6 s together, the CPU busy throughout. Host calls
  (`orca.host.call`) run inside Orca's process. (measured with `orca-ide` outside a terminal,
  1.4.287, 2026-12-03)
- Orca's host API offers per the typings: `agents.list` names for each agent `task?: {title}`, the
  dispatched task, and `stateStartedAt`; `workspace.list {includeStatus}` adds each workspace's
  agent status (`working`, `permission`, `done`, `active`, `inactive`) in one call;
  `agent.launch`, `terminal.create`, `terminal.close` and `workspace.create` exist as host
  calls. No host call reads orchestration runs or tasks. (typings
  `resources/plugins/types/orca-host.d.ts`, 1.4.287, 2026-12-03)

## Plugin CLI in an agent's terminal

Measured on Linux in a claude worker's terminal of a run, in the run's worktree; Orca's app ran
1.4.273, `orca --version` and `/opt/Orca` were 1.4.274.

- `ELECTRON_RUN_AS_NODE=1 /opt/Orca/orca-ide <file>.ts` runs a `.ts` file with Orca's own Node
  (v24.22.1, type stripping): a throwaway file with a type annotation and a `node:fs` import
  printed its output, both from the scratch folder and as a relative path in the worktree;
  `process.execPath` is `/opt/Orca/orca-ide` and cwd the terminal's folder. (1.4.274, 2026-11-25)
- That runtime resolves a relative `./x.ts` import, but `./x.js` pointing at `x.ts` fails with
  `ERR_MODULE_NOT_FOUND`: the `.js`-to-`.ts` mapping exists only in the plugin worker's
  loader. (1.4.274, 2026-11-25)
- The agent's terminal names no runtime binary: `ORCA_CLI_COMMAND` and `orca` on `PATH` are
  a shim that runs `/opt/Orca/resources/bin/orca-ide`, a bash script, not Electron. The
  binary is the worker's `process.execPath` (Plugin worker), so the worker has to hand its path
  to the agent. The terminal carries `ORCA_APP_VERSION`, `ORCA_USER_DATA_PATH`
  (`~/.config/orca`), `ORCA_WORKSPACE_ID` and `ORCA_TERMINAL_HANDLE`. (1.4.274, 2026-11-25)
- An installed plugin lies in `<userData>/plugins/<pluginKey>/<contentHash>/` (on Linux
  `~/.config/orca/plugins/`); the file `current` beside it names the active hash and
  `plugins.lock.json` in `plugins/` names source, `resolvedCommit` and `contentHash`. A
  plugin installed from Git gets the key `<publisher>.<id>`, the publisher being the owner of
  the Git URL (`https://github.com/example/oxolotl.git` gives `example.oxolotl`). The
  hash folder holds the plugin's files as in the repo (seen for a catalog plugin, whose files
  lie there unchanged); it has no `node_modules` (Plugin worker). (Orca's code and an installed
  catalog plugin, 1.4.274, 2026-11-25)
- The worker finds that folder through its own module URL: Orca loads `main` with
  `import(pathToFileURL(join(pluginRoot, main)))`, `pluginRoot` being the hash folder (the
  dev folder for a dev-loaded plugin), so `import.meta.url` of `main` lies inside it. Its cwd
  is `~` and its environment names no plugin folder. (Orca's code, 1.4.274, 2026-11-25)
- A plugin opens its editor without an existing marker file this way: a status-bar item takes
  `command`, the id of a command in `contributes.commands`, "run when the item is pressed";
  the worker handles it with `orca.commands.register(id, handler)`, writes the marker file into
  the workspace and calls `editor.open` `{workspaceId, path}` (needs `workspace:write`).
  `orca plugin validate` accepts `command` on a status-bar item and refuses an unknown key
  there. A command contributed this way also appears among Orca's commands. (Orca's code,
  typings and `plugin validate`, 1.4.274, 2026-11-25)

## Status bar

- A plugin changes its `contributes.statusBarItems` from the worker with the host call
  `statusBar.update` `{id, text?, icon?, tone?, tooltip?, visible?}`; a plugin with `main` and a
  status-bar item has its worker started when it is enabled and kept running. Host API 1.2. (typings,
  1.4.261, 2026-11-17)
- `statusBar.update` refuses a `text` longer than 64 characters. (plugin log, 1.4.261,
  2026-11-17)
- `statusBar.update` takes no `command`: its parameters are a strict object of `id`, `text`,
  `icon`, `tone`, `tooltip` (at most 256 characters) and `visible`, so an update with `command`
  fails with `invalid_params`. The item keeps the `command` of its manifest entry through every
  update: the status bar draws the manifest entry with the update's fields over it and takes the
  command from the entry. An absent field keeps its value. (typings and the app's code, 1.4.282,
  2026-12-01)
- A click on an item whose command fails shows only Orca's generic toast "Could not run the plugin
  command."; the command's result and error message are not shown. (the app's code, 1.4.282,
  2026-12-01)
- A dev-loaded plugin's approval binds its capabilities, execution profile, worker, folder and the
  built-in actions its commands replace, not the rest of its manifest: a new file extension, a new
  command or a new `command` on a status-bar item needs no new approval. A new capability does,
  and so does a new contribution of an installed plugin's update. (the app's code, 1.4.282,
  2026-12-01)

## Panels

- Orca admits 120 requests (`plugin.request` and host calls) per 10 s from all panels and editors
  of one plugin together and refuses more with `rate_limited` "too many panel requests". (the
  app's code and the plugin log, 1.4.273, 2026-11-25)
- Orca keeps the editors of workspaces the user visited mounted behind `display: none`; the frame
  gets no event for it. oxolotl takes a missing animation frame as "out of sight", which is not
  yet measured in such a frame. (the app's code, 1.4.273, 2026-11-25)
- An editor frame learns neither the path nor the workspace of its document. `workspace.readContext`
  and `workspace.changed` read the session the window saves with a delay, so right after a switch
  they still name the workspace left behind. (the app's code and typings, 1.4.273, 2026-11-25)
- Panels have no network and talk to the worker only through `plugin.request`. They sit in the
  right sidebar; a wide surface exists only as a custom editor for a file type. (1.4.255,
  2026-11-10)
- Components panels (TSX) have no DOM and no hooks, state lives in atoms, at most 5000 nodes per
  rendering. Canvas and own libraries work only in HTML panels, with vendored files. (1.4.255,
  2026-11-10)
- No event tells the worker that a custom editor's tab was hidden or closed; the frame is removed
  and fires `pagehide` inside it. (code, 1.4.261, 2026-11-18)
- A custom editor's manifest entry takes `id`, `title`, `icon`, `extensions`, `filenames`,
  `entry`, `priority`, `contentKind` and `frame`; none keeps the frame while its tab is hidden,
  so every return to the tab starts the editor anew. (the app's code, 1.4.282, 2026-12-02)
- Orca serves each module of an editor entry one by one through its plugin protocol and caches
  the transpiled source by content. With the cache warm, the 89 modules of oxolotl's editor took
  1.6 to 1.7 s from the frame's start until the entry ran, its requests and first drawing 0.14 s
  more; the same editor bundled into one module ran after 0.09 s, and after 0.85 s on the first
  start after the bundle changed. (`orca plugin shot --editor` with marks the editor sent to the
  worker, 1.4.282, 2026-12-02)
- An editor `entry` must be `.ts`, `.tsx` or HTML: with a `.js` entry the editor never asked
  for its document and `orca plugin shot --editor` reported so; the same JavaScript in a `.ts`
  file loads. (1.4.282, 2026-12-02)
- The whole-page states bring the axolotl into the isolated editor frame through that module.
  The build embeds the PNG from `docs/brand/` in `build/editor.ts`. The editor
  assigns the resulting `data:image/png` URL to the image, so Orca's plugin protocol serves the
  editor module and the image needs no separate file request. (`editor-bundle.test.ts`)
- Orca watches the folder of a dev-loaded plugin, except `.git`, `.orca` and `node_modules`.
  Each change counts up `devChangeCount` (`orca plugin list --json`), and about 300 ms after a
  burst Orca loads every open editor of the plugin anew; the worker keeps running its old code
  until `orca plugin restart`. Creating and deleting one file raised the count from 998 to 1002.
  A plugin dev-loaded from the checkout an agent works in therefore reloads its editor at every
  file the agent writes. (the app's code and `plugin list`, 1.4.282, 2026-12-02)
- `skills`, `taskSources`, `sidebarCards`, `connections` and `mcpServers` are reserved in the
  manifest and cannot be built yet. (1.4.255, 2026-11-10)

## Workspaces

- A plugin cannot place its editor beside a terminal: `editor.open` takes only `workspaceId` and
  `path`, `terminal.create` and `agent.launch` take no position, and `commands.run` has no action
  that splits. The CLI splits a terminal (`orca terminal split --terminal <h> --direction
  horizontal|vertical --command <text>`) and opens a browser tab in a split (`orca tab create --url
  <url> --split right`); `agent launch` and `file open` have no option for it.
  (installed `orca-host.d.ts` and `--help` of each command, read, not measured, 1.4.311, 2026-12-16)
- `workspace.readContext` names `branch`, `displayName` and `terminals`, no ID and no path.
  `workspace.list` (worker only) names `id`, `kind`, `name`, `project`, `path`, `branch`,
  `hostId`. `displayName` is the branch name and not unique. (1.4.256, 2026-11-11)
- The panel's focus follows what the user shows in Orca and can change between two requests.
  (1.4.256, 2026-11-12)

## Launching agents

- `orca agent launch --surface terminal --worktree current --agent <claude|codex|antigravity>
  --model <m> --effort <e> --prompt <text> --json` answers `result.outcome.handle` (`term_…`)
  and `result.outcome.paneKey`. Orca checks model and effort against its own catalog and refuses
  a known bad pair with `invalid_argument`; an unknown model id passes. (1.4.261, 2026-11-17) Claude's model `haiku` with effort `low` is such
  a bad pair: "Agent claude model haiku does not support effort low". (1.4.273, 2026-11-25)
- A long prompt with headings, backticks, quotes, `$HOME` and umlauts arrives literally.
  (1.4.261, 2026-11-17)
- Permission flags come from Orca's per-agent setting (manual, auto, yolo): auto is
  `--permission-mode auto` for claude, `--approve-for-me` for codex; antigravity has only yolo
  (`--dangerously-skip-permissions`). `orca agent launch` has no flag for it; the hook
  `agent.launch.before` can append to `command` (replacing it loses the prompt). (code and
  measured, 1.4.261, 2026-11-17)
- Skill invocation in a prompt: `/skill args` for claude and antigravity, `$skill args` for
  codex. codex reads skills from `~/.agents/skills` and `.agents/skills`; antigravity from
  `~/.gemini/config/skills` and `.agents/skills`. (1.4.261, 2026-11-17) A skill of a claude
  plugin is listed and called as `/<plugin>:<skill>`. (claude 2.1.334, 2026-12-02)
- `--prompt` reaches claude one of two ways: a short single-line prompt as its argument after
  `--` (300 characters seen), a longer or multi-line one typed into the terminal as a paste, with
  no prompt argument (600 characters seen). (measured, 1.4.287, claude 2.1.334, 2026-12-02)
- claude starts `/skill args` as a user command, even for a skill with
  `disable-model-invocation: true`, only when the whole prompt is one line: as argument, and as a
  typed line up to 800 characters. A multi-line prompt, even with `/skill` alone on its first line,
  or a single line of 900 characters, arrives as pasted text: the model calls its Skill tool, and
  claude refuses that for such a skill ("cannot be used with Skill tool due to
  disable-model-invocation"). `orca terminal send --text "/skill args" --enter` into a claude
  waiting for input starts the skill as well. (measured, 1.4.287, claude 2.1.334, 2026-12-02)
- `orca agent installed --json` answers `result.agents`, each with `id` (what `--agent` takes),
  `name` and `default`. Seen: `claude`, `claude-agent-teams`, `codex`, `antigravity`. Its help:
  agents turned off in Settings are left out, ones with a custom command included. (1.4.273,
  2026-11-25)
- A folder claude does not trust holds the agent at its trust prompt. (1.4.256, 2026-11-12)
- Cost and context of a claude session are in `~/.claude/projects/<project>/<session-id>.jsonl`
  (`usage` per answer). (1.4.256, 2026-11-11)

## Agent states

- `agent.status.changed` carries `state` and `mainAgent.state`: `working`, `done` at the end
  of a turn, `waiting` for a question or a permission prompt (indistinguishable). antigravity at a
  permission prompt stays `working`. codex in its default mode asks in text, which ends the turn
  with `done`. The order of the first events after start is a race. (1.4.261 and 1.4.264,
  2026-11-17 and 2026-11-19)
- Closing a tab sends no `agent.status.changed`. `orca terminal show --terminal <h> --json` then
  answers `orphaned: true`, `connected: false`, `exitCause.kind: operator_close`. `orphaned`
  alone only means "currently without a tab". A handle from before an Orca restart answers exit 1
  with `error.code: terminal_handle_stale`. (1.4.256 to 1.4.264, 2026-11-11 to 2026-11-19)
- Hook `agent.tool.after` is fed from the agents' own hook integrations (claude, codex,
  antigravity, cursor, copilot, amp and more); `input` has its own shape per agent (`file_path`,
  `path`, `command`, patch text). Orca does not wait for it; handlers return at once. Its
  `workspaceId` is Orca's worktree id, not the id from `workspace.list`. (code, 1.4.264,
  2026-11-20)

## Coordinator runs

- A plain terminal can be the coordinator's identity: `run-create`, `task-create` and
  `task-update` need `--from <handle>` (without it: `no_active_sender_terminal`). Reading needs
  none: `task-list --run <id> --json`, `orchestration check --terminal run:<run_id> --peek`
  (keeps mail unread), `worker-show`, `worker-keep-open`, `worker-release` with `--dispatch`.
  (1.4.261 and 1.4.268, 2026-11-17 and 2026-11-21)
- `run-create --from <handle>` answers `{"ok":true,"result":{"runId":"run_…"}}` and binds the Run
  to that terminal; an agent there sees it without `--run`. (1.4.268, 2026-11-21)
- `task-create --run --from --task-title --spec-file --deps '["<task_id>"]'` answers
  `{"taskId":"task_…","status":"ready"}`, or `"pending"` with open deps. (1.4.268, 2026-11-21)
- `task-list` statuses seen: `pending`, `ready`, `dispatched`, `completed`, `failed`,
  `blocked`. `blocked` was seen on an undone task whose dep had completed, with no `result`,
  no `completed_at` and no `assignee`; its dependents stay `pending`. (1.4.282, 2026-12-01) `deps` is a JSON string inside the JSON, absent when empty.
  `--full` adds `spec`, `result` (JSON string with `outcome`, `subject`, `body`,
  `filesModified`), `created_at`, `completed_at`. (1.4.268, 2026-11-21)
- Unknown or malformed run id: exit 1, `error.code: run_not_found`. (1.4.268, 2026-11-21)
- `run-list --full --json` answers each run with the whole `objective` (429 characters seen),
  `id` and `result.nextCursor` for the next page, among other keys such as
  `coordinator_handle`. (1.4.273, 2026-11-25)
- `orca terminal show --terminal <h> --json` answers `result.terminal.connected: true` for a
  live terminal; after `terminal close` the same handle answers `connected: false`,
  `orphaned: true`. A handle Orca does not know answers exit 1, `error.code:
  terminal_handle_stale`. (1.4.273, 2026-11-25)
- `run-list [--limit <n>] [--cursor <c>] --json` answers `result.runs` with `id` and `objective`
  (cut after about 150 characters with `…`), newest first, and `result.nextCursor` for the next
  page. `task-list` needs `--run` or a sender terminal; without both it fails with
  `no_active_sender_terminal`. Its rows carry `id`, `status`, `title` and `deps`. (1.4.272,
  2026-11-24)
- Orca wakes an agent coordinator on `ask` and on `worker_done` by typing a message into its tab;
  a plain terminal gets no wake. claude and codex as coordinator each ran a two-task plan to the
  end (60 s, 140 s). The plan must exist before the agent's first `task-list`. (1.4.268,
  2026-11-21)
- The typed notification leaves the message unread. In `run_6e008d5227d1`, a Claude coordinator
  ended its turn and Orca listed it as `done`. Sending a `question` produced a typed
  `You have 1 orchestration message` notification in the coordinator's terminal. The
  coordinator ran the consuming `orchestration check` from the notification and received
  `msg_b02ef222e1f8`, the ID returned by the send. (1.4.304, 2026-12-11)
- The one-story default pipeline smoke test `run_647903e68ed2` took a readiness receipt through
  build and verify. At 14:58:59 CET, `orca agent list` showed the Claude coordinator as `done`
  and the Codex build worker for `task_88f299f0b359` as `working`. Both completion notices
  woke the coordinator, which read them through `oxo run wait`. The run worktree's
  `.oxolotl/runs/010-ready.md` records `run advance: done` with both tasks completed
  (fixture commit `f610b67`). (1.4.304, 2026-12-11)
- Closing the coordinator's tab leaves the Run unchanged; nothing in the Run shows the coordinator
  is gone, only `orca terminal show` does. (1.4.268, 2026-11-21)
- A task whose dep failed stays `pending`; Orca neither fails it nor dispatches it. (1.4.272,
  2026-11-24)
- A worker that ends its turn without `worker_done` leaves its task `dispatched`; a Haiku verifier
  did so once, and the coordinator had to tell it to send one. (1.4.272, 2026-11-24)
- A claude coordinator started with `agent launch --model claude-haiku-5-5` ran under Haiku, worked
  the plan with `worker-start`, called `oxo run advance` after each verify and started the
  fix rounds it added. At the limit it asked the user as text in its own tab and acted on the answer
  typed there. (1.4.272, 2026-11-24)
- codex's first `orca orchestration` call inside its sandbox fails with `runtime_access_denied`;
  under `--approve-for-me` it reruns outside the sandbox without a prompt. (1.4.268, 2026-11-21)
- `orchestration check --terminal run:<run_id> --peek --wait --types worker_done --timeout-ms
  240000 --json` from outside any agent blocked until a worker sent `worker_done` (about 5 s)
  and answered `result.messages` with `type: "worker_done"`, `from` (the worker's handle),
  `subject`, `body`, `payload` (`taskId`, `dispatchId`, `outcome`). `--types` is the wake
  condition; the help names `question` and `escalation` among the types, and says `--wait` emits
  `_keepalive` lines on stderr every 15 s. (1.4.292, 2026-12-07)
- Without `--peek` a check marks the returned batch handled; a script that only watches must use
  `--peek` (`check --help`). (1.4.292, 2026-12-07)
- A worker that ends its turn without `worker_done` now also puts an `escalation` "Worker stopped
  without reporting" with `taskId` and `dispatchId` into the Run's mailbox; its task stays
  `dispatched`. (1.4.292, 2026-12-07)
- Measured for the run facade through its commands, a claude worker in the coordinator's
  worktree (1.4.292, 2026-12-07):
  - `worker-start --from <own handle> --run <id> --task <id> --worktree current --agent <a>
    --model <m>` answers `result` with `dispatchId`, `taskId`, `runId`, `state`, `terminal` among
    other fields.
  - A consuming `check` (without `--peek`) on `--terminal run:<id>` is refused with
    `stable_pane_required`; `check --run <id> --terminal <coordinator's handle> --wait --types
    worker_done,question,escalation --timeout-ms <n>` blocks until mail arrives and answers
    `result.messages`. A wait that times out answers `messages: []` and `timedOut: true`.
  - A `question` message of that check has `id`, `type`, `from`, `body` (the question) and
    `payload` (`taskId`, `dispatchId`, `options`), and no `subject`. A `worker_done` also has
    `subject`, and its `payload` is an object with `outcome`.
  - `ask --from <worker's handle> --question <text>` returns at once with `messageId` and
    `pending: true`; `reply --id <that id> --run <id> --body <text>` from the coordinator wakes the
    worker with the answer.
  - `send --type worker_done --body-file -` takes a body of several lines from stdin and answers
    `lifecycle: "completed"`; the task is `completed`.
- `worker-list --terminal-state active --full --json` without `--run`, called without a sender,
  lists the active workers of every run (`scope.source: "all"`); each row has `runId`,
  `taskId`, `dispatchId`, `dispatchStatus` (`dispatched` while the worker holds the task) and
  `agentTerminalHandle`, the worker's own `ORCA_TERMINAL_HANDLE`. So a worker finds its run and
  task by its terminal. (1.4.297, 2026-12-08)
- Read, not measured (`orchestration <command> --help` and the app's code, 1.4.292, 2026-12-07):
  - A check's batch is never filtered by `--types`, which is only the wake condition, so it can
    hold a `status` too.
  - `--effort` requires `--model`.
  - With `--wait`, `ask` blocks, at most `--timeout-ms` (default 600000, max 1800000).
  - A process in an Orca terminal reaches Orca as that terminal; the facade's sending commands keep
    `ORCA_TERMINAL_HANDLE` for it and pass the same handle as `--from`.

## Workers of a run

- The spec arrives as the worker's first user message after a preamble that names the
  coordinator, the `ask`/`send`/`worker_done` commands and forbids local question prompts.
  `worker-start` has no option for a system prompt. A protocol section at the top of the spec
  that says it wins over the preamble was followed by claude. (1.4.261, 2026-11-17)
- After `worker_done` a worker is `reclaimable` and released about 2 minutes later with its tab
  closed; `worker-keep-open` retains it, `worker-release` closes it (`already_released` on a
  second call, exit 0). The transcript stays readable through `worker-read`, except for
  antigravity (`archive_unavailable`). (1.4.261, 2026-11-17)
- `worker-start` applies Orca's per-agent permission setting like a new agent tab and has no flag
  for it: with the setting at auto, a claude worker ran with `--permission-mode auto` and a codex
  worker with `--approve-for-me`. (1.4.272, 2026-11-24)
- A worker sends `worker_done` with the command its preamble names:
  `orca orchestration send --from <its handle> --type worker_done --subject "<short status>"
  --body "<3 sentences>" --task-id <task> --dispatch-id <dispatch> --outcome succeeded`
  (`orchestration brief --dispatch <id>` prints the preamble). (1.4.292, 2026-12-07)
- codex (`gpt-6.2-sol`, effort low) and antigravity workers followed a protocol section at the top
  of the spec that said it wins over the preamble and forbade every `orca` command: each did its
  task and ended its turn without `worker_done`. A claude Haiku worker without that section sent
  `worker_done`. (1.4.292, 2026-12-07)
- antigravity halts at a permission prompt; an unattended run needs it started with
  `--dangerously-skip-permissions`. (1.4.261, 2026-11-17)

## Task usage

Measured on Linux on 2026-12-04 with Orca 1.4.290 and the completed run
`run_f54a23c82500`. The two session records used below identify claude 2.1.336
and codex 0.173.0. The installed binaries at measurement time were claude 2.1.337
and codex 0.174.0. A running codex 0.174.0 session showed the same token snapshot shape.

- `task-list` drops the dispatch ID once the task completes. `orchestration worker-list
  --run <run> --full --json` still reports `taskId` and `dispatchId`, newest dispatch
  first, with `nextCursor` for more. `worker-show --dispatch <id> --full --json`
  supplies `worker.startOptions.launch.effective` (agent, model, effort), `worker.worktreeId`
  and `dispatch.dispatchedAt` and `dispatch.completedAt`. The released workers had
  no terminal, but their worktree IDs still ended in `::<absolute checkout path>`.
  The report uses the elapsed dispatch time in milliseconds. The start is recorded
  at whole-second precision. This measures the whole task, including waits between turns.
- The worker prompt contains an exact `Your task ID is:` line and a command with its
  `--dispatch-id` before the `=== TASK ===` boundary. The adapter matches both identifiers
  in an actual user message in the checkout, within the dispatch window. A codex guardian
  session also contained the prompt. Its `session_meta.payload.source.subagent` distinguishes
  it from the worker session, whose source was `cli`. The adapter reads local files only.
- claude stores the session under `~/.claude/projects/<encoded checkout>/<session-id>.jsonl`.
  The measured path replaced punctuation and path separators in the checkout with hyphens.
  `assistant.message.usage` has `input_tokens`, `output_tokens`,
  `cache_read_input_tokens` and `cache_creation_input_tokens`. Several rows can share
  one `message.id` and usage, so the adapter counts its last usage once. `system` rows with
  subtype `turn_duration` carry `durationMs`.
  The `cost-state` row carries cumulative `totalCostUSD`, `totalDuration` in milliseconds
  and `hasUnknownModelCost`. It can appear after the task completes, when the agent exits.
  Costs are shown when the recorded snapshots can be attributed to the task.
- codex stores the session under
  `~/.codex/sessions/<year>/<month>/<day>/rollout-<local date>-<id>.jsonl`.
  `session_meta.payload` records the checkout and CLI version. An `event_msg` of type
  `token_count` carries a cumulative snapshot in `info.total_token_usage` with
  `input_tokens`, `output_tokens`, `cached_input_tokens` and `cache_write_input_tokens`.
  The adapter subtracts the prior snapshot if the session already had usage. Cache
  reads are part of the reported input count. `turn_context.payload` records the
  model and effort. `task_complete` carries
  `duration_ms`, along with Unix seconds for start and completion. Neither measured
  codex version showed a cost field in its session records.

On 2026-12-15 with Orca 1.4.309 installed on Linux, all 3,129 cumulative
`token_count` snapshots for this checkout reported `cache_write_input_tokens: 0`.
Counts by codex CLI version were 895 (0.174.0), 233 (0.175.0), 717 (0.177.1),
504 (0.177.3) and 780 (0.177.4). This sample cannot establish whether
`input_tokens` includes positive cache writes.

The report shows reads and writes separately. For codex, when the task's write
delta is zero, uncached input is the input delta minus the read delta. When the
write delta is positive or unavailable, the report marks input unavailable and
explains why. For claude, input already excludes both cache counts.

The CLI returned `done` when regenerating
`.oxolotl/runs/app-shell/010-head-and-pages.md` from that run in the evidence checkout
`/tmp/oxolotl-run-report-final-run_f54a23c82500`. The report lists these completed tasks; until
2026-12-15 reports had one `Cache` value, the sum of reads and writes:

| Step | Agent | Input | Output | Cache | Cost | Dispatch duration |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| build | codex | 108161 tokens | 21264 tokens | 5782016 tokens | unavailable | 674190 ms |
| review | claude | 28 tokens | 11577 tokens | 984968 tokens | 1.0946076 USD | 271999 ms |

## Text in a worker's terminal

Read on 2026-12-07 in the local session records of workers with Orca 1.4.292 installed, claude
2.1.326 to 2.1.337 and codex 0.169.0 to 0.174.0; the Orca version of each older session is not
recorded. The claude session of `task_84aa5f4a9060` (claude 2.1.337) recorded the dispatch prompt,
one Orca notice and the user's five messages alike.

- Orca writes two texts into a worker's terminal: the dispatch prompt, whose preamble holds
  `Your task ID is: <task>` and `--dispatch-id <dispatch>` before `=== TASK ===`, and on new
  mail the notice ``You have <n> orchestration message. Run `orca orchestration check --terminal
  <handle>`.`` (`--run <run>` for a coordinator). claude records the notice with a leading line
  break. The agents record both as a message of the user.
- claude: a row `type: "user"` with `origin.kind: "human"` and `promptSource` `typed` (`queued`
  when it arrived during a turn), for the dispatch prompt, the notice and the user's messages
  alike. Injected text carries `isMeta: true` and no `origin` (skill bodies, system reminders);
  other origins are `peer`, `task-notification` and `auto-continuation`. Tool results are
  `user` rows with `tool_result` content. `[Request interrupted by user]` and the user's shell
  input `<bash-input>` carry no `origin`.
- codex: a `response_item` whose `payload` is a `message` with role `user` and
  `input_text` content, for the dispatch prompt, the notice, the user's messages, and the context
  codex injects: `# AGENTS.md instructions for <checkout>`, `<environment_context>` and
  `<skill>` blocks. No measured version wrote an `event_msg` of type `user_message`. A message
  typed during a turn has no `task_started` before it.
- The adapter counts as the user's messages the rows after the dispatch prompt up to the
  completion of the dispatch that are such a message, without the notice and, for codex, without
  a text that is one tag block or the AGENTS.md instructions. It keeps the count only.
- A worker's session goes on after `worker_done`: the claude session of `task_84aa5f4a9060`
  recorded a message of the user at 2026-12-07 09:22 UTC, after Orca completed the dispatch, and
  Orca writes the next dispatch into the same session when the terminal takes another task. For
  `messages` the adapter reads the same rows from the dispatch prompt up to the next dispatch
  prompt in that session or its end, with their text, and stores none of them.

## Run worktrees

- `orca worktree create --repo path:<repo> --name <name> --branch <branch> --no-parent --setup skip
  --json` creates the branch from the repo's default base and answers `result.worktree` with `id`
  (`<repo-id>::<path>`), `path` (under `~/orca/workspaces/<repo>/<name>`, Orca's workspace
  folder), `branch` (`refs/heads/<branch>`), `head` and `baseRef`. Without `--branch` Orca adds
  its configured prefix. The repo must be registered first (`orca repo add --path <repo> --json`
  answers `result.repo.id`). (1.4.272, 2026-11-24)
- A coordinator starts in the worktree as `orca terminal create --worktree path:<path> --json`
  (plain terminal, `result.terminal.handle`) or `orca agent launch --agent claude --worktree
  path:<path> --surface terminal --prompt <text> --json` (agent, `result.outcome.handle`); both
  run with the worktree as cwd. (1.4.272, 2026-11-24)
- With `--from <coordinator handle>`, `run-create`, `task-create` and `worker-start --task <id>
  --run <id> --worktree current --agent <a>` bind to the coordinator: `current` is the
  coordinator's worktree, the receipt names it as `workspace`, and the worker runs there on the
  run's branch. The new path was not held at claude's trust prompt. (1.4.272, 2026-11-24)
- A process whose environment carries `ORCA_TERMINAL_HANDLE` (any Orca terminal) is attested as
  that terminal: `--from` with another handle fails with exit 1, `error.code: consumer_fenced`.
  Without the variable (`env -u ORCA_TERMINAL_HANDLE`, or the plugin worker's environment) the
  same call succeeds. (1.4.272, 2026-11-24)
- `orca worktree rm --worktree path:<path> --force --delete-branch --json` answers
  `{"removed":true}` without branch evidence; a branch without own commits was gone afterwards.
  A branch with own commits stays: the answer adds `preservedBranch` with `branchName` and
  `head`. (1.4.272, 2026-11-24)
- `orca terminal close --terminal <h> --json` answers `result.close` with `handle`, `tabId` and
  `ptyKilled: true`; it ends an agent coordinator. (1.4.272, 2026-11-24)
- `terminal create` answers `result.terminal.surface: "visible"`: the terminal opens as a tab, and
  the CLI has no option for one without a tab. Create took 2.2 s, `terminal close` 1.5 s; after the
  close `terminal list` no longer lists the handle. (1.4.282, 2026-12-01)
- A Run whose sender was closed after `run-create` and `task-create` goes on: another terminal
  takes it over with `run-use --id <run> --from <handle>`, `run-current --from <handle>` then
  names it, and `task-list --run` shows its tasks unchanged. (1.4.282, 2026-12-01)
- Orca's CLI cannot unregister a repo, only `repo hide` it. (1.4.272, 2026-11-24)
- `worktree show --worktree path:<p> --json` may answer `baseRef` as a plain commit SHA, so it
  does not tell the branch a worktree started from. `worktree create` takes the starting ref
  with `--base-branch <ref>` (read in its help, not measured). (1.4.273, 2026-11-25)
- `worktree create --base-branch main` starts from the local branch `main`, also when it is
  ahead of `origin/main`. `orchestration worker-start --worktree new-child` without
  `--base-branch` started four of five workers from `origin/main`, ten commits behind the local
  branch. (1.4.282, 2026-12-01)
- `task-list` showed `deps` as `"[]"` for a task created without `--deps`. (1.4.272, 2026-11-24)
- A `dispatched` row of `task-list` also carries `dispatchId` and `assignee`, the handle of the
  worker's terminal (`term_…`); `worker-list` names the same terminal with `agent` as
  `<agent>/<model>`. (1.4.273, 2026-11-25)

## Coupled server

Measured on a headless Debian 13 server without a desktop, reached over LAN and Tailscale, with
a throwaway run: a coordinator as a plain terminal script and two claude workers, each writing a
timestamp every 15 s for 9 minutes.

- The Linux package `orca-ide` installs without a desktop (`apt-get install --no-install-recommends`:
  131 packages, GTK and NSS libraries and `xvfb`, no display manager). Its CLI is `orca-ide`,
  not `orca`. (1.4.272, 2026-11-24)
- `orca-ide serve --bind 0.0.0.0 --pairing-address <ip> --supervise` runs as a systemd user
  service on the `orcad` runtime and reports "terminals survive an orcad restart: yes". It is
  ready about 40 s after start. Under `--supervise` it hides the pairing URL; `orca-ide pair
  --address <ip> --json` prints one once the server is ready and fails before with "Could not
  read Orca runtime metadata". (1.4.272, 2026-11-24)
- `orca environment add --name <n> --pairing-code <code>` couples the local Orca; every CLI
  command then targets the server with `--environment <n>` (`repo add`, `worktree create`,
  `terminal create`, `orchestration task-list`). (1.4.272, 2026-11-24)
- On the server Orca launches claude workers with `--dangerously-skip-permissions`. The first
  launch stops at claude's dialog to accept that mode: `worker-start` answers `state:
  starting`, `blockedReason: agent-startup-menu-prompt`, the coordinator gets an escalation, and
  the start fails after 10 minutes unless a person answers it in the terminal. (1.4.272, 2026-11-24)
- Coordinator and workers of a run on the coupled server keep working while the local app is
  closed: with the app closed from 14:30 to 14:40 the timestamps kept their 15 s cadence without
  a gap, both workers sent `worker_done`, the coordinator received both, and both tasks ended
  `completed`. (1.4.272, 2026-11-24)
- After reopening the app the user follows the run: `orchestration task-list --environment <n>
  --run <id>`, `terminal list` and `terminal read` answer from the server, and `terminal switch
  --environment <n> --terminal <handle>` shows the server's terminal in the local app.
  (1.4.272, 2026-11-24)
- A terminal of the local app survives closing and reopening the app: an agent session started
  in it before kept running, and `orchestration run-list` still lists the runs created before.
  (1.4.272, 2026-11-24)

## Rights of a started agent

Read on 2026-12-04 for the step field `writes` (`none` or globs a step may write): Orca 1.4.290
(typings `resources/plugins/types/orca-host.d.ts`, CLI help), claude 2.1.337 and codex 0.174.0
(their CLI help). Measured again on 2026-12-07 with Orca 1.4.292 (typings, CLI help), claude
2.1.337 (`claude -p` in a throwaway repository) and codex 0.174.0 (`codex exec`); the findings
below hold for both dates unless a line names one. Not measured with a running hook.

- `orca agent launch` and `orchestration worker-start` take no flag for rights, tools or a sandbox;
  "how the worker runs follows the user's own setting for new agent tabs". (1.4.292 too) Only
  `orca terminal create --command <text>` runs a command of the caller's own, an agent CLI with
  its rights flags among them, outside Orca's agent launch.
- The hook `agent.launch.before` runs for every launcher, orchestration included, before Orca starts
  an agent CLI in a terminal. It may change `command`, add `env` or `{deny}` the launch; it names
  `agent`, `workspaceId` and `terminalId`, not the task or the step. Restored sessions are not
  hooked. Earlier: appending to `command` kept the prompt, replacing it lost the prompt (1.4.261).
- The hook `agent.tool.before` runs before a tool call of an agent in an Orca terminal. Only claude
  waits for the answer, so only for claude a `{deny}` refuses the call; other agents only report
  it. Agents on SSH or WSL hosts are not hooked. The person is still asked as usual.
- So the runner can enforce rights per agent only through each agent's own mechanism, appended to
  its launch command:
  - claude: `--disallowedTools`, `--allowedTools` and `--settings <json>` with permission rules;
    a deny rule wins over an allow rule, so globs a step may write are an allow list that the
    rules alone do not express. `agent.tool.before` can deny a file tool whose path matches no
    glob. A write through the shell tool (redirect, `git`, a gate) is no file tool call and passes
    both.
  - codex: `--sandbox read-only|workspace-write|danger-full-access` and `--add-dir <dir>` for more
    writable folders, enforced by the OS sandbox on shell commands too. Folders, not globs:
    `workspace-write` lets it write the whole worktree. `read-only` also blocks `git commit` and
    every gate that writes a file.
  - antigravity: only `--dangerously-skip-permissions` (Launching agents); no rights.
- Measured on 2026-12-07:
  - claude with `--permission-mode dontAsk --allowedTools Read "Edit(allowed/**)" "Bash(git log:*)"`
    wrote `allowed/a.txt` and refused the Write tool on `other/b.txt` and the shell command
    `echo x > other/c.txt` ("Permission to use … has been denied because Claude Code is running in
    don't ask mode"). An `Edit(<glob>)` rule covers every file tool; claude warns that a
    `Write(<glob>)` rule matches no file permission check.
  - The same claude refused `git log --oneline > other/d.txt` and `git log --oneline && touch
    other/e.txt`, but ran `git log --oneline --output=other/f.txt`, which wrote the file: an
    allowed shell command still writes anywhere through its own flags.
  - claude's sandbox (`--settings` with `sandbox.enabled`) stayed off on this machine: "dependencies
    are missing: socat not installed"; commands ran without it.
  - codex `exec -s read-only` refused `touch` in every folder ("Read-only file system");
    `-s workspace-write` wrote in the working folder and outside it in `/tmp`, which it lists as
    writable beside the workdir and `$TMPDIR`.
- Consequence: `writes: none` holds for codex (read-only sandbox) and, short of the shell, for
  claude; `writes: <globs>` holds for no agent at glob precision. A verify step today records its
  verdict with `oxo` into the item and `.oxolotl/runs/<id>.md` and commits, and its gates write
  build output, so it is not `writes: none`.

## Not measured

- Whether workers of a run on the local app keep working while the app is closed.
- Whether the hook `agent.launch.before` can append a system prompt for orchestration launches.
- Whether flags appended by `agent.launch.before` reach claude and codex started by
  `worker-start`, and whether `agent.tool.before` sees a worker's tool calls (Rights of a started
  agent).
- Whether `import.meta.url` in a worker installed from Git names the hash folder, read in Orca's
  code only; loading a throwaway plugin was not allowed in the measuring session.
- Whether `editor.open` opens a marker file the worker wrote a moment before, and the click on a
  status-bar item with `command` in the running app (`docs/live-check/main-status-bar-open.md`).
- The plugin CLI on macOS and Windows: the path of Orca's binary, `ELECTRON_RUN_AS_NODE` and
  the plugin folder there.

## Link to the plugin's settings

Orca 1.4.311, read in its types and app code on 2026-12-16, not measured. `shell.openExternal` refuses
every address but `http:`, `https:` and `mailto:`, so a plugin cannot open `orca://` addresses with it.
The plugin types name no method that opens Orca's settings. A plugin reads and writes its own
settings with `settings.get` and `settings.set`, from panels and editors too.

## Companion split

Orca 1.4.311 on Linux, 2026-12-16. In a throwaway terminal,
`orca terminal split --terminal <handle> --direction horizontal --command <text> --json`
returned a new `result.split.handle` and leaf in the same tab. The command changed to
`/tmp` and ran `claude --model haiku 'No tools. Reply exactly: alpha 42 omega.'`.
The terminal showed the complete command with an added plugin directory. `terminal show`
reported `agentIdentity: "claude"` in the split and `"codex"` in the worker terminal.
An unknown handle returned `terminal_handle_stale`.

In `/tmp` the agent asked for folder trust before handling the prompt. In a trusted project,
claude 2.1.348 took the whole prompt, quotes included, and replied.

- **Direction:** `horizontal` puts the new pane below the split terminal (seen by the user,
  2026-12-16). `vertical` puts it beside (confirmed by the user the same day).
- **Rights:** the command carried no permission flag, so the agent ran with the rights of its own
  user settings (here claude's auto mode). Orca's per-agent permission setting ("Launching
  agents") does not reach a split.
- **Folder:** the split opens in the worktree of the split terminal, not in the folder its shell
  had changed to. Another folder needs `cd <folder> &&` in the command.
- **End of an agent:** after `/exit` the terminal stays `connected: true`, and `terminal show`
  no longer reports an `agentIdentity`.
- An unknown command answers exit 1, `error.code: invalid_argument`, message `Unknown command:
  terminal bogus`; an Orca without `terminal split` is expected to answer the same (not measured).
- A split timeout can still run the command (CLI help), so launching again in a tab on timeout
  risks two companions.
