# Live check: oxolotl in the herdr app's mod gallery (portable-views/140)

## Publish the listing

Do this after the branch with the gallery files is merged into `main` and pushed, and after a
release of `oxolotl` with the herdr app's pane is on npm: the recipe installs from npm, and version
0.1.2 carries no pane.

1. `gh repo edit bollekski/oxolotl --add-topic herdr-mod`
2. Within an hour open <https://herdr.dev/mods/bollekski/oxolotl>. It shows "oxolotl" with the
   preview of the map.
3. In a terminal of the herdr app, in a Git project without oxolotl, tell your agent:
   "Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/bollekski/oxolotl". It
   runs `npm install -g oxolotl` and `oxo init`. "oxolotl" in the command palette then opens the
   tab, which reads "Connected to oxo ui · <project folder>".

## The note of a hand-copied entry

Copy `mods/oxolotl/` of this repository to `mods/oxolotl-note/` of a scratch app home and open it.
It names the two install commands. Look at it with `LANG=de_DE.UTF-8` and with an English locale,
in a light and a dark theme. `herdr-app check` passed on the folder; the builder did not open it.

## Seen by the builder

On 2026-12-08 with app 0.1.21 and hc 0.1.23, in a second app instance with its own home: in a fresh
Git repository, `npm install -g <tarball of this build>` (in place of the unreleased version),
`oxo init`, `herdr-app check` ("check passed") and `herdr-app do mod.open --name oxolotl` ended
with the tab connected to that project. No agent followed the recipe, and the palette entry was
not clicked.
