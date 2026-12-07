---
type: story
review: required
---
# Agent knowledge lives in an agent catalog, not in the Orca runner

## Goal
A second runner starts claude, codex and agy with the same skill folders, model offers, skill
syntax and usage readers as Orca, without copying them.

## Context
- `src/logic/runner.orca/index.ts` holds `orcaAgents`, `agentChoices`, `agentSkills`,
  `inSkillSyntax`; `usage-claude.ts`, `usage-codex.ts`, `session-usage.ts`,
  `user-messages.ts` read an agent's session files. Callers: `host/project-skills`,
  `host/cli/init.ts`, `host/plugin-worker/agent-offers.ts`, `pipeline`.
- Structure change only: every behaviour stays.
- Proposal: `src/logic/agent-catalog.contract/` with one implementation folder; the runner keeps
  only which of the catalog's agents it can start.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] No file under `src/logic/runner.orca/` names an agent's skill folder, model, skill syntax or session file layout; the catalog component holds them
- [ ] `oxo init`, the pipeline editor's agent offers and the usage of a finished Orca run show the same as before; the existing tests of these paths pass unchanged in their assertions
- [ ] The Runner contract no longer carries `agentSkills`, `agentChoices` or `skillInvocation`; callers take them from the catalog
