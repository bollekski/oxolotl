# Live check: oxolotl's pane in the herdr app (portable-views/090)

The pane shows three states: loading, error with the next step, and connected. Fixture project:
any Git repository you may change, such as a fresh clone of this repo; the error state needs a
folder outside any repository, such as `/tmp/oxo-no-repo` (`mkdir -p /tmp/oxo-no-repo`).

1. In a terminal of the herdr app, in the fixture project: `oxo init`. The last line reads
   'Installed the herdr app's pane in ~/.config/herdr-app/mods/oxolotl; open it with "oxolotl" in
   the app's command palette.' and init exits 0. Run `herdr-app check ~/.config/herdr-app/mods/oxolotl`
   and confirm it prints `check passed`. If you set `HERDR_APP_HOME`, use that folder in both paths.
2. Ctrl+Shift+P, type "oxolotl", choose the entry under "Mod". A tab named "oxolotl" opens in the
   space, and the pane is its only one. It shows the loading state for about a second ("Starting
   oxo ui for this project …" with a spinner), then the connected state: a dot, "Connected to
   oxo ui · <project folder>", the heading "Map" and the map.
3. Head of the pane: the tabs read Work, Runs, Settings, in the HTML editor's order; under Work,
   Map and List. Click each; the heading follows and the chosen tab shows in the accent color on
   the selected background. Click a pane tab and press → and ←: the views step Map, List, Runs,
   Settings and wrap around.
4. Switch to the shell's tab and open the palette entry a second time: the app shows the open
   oxolotl tab and opens no second one, and `hc ls --label oxo.ui=<project folder>` lists one
   terminal.
5. Error state: new space with the folder `/tmp/oxo-no-repo`, then the palette entry. The pane
   shows in red "This space's folder lies in no Git repository.", git's message in a box, the next
   step "Open the pane in a space whose folder is a project, or change the space's folder." and the
   button "Try again". Enter or a click on the button tries again and ends in the same state.
6. German: quit the app, start it from a shell with `LANG=de_DE.UTF-8 herdr-app`, open the pane
   again (the pane reads the locale through `exec`, which runs with the user's real environment; if it
   stays English, check whether `LC_ALL` or `LC_MESSAGES` overrides `LANG` in the login shell).
   Tabs read Arbeit, Läufe, Einstellungen, the views Karte and Liste, the connected line
   "Mit oxo ui verbunden · …", the error of step 5 "Der Ordner
   dieses Space liegt in keinem Git-Repository." and the button "Erneut versuchen".
7. Themes: in Settings › Look pick a light theme and repeat steps 2 and 5, then a dark one. Text,
   tabs, the selected tab, the red error title and the button stay readable; the pane's head uses
   the sidebar's color, its body the terminals' background.
8. Width: drag the pane to about 320 px. The tabs stay on their rows; long lines wrap, and the body
   scrolls vertically only.

9. Host binding: the pane's view is not drawn yet (stories 100 to 130), so ask its server directly.
   In the space of step 2 open a second tab with an agent: `+` in the tab bar, then `claude`
   in the fixture project; let it stop at its trust dialog. In the first tab's shell, with the
   server terminal `<t>` of `hc ls --label oxo.ui=<project folder>`:
   `A=$(hc get <t> --json | jq -r '.labels["oxo.ui.address"]')`,
   `T=$(hc get <t> --json | jq -r '.labels["oxo.ui.token"]')` and
   `ask() { curl -s -X POST -H "Authorization: Bearer $T" --data "$2" "$A/requests/$1"; echo; }`.
   - `ask host.capabilities '{}'` answers `{"navigation":true,"status":false}`.
   - `ask project.focused '{}'` names the project folder and the space's id; give the space a
     subfolder of the project as its folder and it still names the project folder.
   - `ask work.live '{"project":"<project folder>"}'` lists the agent of the second tab under
     `agents` with `"state":"blocked"`, and not the shell.
   - `ask terminal.peek '{"terminal":"<agent t>","lines":5}'` shows the trust dialog's last lines.
   - In a second shell `curl -s -N -H "Authorization: Bearer $T" "$A/events"`, then accept the
     dialog in the agent's tab: the stream prints `event: agent-state.changed`.
   - `ask terminal.focus '{"terminal":"<agent t>"}'` answers `{"kind":"focused"}` and the app
     shows the agent's tab.
   - `ask requirements.sourceControl '{"project":"<project folder>"}'` answers `{"kind":"done"}`
     and opens the Changes panel on the right; asked again it closes it.
   - `ask context.open '{"project":"<project folder>"}'` answers an error that the app has no
     editor and names `.oxolotl/oxolotl.json`.

10. Project boundary: copy the fixture project to a second folder `<other project>` (any other Git
    repository works) and open a space for it: `herdr-app do space.new --name other --folder
    <other project> --focus false`, then `herdr-app do space.select --id <its space>` so it is in
    front. With `ask` of step 9 for the server of the first project:
    - `ask project.focused '{}'` names the first project's folder and its space, not the space in
      front.
    - `ask work.list '{"project":null}'` answers the same as
      `ask work.list '{"project":"<project folder>"}'`.
    - `ask work.list '{"project":"<other project>"}'` answers
      `{"error":"This server serves <project folder>. Send that folder or null as the project."}`.
    - Move the other folder away (`mv <other project> <other project>-moved`) while its space stays
      open: `ask project.focused '{}'` and `ask work.live '{"project":"<project folder>"}'` still
      answer. Move it back and close the space.

11. Core restart, with a core of your own, never the app's: in a shell outside the app, set
    `E="env -u HC_TERMINAL_SOCKET -u HC_TERMINAL_ID -u HC_SCOPE HC_SESSION=oxocheck
    XDG_STATE_HOME=/tmp/oxocheck/state XDG_CONFIG_HOME=/tmp/oxocheck/config
    XDG_DATA_HOME=/tmp/oxocheck/data XDG_CACHE_HOME=/tmp/oxocheck/cache"` and run `$E hc server
    start`.
    - A stand-in agent reports the state written in a file through OSC 7501:
      `echo working > /tmp/oxocheck/state.txt`, then `$E hc run --bg --name fake -- sh -c 'last=;
      while :; do s=$(cat /tmp/oxocheck/state.txt); [ "$s" != "$last" ] && printf "\033]7501;state=%s\033\\\\" "$s"
      && last=$s; sleep 0.3; done'`. `$E hc get fake --json` shows `"status":{"state":"working"}`.
    - Start the server in that core: `$E hc run --bg --name ui --cwd <project folder> -- env
      PATH=<folder of node>:$PATH oxo ui --json`, read address and token from `$E hc get ui --json`
      as in step 9 and open `curl -s -N -H "Authorization: Bearer $T" "$A/events"`.
    - `$E hc server restart`, then at once `echo blocked > /tmp/oxocheck/state.txt`. Within two
      seconds the stream prints `event: agent-state.changed`.
    - Clean up: `$E hc kill fake`, `$E hc kill ui`, `$E hc server stop`.

Clean up: close the spaces of steps 2 and 5; `hc ls --label oxo.ui=<project folder>` names the
server's terminal, `hc kill <t>` ends it.
