---
type: story
review: required
built: 81ab1925a2944547f3308cf26d973e8082332197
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
  - evidence: src/logic/runner.orca/ keeps only startedAgents and defaultAgent; skill folders, model offers, skill syntax and session file readers (usage-claude.ts, usage-codex.ts, user-messages.ts, session-files.ts) live in src/logic/agent-catalog.builtin/ behind src/logic/agent-catalog.contract/; rg for skill folders, models, CLAUDE_CONFIG_DIR, CODEX_HOME in runner.orca finds none
- [x] `oxo init`, the pipeline editor's agent offers and the usage of a finished Orca run show the same as before; the existing tests of these paths pass unchanged in their assertions
  - evidence: npm run verify passes at 81ab192 (1355 tests); test/cli/init.test.ts, test/plugin-worker/start.test.ts, runs.test.ts, operator.test.ts and the usage tests in test/logic/runner-orca.test.ts pass with unchanged assertions; the agentSkills and skillInvocation cases moved unchanged into test/logic/agent-catalog.test.ts
- [x] The Runner contract no longer carries `agentSkills`, `agentChoices` or `skillInvocation`; callers take them from the catalog
  - evidence: src/logic/runner.contract/index.ts no longer declares agentSkills, agentChoices or skillInvocation; cli/init.ts, plugin-worker agent-offers.ts and project-settings.ts, and pipeline brief.ts, start.ts, auto-merge.ts take them from AgentCatalog wired in cli/main.ts and plugin-worker/main.ts
