# herdr facts

What oxolotl relies on from the herdr desktop app (`herdr-app`) and herdr-core (`hc`), which runs
the app's terminals and agents. Measured on Linux with herdr-app 0.1.20 and hc 0.1.23 on
2026-12-07, from a claude terminal inside the app. A fact holds for those versions only;
re-measure before building on it after an update. herdr's terminal program (TUI) is out of scope.

## Worktrees and spaces

- Neither `hc` nor `herdr-app do` creates a worktree. The app's own "New worktree" dialog (mod
  `worktree`) runs `git worktree add -b <branch> <path> HEAD` (or `git worktree add <path>
  <branch>` for an existing branch) and then `space.new {folder: <path>}`. Its default path is
  `~/.herdr/worktrees/<repo>/<branch>`, slashes in the branch becoming dashes; settings key
  `worktrees.directory`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- So a worktree with branch and base is plain git: `git worktree add -b spike/w1 <path> main`
  answered `Preparing worktree (new branch 'spike/w1')`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `herdr-app do space.new --name spike-w1 --folder <path> --focus false` answered
  `{"space": "sp…", "tab": "tb…", "terminal": "t7"}` and opened a shell `t7` in the space's
  first tab without showing the space. `herdr-app ls` lists the space with its `folder`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `herdr-app ls` lists each open space with `id`, `name`, `folder`, `machine`, `active` and its
  `tabs` (`id`, `name`, `terminals`); the shell `space.new` opened carries the labels
  `herdr.space` and `herdr.tab` of its space and tab, which `hc get` shows. (hc 0.1.23, app
  0.1.20, 2026-12-08)
- `herdr-app do space.close --id <space> --confirmed true` closes it without asking and ends its
  terminals. (hc 0.1.23, app 0.1.20, 2026-12-07)

## Starting an agent

- `hc run --bg --json --name spk-claude --cwd <worktree> --label herdr.space=<space id>
  --label herdr.tab=spk-tab --label oxo.task=T1 -- claude --model sonnet --effort low --settings
  <json> "Reply only with the word PONG."` answered `{"address":"t8","agent":"claude","cwd":…,
  "name":"spk-claude","parent":"t6","state":"live","turn":0}`. The screen showed "Sonnet 5.5
  with low effort" and the prompt as the first user message. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `herdr.tab=<id>` with an id no tab has creates a tab with exactly that id in the space; the tab
  is called by its position ("2"), not by the label. A tab name needs `tab.rename`. Without
  `herdr.space` the terminal stays hidden in the window and shows only as a sub-agent of its
  parent in the agents list. (hc 0.1.23, app 0.1.20, 2026-12-07)
- Any further label (`oxo.task=T1`) is kept and returned by `hc get` under `labels`, next to
  `where` ("spike-w1 / 2"). `hc ls --label k=v` filters by it. (hc 0.1.23, app 0.1.20, 2026-12-07)
- codex: `hc run … -- codex --no-daemon -m gpt-6.2-sol -c model_reasoning_effort="low" "<prompt>"`
  ran the model at low effort with the prompt as first message (`hc --skill`: codex needs
  `--no-daemon`, or its commands run outside hc). (hc 0.1.23, app 0.1.20, 2026-12-07)
