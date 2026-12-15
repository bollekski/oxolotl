---
type: story
disposition: needs-info
---
# Every project gets the view of the whole that its agents read before any work

## Goal
The user of oxolotl and every agent in their project see the whole of the project on one page: what
it is for, how its parts work together and which lines hold everywhere. Features built one by one
then keep fitting together.

## Context
Source: conversation with the user, 2026-12-15. The user wants this and has exempted it from the
pruning of the work tree (`prune-work-tree`). The pruning comes first.

- The model is oxolotl's own `north-star.md`, the North Star as the view of the whole. There the
  user decided: no further document, and only the user changes it, in a session with an agent.
- Today stage 1 (`skills/oxo-stage/1-north-star.md`) writes problem, audience, goal, scope and hard
  limits. How the parts work together and the lines that hold everywhere are missing.
- Today `oxo init` (`src/host/cli/agent-instructions.ts`) tells agents to read the North Star only
  before they change direction or design. An agent that builds an ordinary story may never read it.
- The map shows the work, and leaves out how the product fits together.

## Assumption, unchecked
Agents build better fitting work when they know the whole. The cheapest check is oxolotl itself:
since `e01cbb8` its `AGENTS.md` sends every agent to the page first. Ask the user what they have seen
since then before building.

## Open, for the user
1. **How far does the first version go?**
   - Text only (recommended): stage 1 writes the page, every agent reads it before any work, and an
     existing project gets it by running stage 1 again. Strongest argument against: the user, who
     alone maintains the page, never sees it in oxolotl, so it goes stale unnoticed.
   - Text and a view of the page in the editor. It needs a draft and work in both hosts.
2. **Does "only the user changes it" hold for every project**, or does each project choose?

Continue with `oxo-shape` on this story: settle both questions and write the final criteria. The
criteria below cover the text-only version and are a proposal.

## Acceptance criteria
- [ ] Stage 1 writes a page that shows what the project is for, how its parts work together and which lines hold everywhere, and keeps the user's original request
- [ ] Running stage 1 in a project with an earlier North Star proposes the missing parts and keeps what still holds
- [ ] After `oxo init`, the project's agent instructions send every agent to the page before any work
