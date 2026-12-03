---
type: bug
skill: mattpocock-skills:diagnosing-bugs
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Switching projects shows the other project for about a second

## Observed
Switching between two projects in Orca with an oxolotl editor open in each: the tab first shows the other project for about 1 s, then its own. The user finds the delay unsightly.

## Expected
A tab shows its own project from the first frame after the switch, without showing the other project in between.

## Reproduction
1. Open Orca with two projects, each with an oxolotl editor open (`map.oxolotl` or `work.oxolotl`).
2. Switch from one project to the other in Orca.
3. Watch the tab of the project you switched to: for about 1 s it shows the other project's content.

## Out of scope
Each tab ends on its own project, and the plugin log shows no `too many panel requests` (fixed by an earlier merge).

## Context
The fix bound each editor to a project: `src/host/plugin-ui/editor-project.ts` asks `project.focused` once and names the folder in each request; a visible editor whose project differs from the focused workspace switches to that project after `FOCUS_SETTLE_MS` (1 s), waiting on `seen()` in `src/host/plugin-ui/sight.ts` (an animation frame). Its report named this risk: if Orca gives a hidden editor animation frames, `seen()` resolves while hidden and a returning tab shows the other project for about 1 s. Candidates: that focus correction rebinding a hidden editor to the other project, or the settle delay itself. Orca keeps editors of visited projects mounted while hidden.
## Acceptance criteria
- [x] The reproduction shows each tab with its own project from the first frame, no other project in between.
- [x] A regression test under `test/plugin-ui/` that was red before the fix shows a hidden editor keeps its project while another project is focused.
- [x] `npm run verify` runs green.