- The core's environment has the login `PATH` only (`~/.local/bin`, system folders). Programs
  that `nvm` puts on `PATH` in an interactive shell are missing: `hc run -- codex` failed with
  `spawn_failed` "cannot start \"codex\""; with codex's absolute path it failed with `env: 'node':
  No such file or directory`; `hc exec -- oxo --version` failed with `exec: node: not found`
  (exit 127). `hc run -- env PATH=<node bin>:… codex …` worked; the run answer then names
  `"agent":"env"`, while the agent status still reports `codex`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- A first prompt that `hc run` passes on the command line reaches the agent unwrapped: claude
  ran `/caveman` given as its first prompt as a slash command. (hc 0.1.23, app 0.1.20, 2026-12-07)
- Text sent with `hc send` from an agent's terminal arrives wrapped as `<hc from="t6">…</hc>`
  (`notes = false` in `~/.config/herdr-core/config.toml` turns the tags off, per `hc --help`).
  claude read `<hc from="t6">/caveman</hc>` and called its Skill tool for `caveman`; codex
  expanded `$caveman` inside the tag and loaded the skill. (hc 0.1.23, app 0.1.20, 2026-12-07)
- A new folder stops both agents at a trust dialog. claude reports `blocked` with
  `status.kind: "permission"`, `msg: "trust this folder"`; `hc keys t8 down enter` accepted.
  codex reports no status at its dialog (`status: null`), so a waiter does not learn of it;
  `hc keys <t> enter` accepted, then codex asked to review a hook given with `-c`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- Right after a dialog was answered, `hc wait <t>` returned at once with `reason: "status"`,
  `status: null`, before the agent's turn began. (hc 0.1.23, app 0.1.20, 2026-12-07)

## Address and environment

- A started agent's address is `t<n>` (`t8`), unique among the core's terminals; `--name` adds a
  name usable in its place. (hc 0.1.23, app 0.1.20, 2026-12-07)
- Every program in a terminal gets `HC_TERMINAL_ID=<address>`, `HC_TERMINAL_SOCKET` (the core's
  socket, `/run/user/1000/herdr-core/default.sock`), `HC_SCOPE` and `TERM_PROGRAM=ghostty`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- claude's hooks (`SessionStart`, `UserPromptSubmit` given with `--settings`) and codex's hook
  (`SessionStart` given with `-c hooks.SessionStart=…`) saw `HC_TERMINAL_ID` of their terminal
  (`t8`, `t12`) and `HC_TERMINAL_SOCKET`. claude ran `SessionStart` only after its trust
  dialog was accepted. codex asks once to trust a new hook and records it in
  `~/.codex/config.toml` under `hooks.state."/<session-flags>/config.toml:…"`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- A terminal started from an agent's terminal gets that terminal as `parent` (`"parent":"t6"`),
  `die_with_parent: true` and `keep: true`. (hc 0.1.23, app 0.1.20, 2026-12-07)

## Waiting for agents

- `hc wait --children any --json` from the parent's terminal returns on the next child news:
  `{"children":[{"terminal":"t9","reason":"status","status":"done","turn":2,…}],
  "reason":"children","terminal":"t6"}`; for a question `"status":"blocked"` (`hc get` then
  shows `status.kind: "question"`, `msg: "answer: Weitermachen? (Ja · Nein)"`); for a killed
  child `"reason":"exit","exit_code":129`. This held for children started with `--no-notify`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- The state `error` and a child that exits by itself were not measured. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `hc events --children-of t6 --json` first prints one snapshot line `{"channel":null,"seq":155,
  "terminals":[…]}` with every child's full record, then one JSON-RPC line per change:
  `{"jsonrpc":"2.0","method":"event","params":{"seq":…,"terminal":"t9","type":…,"data":…}}` with
  types `status` (`data.status.state` working, done, blocked), `turn` (`data.state`,
  `data.turn`), `foreground` and `finished` (`exit_code`, `reason: "killed"`). (hc 0.1.23, app 0.1.20, 2026-12-07)
- Restarting a core (own `HC_SESSION` and XDG folders, not the user's core): `hc events` ended
  with exit 0 and no last line; a running `hc wait t1` failed with exit 5 and `{"error":{"kind":
  "unavailable","message":"the core restarted while this ran (an update?)","hint":"run the
  command again; terminals kept running"}}`. The terminal kept its pid. A new `hc events`
  started again with a full snapshot and `seq` counted from 0, so recovery is: reconnect, read
  the snapshot, compare. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `hc events --json` without `--children-of` starts with a snapshot of every terminal of the core,
  finished ones too, each as the record `hc get` answers. After `hc server restart` of an own
  core (`HC_SESSION=oxocheck`, own XDG folders, `HC_TERMINAL_SOCKET` unset), a program reported
  `blocked` within a second of the restart. The new stream's snapshot carried
  `status: {"state": "blocked"}`, and no `status` event for it followed: a change in the gap
  shows only in the snapshot. (hc 0.1.23, app 0.1.20, 2026-12-08)
- A program that printed `\033]7501;state=error\033\\` in an own core made `hc get` answer
  `status: {"state": "error"}` with `status_ms` and `turn: 1`, and `hc ls` list it with
  `status: "error"`: `hc ls` carries the state as a string, `hc get` and the snapshot of
  `hc events` as a record. oxolotl reads `error` as `blocked` (`runner.herdr/status.ts`); after
  `hc server restart` and the switch from `working` to `error` in the gap, the observation
  reported the agent `blocked` and listed the other agent unchanged. (hc 0.1.23, 2026-12-08)

- `hc wait --children any <t>` for a terminal without children answered at once, exit 0:
  `{"children":[],"ended":true,"reason":"children","terminal":"t14",…}`. Without a terminal
  named and outside any terminal it failed with exit 7, `{"error":{"kind":"needs_target",
  "message":"whose children?"}}`. (hc 0.1.23, app 0.1.20, 2026-12-08)
- `hc get <t> --json` of an unknown address failed with exit 3, `{"error":{"kind":"not_found",
  "message":"no terminal \"t999\"","hint":"see `hc ls --all`"}}`. A finished terminal keeps
  answering with `state: "finished"`, `reason` (`killed`, `exited`), `exit_code` or
  `signal`, `created_ms`, `finished_ms`, `cwd`, `argv` and `labels` until `hc rm`. (hc 0.1.23,
  app 0.1.20, 2026-12-08)
- `hc ls --json` lists each terminal with `address`, `agent`, `cwd`, `state`, `status` (the word
  alone, such as `"done"`), `turn` and `where`, without `status_ms`. `hc get <t> --json` carries
  `status: {"app": "claude-code", "state": "done"}` and `status_ms` in one record. A finished
  terminal's record has `status: null` and `status_ms` null or its finishing time. (hc 0.1.23,
  app 0.1.20, 2026-12-08)
- A plain program reports a status by printing OSC 7501: `printf '\033]7501;state=working\033\\'`
  in a script that `hc run` started made `hc get` answer `status: {"state": "working"}` with
  `status_ms`; `state=blocked` changed it. (hc 0.1.23, app 0.1.20, 2026-12-08)

## What hc types into a parent agent

- With notes on (the default), hc typed `<hc>t8 spk-claude is blocked (permission). See: hc read
  t8</hc>` into the parent claude as a user message when the child stopped at its trust dialog. (hc 0.1.23, app 0.1.20, 2026-12-07)
- No note arrived when a child finished a turn (`done`), nor when the parent killed the child
  with `hc kill`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `--no-notify` children typed nothing into the parent, and `hc wait --children any` still
  reported their done, blocked and exit (above). (hc 0.1.23, app 0.1.20, 2026-12-07)

## Session files

- claude under hc writes its session where it always does: `~/.claude/projects/<cwd with / and
  . as ->/<session id>.jsonl`, here `-tmp-…-lab-w1/e4dd0372-….jsonl`. User messages are
  `type: "user"` lines; `message.usage` on assistant lines carries `input_tokens`,
  `cache_creation_input_tokens`, `cache_read_input_tokens`, `output_tokens`. (hc 0.1.23, app 0.1.20, 2026-12-07)
- codex writes `~/.codex/sessions/YYYY/MM/DD/rollout-<time>-<session id>.jsonl`; the first line
  (`session_meta`) names `cwd`. User messages are `response_item` lines with `payload.type:
  "message"`, `role: "user"`; usage is in `event_msg` lines with `payload.type: "token_count"`
  (`info.total_token_usage`). (hc 0.1.23, app 0.1.20, 2026-12-07)

## Focus

- From a shell: `herdr-app do agent.focus --terminal t12` answered `{"ok": true}` and showed that
  agent's space and tab (`herdr-app status`: `space`, `tab`, `agent: "t12"`);
  `herdr-app do pane.focus --terminal t6` went back. `space.select --id <space>` shows a space. (hc 0.1.23, app 0.1.20, 2026-12-07)
- From a mod: `run("agent.focus", {terminal})`, `run("pane.focus", {terminal})`,
  `run("space.select", {id})` (`herdr.d.ts`: `run` takes the commands `herdr-app commands`
  lists). (hc 0.1.23, app 0.1.20, 2026-12-07)
- A mod reads agents with `agents()`; each entry had `address`, `pane`, `space`, `space_name`,
  `tab`, `tab_index`, `tab_name`, `pane_name`, `status` (working, blocked, done, idle), `app`
  ("claude-code", "codex"), `program` (`key` "claude", "codex"), `title`, `seq`, `since`,
  `pinned`, `focused`. A hidden agent started by `hc run` with `herdr.space` has `pane`
  `adopt:p:<address>`. Labels are not in `agents()`; `terminals()` and `hc(["get", t, "--json"])`
  carry them. (hc 0.1.23, app 0.1.20, 2026-12-07)

## Mods as UI host

Measured with a throwaway mod `oxo-spike` (`main.js`, `model.js`, `mod.json` `{"place":"none"}`),
opened by `herdr-app do tab.new --space <id> --name oxo-map --mod oxo-spike --props
'{"token":…}'`, checked with `herdr-app check` and `herdr-app shot`.

- `import { mapModel } from "./model.js"` in `main.js` loaded; the app documents `*.js` beside
  `main.js` as "more modules". (hc 0.1.23, app 0.1.20, 2026-12-07)
- `fetch("http://127.0.0.1:47123/facade", {headers: {"X-Oxo-Token": t}})` reached a loopback
  server and answered 200; the server saw the header, no `Origin` and no `User-Agent`. The same
  fetch without the header got the server's 401. (hc 0.1.23, app 0.1.20, 2026-12-07)
- Token sources: `props().token` from `tab.new {props}` was present; `readTextFile(<absolute
  path>)` read a token file outside the config folder. `exec("oxo", ["--version"])` failed with
  exit 127, `exec: node: not found`: `exec` has the login `PATH` without `nvm` (`exec("sh",
  ["-c", "echo $PATH"])` printed it), like the core. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `writeTextFile(<absolute path>, text, null)` wrote outside the config folder. (hc 0.1.23, app 0.1.20, 2026-12-07)
- The map: `div().absolute().left(x).top(y)` nodes inside a `relative()` box, and the edge as
  `window.paint_path(PathBuilder.stroke(2).move_to(…).cubic_bezier_to(…).build(), theme().accent)`
  in an `absolute().inset_0()` layer. The shot showed two nodes joined by the curved edge. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `image("mods/oxo-spike/map.svg").w(220).h(90)` of an SVG the mod folder held showed nothing in
  the same shot. Not pursued. (hc 0.1.23, app 0.1.20, 2026-12-07)
- Pan and zoom were not built. gpui-kit offers `on_scroll_wheel` for a custom viewport and
  `on_window_mouse_move` / `on_window_mouse_up` for drags (`gpui-kit.d.ts`, `AGENTS.md` of the app). (hc 0.1.23, app 0.1.20, 2026-12-07)
- `herdr-app shot` renders the window's frame even when it is covered or minimized (`herdr-app
  --skill`); it shows the shown tab, so the mod's tab had to be shown for the shot. (hc 0.1.23, app 0.1.20, 2026-12-07)
- `font_semibold()` and `font_bold()` on a mod's text drew the same glyphs as regular weight:
  a line title with either looked like its regular neighbour at 2x zoom of the shot. Weight
  cannot carry hierarchy in a mod; size, color and spacing can. (app 0.1.21 on Xvfb, 2026-12-08)
- On Xvfb, `herdr-app shot` returned the last painted frame: after a mod's async load the shot
  still showed the loading state until the pointer moved over the window (`xdotool
  mousemove_relative 1 1`). A click right after a pointer move was lost; about 300 ms between
  them worked. (app 0.1.21, 2026-12-08)
- `herdr-app do app.theme --name paper` (or `graphite`) switched the theme only once
  `appearance` in `settings.json` matched it (`"light"` for Paper, `"dark"` for Graphite);
  the app picked up the edited file without a restart. (app 0.1.21, 2026-12-08)

## oxolotl's pane

Measured with oxolotl's mod (`src/host/herdr-app/mod/`), installed by `oxo init` and opened in a
space of a scratch project, on 2026-12-08.

- `herdr-app do pane.split '{"direction":"right","mod":"oxolotl"}'` opened the mod as a pane beside
  the space's shell and focused it (`herdr-app status`: `focused_pane` the new pane). `focused()`
  in the mod's `init` named that space, whose `folder` from `spaces()` was the project. (hc 0.1.23,
  app 0.1.20, 2026-12-08)
- `"palette": [{"title": "oxolotl", "command": "pane.split", "args": {"direction": "right", "mod":
  "oxolotl"}}]` in `mod.json` passed `herdr-app check`; the palette lists mod entries under the
  group "Mod". Choosing the entry by hand was not measured. Since story portable-views/095 the
  entry opens a tab instead ("oxolotl's tab"). (hc 0.1.23, app 0.1.20, 2026-12-08)
- `herdr-app do oxolotl.runs` answered `{"ok": true}` and the shown copy got `runs` from
  `nextCommand()`. (hc 0.1.23, app 0.1.20, 2026-12-08)
- From the mod, `hc(["run", "--bg", "--json", "--no-parent", "--cwd", <project>, "--", "env",
  "ELECTRON_RUN_AS_NODE=1", "PATH=…", <runtime>, <cli>, "ui", "--json"])` started `oxo ui` in a
  hidden terminal (`"agent": "env"`); about a second later the terminal carried the labels the
  server set. (hc 0.1.23, app 0.1.20, 2026-12-08)
- A terminal `hc run` starts with the label `herdr.space` and without `herdr.tab` gets a tab of its
  own in that space (`herdr-app ls`: tab `adopt:tb:<t>`), `oxo ui` included. So the pane starts
  `oxo ui` with `oxo.space=<space>`, which the app ignores: the server stayed without a tab. One
  server serves each space; `hc ls` combines repeated `--label` filters. `runner.herdr` reads
  `oxo.space` where a terminal has no `herdr.space`: a session `session.launch` started and the
  coordinator of `runs.start` each got a tab in the pane's space, and `terminal.focus` switched to
  the session's tab. `herdr-app do space.close` of a served space left its server running.
  The pane therefore ends its server in `close(cx)` of its view, which the app calls once when the
  pane, tab or space goes and when it quits (`AGENTS.md` of the app, "Cleanup"; read, not
  measured).
  Measured in an isolated app (`HERDR_APP_HOME`, own core by `HC_SESSION` and XDG folders, under
  `xvfb-run`). (hc 0.1.23, app 0.1.21, 2026-12-08)
- `hc label <t> k=v …` sets labels on a terminal and `k=` removes one (`hc label --help`). `hc ls
  --label oxo.ui=<folder> --json` with a folder as value listed only the live terminal carrying it;
  its entries hold no labels, `hc get <t> --json` does. (hc 0.1.23, app 0.1.20, 2026-12-08)
- A reload of the mod after `oxo init` left its `oxo ui` running: a server started at 20:11 still
  served the pane installed at 22:33 and refused a request added in between. So the pane labels its
  server with `oxo.installation`, an ID `oxo init` writes into `launch.js`, and ends a server of
  another installation. `hc kill <t> --json` answers the terminal's record with `"state":
  "finished"`, also for one already ended. (2026-12-16)
- `hc read <t> --json` answers `{"complete", "how": "screen", "text"}`, the screen only; `--lines
  <n>` adds history above it. (hc 0.1.23, app 0.1.20, 2026-12-08)
- `fetch(<address>/requests/host.capabilities, {method: "POST", headers: {Authorization: "Bearer
  <token>"}})` from the mod reached `oxo ui` and answered 200. (hc 0.1.23, app 0.1.20, 2026-12-08)
- `exec("git", ["rev-parse", "--show-toplevel"], {cwd})` in a folder outside any repository
  answered code 128 with git's message on stderr. (hc 0.1.23, app 0.1.20, 2026-12-08)
- The app has no language setting: neither `AGENTS.md` of the app nor `herdr.d.ts` name one, and
  `herdr.d.ts` documents no language in `settings()` (read, not measured). The pane takes the language of `LC_ALL`, `LC_MESSAGES` or `LANG`
  that `exec("sh", …)` sees, which is the user's real environment. (app 0.1.20, 2026-12-08)
- `herdr-app check` writes `jsconfig.json` and `gpui-kit.d.ts` into the checked mod's folder. A mod
  whose `init` waits on `nextCommand()` passes the check with the warning "a reload stranded script
  tasks that will never settle". (app 0.1.20, 2026-12-08)

## oxolotl's tab

Measured with a throwaway mod `oxo-tab-spike` and then oxolotl's mod, installed by `oxo init` and
opened in spaces of two scratch projects, on 2026-12-08 (hc 0.1.23, app 0.1.20). `herdr-app do
mod.open` stood in for choosing the palette entry, which runs the same command.

- A palette entry runs one fixed command (`AGENTS.md` of the app, "palette"), so it cannot find an
  open tab itself. The entry `{"command": "mod.open", "args": {"name": "oxolotl"}}` opens the mod
  as an overlay; that copy gets `props().overlay` (`"mod-oxolotl"`), finds or opens the tab with
  `run(…)` and closes itself with `closeOverlay(props().overlay)`. `herdr-app status` listed no
  overlay afterwards.
- How the open tab is found: `panes()` lists the panes of every space, a mod pane with `mod`
  (the mod's folder name) and `tab`; the ids in `tab` are the `id`s of `spaces()[…].tabs`. A
  pane with `mod: "oxolotl"` in a tab of the shown space is the open tab; `run("tab.select",
  {id})` showed it, and `herdr-app ls` still listed one oxolotl tab in that space.
- `run("tab.new", {space, name: "oxolotl", mod: "oxolotl", props: {space}})` opened a tab named
  "oxolotl" whose only pane is the mod, with the window's whole width and height below the tab
  bar, and showed it. In another space the same entry opened that space's own tab, connected to
  its own project.
- In the overlay's `init`, `focused()` named the space and tab under the overlay. In the new tab's
  `init`, `focused()` still named the previous tab, so the tab's copy takes its space from
  `props().space`.
- A copy's tasks may end with its overlay: a write after `closeOverlay` was lost once; the mod
  runs `tab.select` or `tab.new` before it closes the overlay.
- `herdr-app check` passed for the mod with the palette entry `mod.open`.

### What the views can build on

- Text input: `InputState.new({placeholder, value})` + `Input.new(state)` (one line),
  `TextareaState` + `Textarea` (several lines), `NumberInput`, all from `gpui-base`, unstyled;
  the states take the keyboard with `focus()` and give it back with `blur()`. `Input` and
  `Textarea` rendered in the spike's shot as their placeholders.
- Selects: `Select.new(id)` with `.open(bool)`, `.on_open_change`, `.track_focus`,
  `.content_focus_handle` and a `Popup.new(id, trigger)` whose `.content(list)` you draw;
  `Combobox` is the same with a text input. The select holds no options or value of its own.
  The trigger rendered in the shot; choosing by click was not measured.
- Scrolling: `.overflow_y_scrollbar()` on a box with a height (a `h(120)` box of 40 rows showed
  the first rows), `ScrollHandle` (`gpui-base`) with `.track_scroll` to scroll from code,
  `Scrollbar.vertical(id)` beside a plain `overflow_y_scroll()` area, and `v_virtual_list` /
  `list` / `uniform_list` for long lists, which need a definite height (`gpui-kit.d.ts`).
- View models: rolldown bundles of `src/host/plugin-ui/pipelines/model.ts` and
  `requirements/model.ts` (ES modules without imports) loaded in the mod with `import * as …
  from "./pipelines-model.js"`; `withAgent(null)` answered `{agent: null, model: null, effort:
  null}`. `npm run build:editor` bundles each file of `src/host/plugin-ui/native/` into
  `build/herdr-mod/`, and `oxo init` copies them to the mod's `bridge/`; the text modules come
  the same way, functions included, which JSON could not carry.
- The facade's events do not reach the mod: the app's `fetch` answers `status`, `ok`, `url`,
  `text()` and `json()` only and reads no stream (`gpui-kit.d.ts`, `ShellFetchResponse`; read,
  not measured), and its `WebSocket` client finds no WebSocket in `oxo ui`. A view asks again
  on a `cx.timer` where its HTML view waits for an event.

## oxolotl's host binding

Measured from a claude terminal of the app with `herdr-app` and `hc` and through `oxo ui` started by
the pane, on 2026-12-08 (hc 0.1.23, app 0.1.20).

- `herdr-app status` names the shown space in `space` and its agent in `agent`. A space's
  `folder` from `herdr-app ls` is the one given to `space.new`, a subfolder of a repository too.
- `hc ls --label herdr.space=<space> --json` lists the live terminals of the space, a tab's agent
  started by `tab.new` included. An entry carries `status` (`working`, `blocked`, `done`,
  `idle`) only while its program reports one: a shell's entry has `agent: "bash"` and no
  `status`. `hc get` adds `title` (empty until the agent names it) and `status_ms`.
- `herdr-app do agent.focus --terminal <t>` answered `{"ok": true}` for an agent and for a
  shell, and showed its space and tab; for an unknown terminal it exits 1 with `{"error": "no
  running terminal \"t999\""}`.
- `herdr-app do layout.select --stack panel-body --child changes` and then `layout.toggle --id
  panel` showed the Changes panel of the `main` layout; toggled again it hid. Showing Files
  first, the pair hides the panel. Other layouts lack these ids.
- `herdr-app do tab.new --space <id> --folder <f> --argv '["less","README.md"]'` opened a tab
  running the program. Oxolotl uses `tab.new` with the workspace's space, the project root and
  `argv: ["vi", <absolute path>]` to open local files. Opening `reqs/container-pipeline.md` from
  the requirements facade showed its heading in `vi` in the new tab (Linux, app 0.1.21,
  hc 0.1.23, 2026-12-12).
- `hc events --json` without filter starts with a snapshot of every terminal, its `labels`
  included, then one line per change; accepting claude's trust dialog sent a `status` event that
  `oxo ui` posted as `agent-state.changed`.

## Publishing a mod

Read in `defaults/AGENTS.md` of `herdrdev/herdr-app` and on herdr.dev on 2026-12-07, not
measured.

- A mod is shared as its folder (`main.js`, `mod.json`, optional `link.js`, `keys.json`) in a
  public GitHub repository, one folder per mod, with a `RECIPE.md` and a screenshot
  `preview.png`. The repository carries the topic `herdr-mod` (`herdr-layout` for a layout).
  Then it "shows up at herdr.dev/layouts or herdr.dev/mods within the hour", at
  `herdr.dev/mods/<owner>/<name>`.
- There is no submission and no review: a mod page says "Mods aren't reviewed by Herdr." and
  offers "Report this mod".
- A `RECIPE.md` is a brief from which an agent with an empty folder builds the mod: `# Name`,
  a paragraph and `![Name](preview.png)`, then "What you see", "How it behaves", "Built from"
  and "Watch out".
- There is no install command. The user tells their agent to read
  `~/.config/herdr-app/AGENTS.md` and add `herdr.dev/mods/<owner>/<name>`; the agent reads
  every file, names network access, programs run and files read outside the mod's folder, copies
  the folder to `mods/` without the recipe and preview, renames it when the name is taken,
  merges `keys.json` and runs `herdr-app check`. When the files do not work on the user's
  version, it builds the mod from the recipe.
- Measured on herdr.dev/mods and the listed repositories on 2026-12-08: a gallery entry is a
  folder with `RECIPE.md`, `preview.png` and `mods/<name>/`, not the mod's folder itself. All 100
  sampled entries at a repository root had `mods/<name>/`. The gallery finds an entry in a nested
  folder too and names its page after the path: `<owner>/<repo>` for the root,
  `<owner>/<repo>--<folder>--<folder>` below it (`ezjones/repodash--herdr-app`). The entry's name
  does not follow the mod's folder.
- So oxolotl's entry is the repository root: `RECIPE.md`, `preview.png` and `mods/oxolotl/`, which
  holds a note naming the install commands and passes `herdr-app check` (app 0.1.21). The pane's
  source stays in `src/host/herdr-app/mod/`; copied alone it would not load, as `oxo init` adds
  `bridge/` and `launch.js`.
- On 2026-12-12 GitHub search for `topic:herdr-mod user:bollekski` returned oxolotl.
  The [gallery](https://herdr.dev/gallery/?type=mods) contained no oxolotl entry. Its latest
  `data-updated` across 2,264 entries was 2026-12-05T20:55:45Z. The recipe and preview first
  landed on December 8 (4882efd). Matching GitHub repository names against root and nested
  `data-page="/mods/…"` paths found 39 of 55 repos for `topic:herdr-mod created:2026-12-03..2026-12-04`
  and zero of the first 100 for `topic:herdr-mod created:2026-12-06..2026-12-12`.
  This pointed to a stale public index. Those timestamps date the entries and left the
  crawler's verdict open.
- Measured on 2026-12-13: the [live mod index](https://assets.herdr.dev/mods/index.json)
  generated at 18:00:15 UTC includes `bollekski/oxolotl` at the repository root (`path: ""`,
  `headCommit: cc66d4f`, `modNames: ["oxolotl"]`, `hasPreview: true`). Its
  [1000×625 preview](https://assets.herdr.dev/previews/5065b90e34520e084dd788ea99cfa890427a2a970fb9ad302ef30a6ea727aa72.png)
  matches the repository's `preview.png` byte for byte. The published gallery HTML still tops
  out at `data-updated="2026-12-05T20:55:45Z"` and has no oxolotl card or detail-page link.
  Running the site's [card reconciliation](https://herdr.dev/live/gallery-cards.js) with that
  HTML's page-link map and the live index produces an oxolotl card with the preview and an
  empty `page` field. The script takes detail links from the published HTML. The RepoDash
  control retains `/mods/ezjones/repodash--herdr-app/`, which serves `RepoDash · Herdr mods`.
  Both spellings of `/mods/bollekski/oxolotl`, with and without a trailing slash, return HTTP
  200 with the home page's title and canonical URL. The live index has picked up the mod.
  The published gallery snapshot still omits it, so the live card has no standalone page link.
- Measured on 2026-12-15: the [gallery](https://herdr.dev/gallery/?type=mods) rendered in Chromium
  shows the oxolotl card with preview and description. The browser adds it from the live index
  (generated 16:30:15 UTC, `headCommit: 400f258`); `curl` sees only the static HTML, still of
  2026-12-05. The maintainer says that HTML "only updates when the site redeploys"
  ([herdr-app#1397](https://github.com/herdrdev/herdr-app/issues/1397)). Detail pages are missing
  for other live-only entries too
  ([herdr-app#1697](https://github.com/herdrdev/herdr-app/issues/1697)), so
  `/mods/bollekski/oxolotl` still answers with the home page. To check a listing, read the live
  index or render the gallery.
- The card's text is the first paragraph of `RECIPE.md`. Across the 1735 entries of that index no
  text is longer than 500 characters.
- A terminal of the app does not get the app's `HERDR_APP_HOME`, so `oxo init` there installs the
  mod under `~/.config/herdr-app` (second instance with its own home, app 0.1.21, hc 0.1.23,
  2026-12-08).
- herdr's terminal program (TUI) lists plugins differently (topic `herdr-plugin`, manifest
  `herdr-plugin.toml`); out of scope like the TUI itself.

## The native map

Measured with oxolotl's mod in a second app instance (`HERDR_APP_HOME` set to a scratch folder) on
2026-12-08 (hc 0.1.23, app 0.1.20).

- Event positions and `on_size_change` sizes come in window px; element sizes and positions in the
  script's px, which the app zoom scales. The map divides by `settings().zoom` (1.3 in the measure):
  without it the field's rest position sat off-centre.
- `window.paint_path(PathBuilder.stroke(w)…build(), color)` in an absolute box over the field drew the
  lanes in the box's coordinates.
- A second instance shares herdr-core with the main window: its spaces and the spaces of others appear in
  both. Its welcome overlay stays until `"frame.welcomed": "finished"` is in its `shared.json`.
- An agent stand-in in a tab (`herdr-app do tab.new --argv '["sh", …]'` printing OSC 7501 states) plus
  the activity hook run with its `HC_TERMINAL_ID` and `{"tool_input": {"command": "oxo show <id>"}}`
  placed its badge on the star; a changed state showed on the map within one poll.
- App 0.1.21 (2026-12-08): `"appearance": "light"` in the app's `settings.json` switched the open window
  to the light theme without a restart; `app.theme {name: "paper"}` alone left a dark appearance dark.
  Starting the app with `LC_ALL=de_DE.UTF-8` gave the pane German texts. A second instance under
  `xvfb-run` with its own `HC_SESSION` and `XDG_*` folders ran without touching the user's window.

## Motion, floating lists and hover

Read in `gpui-kit.d.ts` and `AGENTS.md` of the app, then measured with a throwaway mod in a
second instance (own `HERDR_APP_HOME`, own core by `HC_SESSION` and `XDG_*` folders, under
`xvfb-run` with `WAYLAND_DISPLAY` unset, which the app otherwise tries first and panics on).

- Redraw from the script: `cx.timer.every(42, (cx) => { …; cx.notify(); })` re-ran `render` once
  per tick, 24 ticks in about 1150 ms (about 21 a second): `every` measures the interval from the
  end of one call. For 24 a second the interval is about 40 ms. (app 0.1.21, 2026-12-09)
- When the mod's tab was not shown (`tab.select` of another tab), the timer kept ticking (24
  ticks a second on) and `render` stopped (renders stayed at 84); `window()?.visible` stayed
  `true`, as it reports the window, not the pane. So a hidden pane costs no redraw, but its timer
  keeps running; the mod stops it itself. AGENTS.md of the app: "Mod timers keep running while
  the window is hidden". (app 0.1.21, 2026-12-09)
- The kit's native motion: `.transition(property, ms | {duration, delay, easing})`,
  `.spring(property, {response, damping, epsilon})` and `.loop(property, {from, to, period,
  easing})`, for the properties `opacity`, `width`, `height`, `left` and `top` only (type
  `MotionProperty`); also `.frames(strings, ms)` and `svg(…).spin(ms)`. They run in native code,
  "only while drawn" (`gpui-kit.d.ts`; `loop` at about 30 fps). Measured: a box with
  `.transition("left", {duration: 1200, easing: "linear"})` whose `left` changed every 1500 ms
  showed at four positions between its two targets in four shots, and a box with
  `.loop("opacity", {from: 0, to: 1, period: 1000})` at different opacities, while the script
  rendered 4 times in total. AGENTS.md of the app asks mods to animate natively, never with a
  timer: every redraw of a mod redraws the whole window. (app 0.1.21, 2026-12-09)
- Per frame from the script, each rendered anew on a 42 ms timer: an `absolute()` box's
  `left`/`top`, its `w`/`h` and `.opacity(…)`, and the color of
  `window.paint_path(path, "#00ff00" + alpha)` with an 8-digit hex color: two shots 500 ms apart
  showed the box at another place and size, fainter, and the line from opaque to dim. The kit has
  no scale or transform: `MotionProperty` and the element methods offer none, so a scale is
  `w`/`h` (and the drawn geometry) computed anew; text inside does not scale. Path color and
  path geometry have no native motion; they change only by rendering anew. (app 0.1.21, 2026-12-09)
- A list floating over the view below an input: `Popup.new(id, trigger).anchor("top_left")` from
  `gpui-base`, with the list given to `.content(…)` while open (`.when(open, el =>
  el.content(list))`). It "paints that content in a layer above the rest of the window and keeps
  it clear of the window edges" (`gpui-kit.d.ts`). Measured with `Input.new(state)` as the
  trigger: the list lay under the input over the next box, which stayed where it was. The anchor
  names the content's corner pinned to the trigger: `bottom_left` put the list above the input.
  `Popover` (opens by press) and `HoverCard` (opens by resting) are the same layer with their
  own open state; there is no `anchored`, `deferred` or `overlay` element call. (app 0.1.21, 2026-12-09)
- Hover: `.on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })` on a row and
  `.when(this.hovered, el => el.child(…))` showed the child only while the pointer was on the
  row; the row grew by the child's height (8 px here), so reserve the space to keep the content
  after it still. `.hover(s => s.bg(c).opacity(0.4).text_color(c2))` applied all three to the
  hovered row, its text included; a `hover` style acts on the hovered element only, and the kit
  has no group hover (no `group`/`group_hover` in `gpui-kit.d.ts`). Pointer moves came from
  `xdotool` with the instance's `XAUTHORITY`; window offset `+2+40` from `xwininfo`. (app 0.1.21, 2026-12-09)

## Native requirements list

Measured with herdr-app 0.1.20 in an isolated `HERDR_APP_HOME` and a scratch project installed with
`oxo init` on 2026-12-08. Pointing `XDG_CONFIG_HOME/herdr-app` to the same test app home let the
server, launched by herdr-core, find the test application's socket.

- The list polls `work.list` and `requirements.details` every five seconds once opened. Moving a
  malformed requirement out of the scratch Work Store brought the tree back. A successful response
  with `kind: "error"` displayed as an error, including the path and parser message.
- gpui-base's `Button.new(id)` took focus with Tab. Left and Right fold the tree when the list
  handles the key before the pane switches views. A retained input's `submit`
  event created a todo and renamed its file through the same requests as the HTML view.
- At roughly 320 px of list body width the German status and progress lines wrapped, and the
  controls stayed inside the pane. In Look, the **Appearance** selection sets which half of the
  theme is visible. `app.theme {name: "paper"}` sets the light half for the layout.

## Native Runs

Measured in an isolated app 0.1.20 with hc 0.1.23 on 2026-12-08. The fixture and click steps
are in [the Runs live check](live-check/portable-views-120-native-runs.md).

- GPUI buttons with a tab stop accept focus and keyboard activation. The Runs view calls
  `window.focus_next()` and `window.focus_prev()` on Tab and Shift+Tab when its pane gets the
  key. In the fixture, Tab and Enter opened the composition and selected an offered story.
- A FIFO at the fresh fixture’s UI-state path kept `runs.list` pending long enough to shoot
  the loading state. Feeding it an empty document showed the empty state. A non-list
  `entries.runs` showed the error, and restoring the correct file restored the run on the next poll.
- The composition started `run_25fe04f9` with a coordinator terminal and the build and verify
  tasks. It appeared in the view and `oxo run ready run_25fe04f9 --json` returned the build
  task. The UI switched to stacked list and detail at a pane width of about 324 px.
- A coordinator started without a space has no tab: the app answered success to `agent.focus`
  while leaving the current tab in front. With the coordinator assigned a space and tab and the
  app reopened, **Show terminal** brought that tab forward.

## Native forms

Pipelines, settings and start dialog, in an isolated instance on 2026-12-08.

- `set_value` on an `InputState` or `TextareaState` fires no `change` event, so a view that sets a
  field from code updates its own draft too. (noted while building the views, app 0.1.20, not
  measured again)
- `HC_SESSION=<name>` with own `HERDR_APP_HOME` and `XDG_*` folders, `hc server start` and
  `xvfb-run herdr-app` gave an instance with its own core: its spaces and terminals stay out of
  the person's window. Ending every terminal removed the space. (hc 0.1.23, app 0.1.21)
- `"appearance": "light"` in the instance's `settings.json` switched the open window to the
  light half of the theme. (app 0.1.21)
- Enter on a focused `Button` reaches the `on_key_down` of the elements around it and then clicks
  the button: one Enter did both. A view that acts on Enter keeps its own highlight
  (`KeyCursor`) and its buttons out of the Tab order. (app 0.1.21, 2026-12-16)
- An element that held the focus and is no longer drawn takes the keyboard with it: the pane heard
  no key until it took the focus itself. (app 0.1.21, 2026-12-16)
- A `ScrollHandle` on an `overflow_y_scrollbar()` area inside another such area did not move it:
  the outer one scrolled, and `scroll_to_item` had no effect. (app 0.1.21, 2026-12-16)

## Runs as cards

Measured in an isolated instance under Xvfb with app 0.1.21 on 2026-12-16, at zoom 1.2.

- `ScrollHandle` reads its position and sets none. An `absolute()` child without size at `top(y)` of a
  `relative()` scroll area, revealed with `scroll_to_item(<its index>)` in the same render, scrolled
  the area to any place, so Up, Down, Page Up, Page Down, Home and End work.
- `handle.is_focused()` answers false once the element of the handle is gone. A view that wants to
  take the keyboard back asks before it draws the change.
- `track_focus` on a `Button` gave it a handle of the script: `focus()` right after the click that
  draws the button again reached it.
- A `Button` sets its text tighter than a `div`; `line_height("150%")` gives wrapped titles room.
- `text_ellipsis_middle()` cut the id of `<id> · <step>` and kept the step in a 320 px pane.

## Dragging a selection

Measured with herdr-app 0.1.21 under Xvfb on 2026-12-16. In a three-row mod I pressed the
left button on A, moved over B and then C and released. The release handler recorded B, C, A.
Keep the dragged id from `on_mouse_down("left", …)`. Each row receives
`on_window_mouse_move` with its own `local_position` even after a redraw. Move the id to the
row containing the pointer, call `cx.notify()` and clear the id on the list's
`on_window_mouse_up("left", …)`. No file drop is involved.

## Companion split

herdr-app 0.1.21 and hc 0.1.23 on Linux, 2026-12-16. For a throwaway terminal in
`/tmp`, `herdr-app ls` paired its address with a `pane` in `spaces[].tabs[].terminals[]`.
`herdr-app do pane.split --direction right --pane <pane> --argv '["claude","--model","haiku","No tools. Reply exactly: alpha 42 omega."]'`
returned a new `pane` and `terminal`. Both terminals appeared in the same tab.
`hc get` showed the whole prompt as one argument in `foreground.argv`, no permission
override, and `status.app: "claude-code"` with state `blocked`, kind `permission` and
message `trust this folder`. In a trusted project, claude 2.1.348 in a split took the whole
prompt and replied (isolated instance under `xvfb-run`).

- **Rights:** no permission flag is added, so the agent runs with the rights of its own user
  settings (here claude's auto mode).
- **Folder:** `pane.split` has no folder argument and opens in the current folder of the split
  terminal's shell (`/usr` after `cd /usr`). `sh -c 'cd "$1" && shift && exec "$@"' sh <folder>
  <program>` as `--argv` starts the program elsewhere; herdr-core still reports its status.
- **End of an agent:** a terminal whose program was the agent turns `finished`; a shell that ran
  the agent stays `live` with `status: null`.
- With the window closed, `herdr-app ls` prints `no Herdr window at <socket>` as plain text on
  stderr and exits 2, while `hc` keeps working.

## Board redraw while dragging

Measured on 2026-12-17 in herdr-app 0.1.21 under Xvfb (1280 × 1024, zoom 1,
software rendering, no overlays), with a separate `HERDR_APP_HOME`, `HC_SESSION`
and XDG directories. A temporary mod drew the native Board with 60 open stories,
one lifted, its empty frame in Open and its target in In progress. After warm-up
the mod requested continuous redraws with `cx.timer.every(1, …)` and `cx.notify()`.
The 31 render starts spanned 1,440 ms. The 30 intervals averaged 48 ms (47–49 ms).
Building the element tree in the script took 6–11 ms of each redraw.

The window cannot keep up with a floating card updated every 40 ms on this setup.
The board leaves it out and redraws the drag feedback when the target changes.
