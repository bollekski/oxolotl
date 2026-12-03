---
category: architecture
---

# One repository for CLI, plugin and skills

oxolotl keeps its command-line tool, its Orca plugin and its skills in a single repository.
The contract between CLI and plugin lives in one place, with one version and one commit, so a
change to it is one change, not two coordinated ones across repositories.

## Options considered

- **One repository** (chosen).
- **One repository per part.** Every change to the contract needs a commit on each side and a
  story that crosses the boundary; versions drift between them.

## Consequences

- The CLI stays its own binary, so agents can use it through the shell without Orca.
- CLI, plugin and skills are released together; the release carries the exact skills it was
  tested with.
