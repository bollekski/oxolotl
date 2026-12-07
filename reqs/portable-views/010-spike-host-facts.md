---
type: story
---
# Measure what the herdr app offers a UI host

## Goal
The builders of the herdr app host and its native views know from measurement how a mod reaches
`oxo ui`, which oxolotl code a mod can load, how the map can be drawn natively, and how the app
focuses a terminal and tells a hook which terminal it runs in.

## Context
- Feature spec "herdr app": docs of v0.1.20, nothing measured. The user installs the herdr app
  first.
- Facts go to `docs/herdr-facts.md`, the adapter's facts file; story `exchangeable-runner/010`
  writes runner facts there too, this story adds the UI host's.
- Design: deliberately without design (docs only).

## Acceptance criteria
- [ ] `docs/herdr-facts.md` records, with version and date, the command a mod and a shell run to focus an agent's terminal and a space, and the fields a mod reads for agents and their states
- [ ] The file records whether a mod's `fetch` reaches `oxo ui` on loopback with a token header, and how the mod gets the token (`exec` of `oxo`, a file, `props`)
- [ ] The file records whether a mod can load further modules (relative imports or one bundled `main.js`), so oxolotl's texts and view models built for the HTML views run in a mod
- [ ] The file records how the map can be drawn: gpui-kit elements for nodes, edges, pan and zoom, or an SVG file the mod writes and shows with `image()`; a prototype mod shows one map node with an edge
- [ ] The file records which environment variable names the terminal to a process inside it, and whether claude's and codex's hooks see it
