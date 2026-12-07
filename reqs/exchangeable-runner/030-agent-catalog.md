---
type: story
review: required
built: 81ab1925a2944547f3308cf26d973e8082332197
verified: d286d50600112d5f892b629044d68c6ee40b4620 review-codex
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
- [x] No file under `src/logic/runner.orca/` names an agent's skill folder, model, skill syntax or session file layout; the catalog component holds them
  - evidence: The Orca runner keeps its supported agents and default; model IDs, skill paths, syntax and session layouts are defined in agent-catalog.builtin. The runner matches Orca dispatch prompts via agent-catalog.contract.
- [x] `oxo init`, the pipeline editor's agent offers and the usage of a finished Orca run show the same as before; the existing tests of these paths pass unchanged in their assertions
  - evidence: npm run verify passed with 1,355 tests across 99 files. Assertions for oxo init, plugin-worker start and runs, and finished-run usage in runner-orca.test.ts are unchanged from 1a9c403; the skill assertions moved to agent-catalog.test.ts.
- [x] The Runner contract no longer carries `agentSkills`, `agentChoices` or `skillInvocation`; callers take them from the catalog
  - evidence: Runner has none of the three members. CLI init and project skills, plugin-worker offers and operator launch, and pipeline brief and merge rendering use AgentCatalog wired in the two composition roots.
