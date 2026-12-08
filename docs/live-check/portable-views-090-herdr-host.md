# Live check: oxolotl's pane in the herdr app (portable-views/090)

The pane shows three states: loading, error with the next step, and connected. Fixture project:
any Git repository you may change, such as a fresh clone of this repo; the error state needs a
folder outside any repository, such as `/tmp/oxo-no-repo` (`mkdir -p /tmp/oxo-no-repo`).

1. In a terminal of the herdr app, in the fixture project: `oxo init`. The last line reads
   'Installed the herdr app's pane in ~/.config/herdr-app/mods/oxolotl; open it with "oxolotl" in
   the app's command palette.' and init exits 0. Run `herdr-app check ~/.config/herdr-app/mods/oxolotl`
   and confirm it prints `check passed`. If you set `HERDR_APP_HOME`, use that folder in both paths.
2. Ctrl+Shift+P, type "oxolotl", choose the entry under "Mod". A pane opens to the right of the
   terminal. It shows the loading state for about a second ("Starting oxo ui for this project …"
   with a spinner), then the connected state: a dot, "Connected to oxo ui · <project folder>",
   the heading "Map" and the line that the view is not drawn yet.
3. Head of the pane: the tabs read Work, Runs, Settings, in the HTML editor's order; under Work,
   Map and List. Click each; the heading follows and the chosen tab shows in the accent color on
   the selected background. Click a pane tab and press → and ←: the views step Map, List, Runs,
   Settings and wrap around.
4. Open the palette entry a second time in the same space: the new pane connects at once and
   `hc ls --label oxo.ui=<project folder>` lists one terminal, not two.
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

Clean up: close the spaces of steps 2 and 5; `hc ls --label oxo.ui=<project folder>` names the
server's terminal, `hc kill <t>` ends it.
