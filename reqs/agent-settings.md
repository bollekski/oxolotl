---
type: feature
---
# Choose agent, model and effort of operator, companion and coach in the settings

## Goal
The user sees and changes in oxolotl's settings which agent, model and effort the operator, the companion and the coach start with.

## Playback, confirmed by the user on 2026-12-16
- **Today:** only the operator has such values (`operatorAgent`, `operatorModel`, `operatorEffort`). In Orca they lie in the plugin's settings, in the herdr app in the user's `settings.json`; oxolotl's own settings do not show them. The companion takes the agent of the watched session, without model and effort. The coach always starts with the runner's defaults.
- **Change:** a section "Agents" in the settings with one row each for operator, companion and coach.
- **Why in the settings:** in the menu of `evolution/130-start-coach-orca` every start would ask again.

## Decisions
- User, 2026-12-16: an empty companion agent means the agent of the watched session.
- Proposal: companion model and effort apply only with a companion agent chosen, because a model belongs to one agent. The operator's fallbacks stay as they are; the coach gets the same ones.
- Proposal: the values stay user settings of the host, so they hold for all projects, and the section says so.
- Proposal: starts from the command line and after a merge keep their agents; only starts from the window use these values.
- The user asked for a link from here to the plugin's settings. Orca opens only `http:`, `https:` and `mailto:` addresses for a plugin (`docs/orca-facts.md`, "Link to the plugin's settings"), so the section names the place in words.

## Cut
1. `010-launch-values`: companion and coach start with the user's values, on both runners.
2. `020-agents-section-orca`: the section in Orca.
3. `030-agents-section-herdr`: the section in the herdr app.
